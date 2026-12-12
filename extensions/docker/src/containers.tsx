import { useEffect, useMemo, useRef, useState } from "react";
import {
  Action,
  ActionPanel,
  Alert,
  Application,
  Color,
  Detail,
  Icon,
  List,
  Toast,
  confirmAlert,
  exec,
  getApplications,
  open,
  showToast,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface DockerContainer {
  ID: string;
  Names: string;
  Image: string;
  State: string;
  Status: string;
  Ports: string;
  CreatedAt: string;
}

interface DetectedRuntime {
  id: "docker-desktop" | "orbstack" | "rancher-desktop" | "podman-desktop";
  name: string;
  tagline: string;
  appPath: string;
}

type DockerStatus = "running" | "daemon_stopped" | "not_installed" | "error";

interface DockerState {
  status: DockerStatus;
  containers: DockerContainer[];
  runtimes: DetectedRuntime[];
  dockerBin?: string;
  diagnostic?: string;
}

const DOCKER_BIN_CANDIDATES = [
  "docker",
  "/Applications/Docker.app/Contents/Resources/bin/docker",
  "/usr/local/bin/docker",
  "/opt/homebrew/bin/docker",
];

const RUNTIME_MATCHERS: Array<{
  id: DetectedRuntime["id"];
  name: string;
  tagline: string;
  bundleIds: string[];
  appNames: string[];
}> = [
  {
    id: "docker-desktop",
    name: "Docker Desktop",
    tagline: "Launch Docker Desktop and connect automatically",
    bundleIds: ["com.docker.docker"],
    appNames: ["docker", "docker desktop"],
  },
  {
    id: "orbstack",
    name: "OrbStack",
    tagline: "Fast Docker engine for macOS",
    bundleIds: ["dev.kdrag0n.macvirt", "dev.orbstack.orbstack"],
    appNames: ["orbstack"],
  },
  {
    id: "rancher-desktop",
    name: "Rancher Desktop",
    tagline: "Container management and Kubernetes on desktop",
    bundleIds: ["io.rancherdesktop.app"],
    appNames: ["rancher desktop"],
  },
  {
    id: "podman-desktop",
    name: "Podman Desktop",
    tagline: "Open-source desktop container runtime",
    bundleIds: ["io.podmandesktop.podmandesktop"],
    appNames: ["podman desktop"],
  },
];

let resolvedDockerBin = "docker";

function isSpawnNotFound(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("no such file or directory") ||
    lower.includes("os error 2") ||
    lower.includes("enoent") ||
    lower.includes("cannot find the file") ||
    lower.includes("program not found")
  );
}

function isDaemonStoppedError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("cannot connect to the docker daemon") ||
    lower.includes("is the docker daemon running") ||
    lower.includes("error during connect") ||
    lower.includes("dockerdesktoplinuxengine") ||
    lower.includes("connection refused") ||
    lower.includes("docker.sock") ||
    lower.includes("daemon is not running") ||
    lower.includes("dial unix") ||
    lower.includes("cannot connect to the podman")
  );
}

function summarizeDiagnostic(raw?: string): string {
  if (!raw) return "The Docker engine is not responding.";
  const lower = raw.toLowerCase();
  if (lower.includes("permission denied")) {
    return "Permission denied when connecting to the Docker socket.";
  }
  if (isDaemonStoppedError(raw)) {
    return "The Docker socket is offline because the engine is stopped.";
  }
  if (isSpawnNotFound(raw)) {
    return "The docker CLI binary was not found in your default PATH.";
  }
  const firstLine = raw
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);
  return firstLine || "The Docker engine is not responding.";
}

function detectRuntimes(apps: Application[]): DetectedRuntime[] {
  const found: DetectedRuntime[] = [];
  const seen = new Set<string>();

  for (const spec of RUNTIME_MATCHERS) {
    const match = apps.find((app) => {
      if (!app.path) return false;
      const bundle = (app.bundleId || "").toLowerCase();
      const name = (app.name || "").trim().toLowerCase();
      const pathLower = app.path.toLowerCase();
      return (
        spec.bundleIds.includes(bundle) ||
        spec.appNames.includes(name) ||
        spec.appNames.some((n) => pathLower.endsWith(`/${n}.app`))
      );
    });
    if (match && !seen.has(spec.id)) {
      seen.add(spec.id);
      found.push({
        id: spec.id,
        name: spec.name,
        tagline: spec.tagline,
        appPath: match.path,
      });
    }
  }
  return found;
}

async function execDocker(args: string[], timeoutMs = 10000) {
  const ordered = [
    resolvedDockerBin,
    ...DOCKER_BIN_CANDIDATES.filter((bin) => bin !== resolvedDockerBin),
  ];
  let lastError: unknown;

  for (const bin of ordered) {
    try {
      const res = await exec(bin, args, { timeoutMs });
      resolvedDockerBin = bin;
      return { res, bin };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!isSpawnNotFound(msg)) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Docker CLI binary not found.");
}

async function fetchDockerState(): Promise<DockerState> {
  const appsPromise = getApplications().catch(() => [] as Application[]);

  try {
    const [{ res, bin }, apps] = await Promise.all([
      execDocker(["ps", "-a", "--format", "{{json .}}"], 10000),
      appsPromise,
    ]);
    const runtimes = detectRuntimes(apps);

    if (res.exitCode !== 0) {
      const raw = (res.stderr || res.stdout || "").trim();
      const status: DockerStatus = isDaemonStoppedError(raw)
        ? "daemon_stopped"
        : runtimes.length > 0 && !raw
          ? "daemon_stopped"
          : "error";
      return {
        status,
        containers: [],
        runtimes,
        dockerBin: bin,
        diagnostic: raw || "Docker daemon is not running.",
      };
    }

    const containers: DockerContainer[] = [];
    for (const line of res.stdout.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        containers.push(JSON.parse(trimmed) as DockerContainer);
      } catch {
        // Skip malformed lines
      }
    }
    return {
      status: "running",
      containers,
      runtimes,
      dockerBin: bin,
    };
  } catch (err) {
    const apps = await appsPromise;
    const runtimes = detectRuntimes(apps);
    const raw = err instanceof Error ? err.message : String(err);

    if (runtimes.length > 0) {
      return {
        status: "daemon_stopped",
        containers: [],
        runtimes,
        diagnostic: raw,
      };
    }

    return {
      status: isSpawnNotFound(raw) ? "not_installed" : "error",
      containers: [],
      runtimes,
      diagnostic: raw,
    };
  }
}

function ContainerLogs({ container }: { container: DockerContainer }) {
  const { data, isLoading, error, revalidate } = usePromise(
    async (id: string) => {
      const { res } = await execDocker(["logs", "--tail", "200", id], 15000);
      const combined = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
      return combined || "(No log output)";
    },
    [container.ID],
    { failureToastOptions: false },
  );

  const logsText = error ? error.message : data || "Loading logs...";

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={`Logs: ${container.Names}`}
      markdown={`# Logs: ${container.Names}\n\n\`\`\`\n${logsText}\n\`\`\``}
      actions={
        <ActionPanel>
          <Action
            title="Refresh Logs"
            icon={Icon.ArrowClockwise}
            shortcut={{ modifiers: ["cmd"], key: "r" }}
            onAction={revalidate}
          />
          <Action.CopyToClipboard title="Copy Logs" content={logsText} />
        </ActionPanel>
      }
    />
  );
}

export default function DockerContainers() {
  const [filter, setFilter] = useState("all");
  const [startingRuntime, setStartingRuntime] = useState<string | null>(null);
  const [pollElapsedSec, setPollElapsedSec] = useState(0);
  const mountedRef = useRef(true);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data, isLoading, revalidate } = usePromise(fetchDockerState, [], {
    failureToastOptions: false,
    // Follow changes made elsewhere while the view is on screen.
    refreshInterval: 5000,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, []);

  const status: DockerStatus | "loading" = !data && isLoading ? "loading" : (data?.status ?? "daemon_stopped");
  const containers = data?.containers ?? [];
  const runtimes = data?.runtimes ?? [];
  const primaryRuntime = runtimes[0];

  const filtered = useMemo(() => {
    if (filter === "running") {
      return containers.filter((c) => c.State.toLowerCase() === "running");
    }
    if (filter === "stopped") {
      return containers.filter((c) => c.State.toLowerCase() !== "running");
    }
    return containers;
  }, [containers, filter]);

  async function startRuntime(rt: DetectedRuntime) {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    setStartingRuntime(rt.name);
    setPollElapsedSec(0);

    try {
      await open(rt.appPath);
    } catch (err) {
      if (!mountedRef.current) return;
      setStartingRuntime(null);
      await showFailureToast(err, { title: `Could not open ${rt.name}` });
      return;
    }

    const maxWaitSec = 60;
    const stepSec = 2;

    const poll = async (elapsed: number) => {
      if (!mountedRef.current) return;
      const next = await fetchDockerState();
      if (!mountedRef.current) return;

      if (next.status === "running") {
        setStartingRuntime(null);
        setPollElapsedSec(0);
        revalidate();
        return;
      }

      if (elapsed >= maxWaitSec) {
        setStartingRuntime(null);
        setPollElapsedSec(0);
        await showToast({
          style: Toast.Style.Failure,
          title: `${rt.name} is still starting`,
          message: "Press Check Connection once startup finishes",
        });
        revalidate();
        return;
      }

      setPollElapsedSec(elapsed + stepSec);
      pollTimerRef.current = setTimeout(() => {
        void poll(elapsed + stepSec);
      }, stepSec * 1000);
    };

    pollTimerRef.current = setTimeout(() => {
      void poll(stepSec);
    }, stepSec * 1000);
  }

  async function runContainerAction(
    action: "start" | "stop" | "restart",
    container: DockerContainer,
  ) {
    const label = action === "start" ? "Starting" : action === "stop" ? "Stopping" : "Restarting";
    const toast = await showToast({
      style: Toast.Style.Animated,
      title: `${label} ${container.Names}...`,
    });
    try {
      const { res } = await execDocker([action, container.ID], 30000);
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || `docker ${action} failed`);
      }
      toast.style = Toast.Style.Success;
      toast.title = `${container.Names}: ${action} complete`;
      revalidate();
    } catch (err) {
      await showFailureToast(err, { title: `Failed to ${action} ${container.Names}` });
    }
  }

  async function removeContainer(container: DockerContainer) {
    const ok = await confirmAlert({
      title: `Remove container "${container.Names}"?`,
      message: `Image: ${container.Image}. Stopped container will be removed permanently.`,
      primaryAction: { title: "Remove", style: Alert.ActionStyle.Destructive },
    });
    if (!ok) return;

    const toast = await showToast({
      style: Toast.Style.Animated,
      title: `Removing ${container.Names}...`,
    });
    try {
      const { res } = await execDocker(["rm", "-f", container.ID], 20000);
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || "docker rm failed");
      }
      toast.style = Toast.Style.Success;
      toast.title = `Removed ${container.Names}`;
      revalidate();
    } catch (err) {
      await showFailureToast(err, { title: `Failed to remove ${container.Names}` });
    }
  }

  if (status === "loading") {
    return (
      <List isLoading={true} searchBarPlaceholder="Checking Docker engine...">
        <List.EmptyView
          icon={Icon.Box}
          title="Checking Docker"
          description="Connecting to your local container engine..."
        />
      </List>
    );
  }

  if (status === "daemon_stopped" || status === "error") {
    const isStarting = Boolean(startingRuntime);
    const cliSummary = data?.dockerBin
      ? data.dockerBin === "docker"
        ? "Available"
        : data.dockerBin
      : "Bundled with runtime";
    const friendlyHint = summarizeDiagnostic(data?.diagnostic);

    const statusMarkdown = isStarting
      ? [
          `# Starting ${startingRuntime}...`,
          "",
          `Launching **${startingRuntime}** and waiting for the Docker engine to respond.`,
          "",
          "Hocus checks automatically every 2 seconds and will load your containers as soon as startup finishes.",
        ].join("\n")
      : status === "error"
        ? [
            "# Could Not Reach Docker",
            "",
            friendlyHint,
            "",
            data?.diagnostic ? `\`\`\`\n${data.diagnostic}\n\`\`\`` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : primaryRuntime
          ? [
              "# Docker Engine Is Stopped",
              "",
              `**${primaryRuntime.name}** is installed on this Mac, but the container engine is not running yet.`,
              "",
              `Press **Enter** to start **${primaryRuntime.name}**. Your containers will appear here automatically once the engine comes online.`,
            ].join("\n")
          : [
              "# Docker Engine Is Stopped",
              "",
              "The Docker CLI is installed, but no running container daemon answered.",
              "",
              "Start **Docker Desktop**, **OrbStack**, or **Colima** (`colima start`), then press **Check Connection**.",
            ].join("\n");

    const sharedMeta = (
      <List.Item.Detail.Metadata>
        <List.Item.Detail.Metadata.TagList title="Engine Status">
          <List.Item.Detail.Metadata.TagList.Item
            text={
              isStarting
                ? pollElapsedSec > 0
                  ? `Starting (${pollElapsedSec}s)`
                  : "Starting..."
                : status === "error"
                  ? "Needs Attention"
                  : "Stopped"
            }
            color={isStarting ? Color.Blue : status === "error" ? Color.Red : Color.Orange}
          />
        </List.Item.Detail.Metadata.TagList>
        <List.Item.Detail.Metadata.Label
          title="Runtime"
          text={
            runtimes.length > 0
              ? runtimes.map((r) => r.name).join(", ")
              : "None detected"
          }
        />
        <List.Item.Detail.Metadata.Label title="Docker CLI" text={cliSummary} />
      </List.Item.Detail.Metadata>
    );

    return (
      <List
        isLoading={isLoading || isStarting}
        isShowingDetail={true}
        searchBarPlaceholder={
          isStarting
            ? `Starting ${startingRuntime}...`
            : primaryRuntime
              ? "Docker is stopped. Press Enter to start..."
              : "Docker is stopped. Start your container engine..."
        }
      >
        <List.Section
          title={isStarting ? "Starting Engine" : "Docker Is Not Running"}
          subtitle={
            isStarting
              ? pollElapsedSec > 0
                ? `Waiting ${pollElapsedSec}s`
                : "Launching"
              : runtimes.length > 0
                ? `${runtimes.length} runtime${runtimes.length === 1 ? "" : "s"} installed`
                : "Action required"
          }
        >
          {runtimes.map((rt) => {
            const launchingThis = startingRuntime === rt.name;
            return (
              <List.Item
                key={rt.id}
                id={`start-${rt.id}`}
                icon={{ fileIcon: rt.appPath }}
                title={launchingThis ? `Starting ${rt.name}...` : `Start ${rt.name}`}
                subtitle={launchingThis ? "Waiting for engine to respond" : rt.tagline}
                keywords={["start", "launch", "open", "docker", rt.name]}
                accessories={[
                  {
                    tag: launchingThis
                      ? { value: "Starting", color: Color.Blue }
                      : { value: "Installed", color: Color.Green },
                  },
                ]}
                detail={<List.Item.Detail markdown={statusMarkdown} metadata={sharedMeta} />}
                actions={
                  <ActionPanel>
                    <Action
                      title={`Start ${rt.name}`}
                      icon={Icon.Play}
                      onAction={() => startRuntime(rt)}
                    />
                    <Action
                      title="Check Connection"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
                    />
                    {data?.diagnostic && (
                      <Action.CopyToClipboard
                        title="Copy Diagnostic Details"
                        content={data.diagnostic}
                      />
                    )}
                  </ActionPanel>
                }
              />
            );
          })}

          {runtimes.length === 0 && (
            <List.Item
              id="copy-colima-start"
              icon={{ source: Icon.Terminal, tintColor: Color.Blue }}
              title="Copy Colima Start Command"
              subtitle="colima start"
              keywords={["colima", "start", "cli", "terminal"]}
              detail={<List.Item.Detail markdown={statusMarkdown} metadata={sharedMeta} />}
              actions={
                <ActionPanel>
                  <Action.CopyToClipboard title="Copy Command" content="colima start" />
                  <Action
                    title="Check Connection"
                    icon={Icon.ArrowClockwise}
                    shortcut={{ modifiers: ["cmd"], key: "r" }}
                    onAction={revalidate}
                  />
                </ActionPanel>
              }
            />
          )}

          <List.Item
            id="check-docker-again"
            icon={{ source: Icon.ArrowClockwise, tintColor: Color.SecondaryText }}
            title="Check Connection"
            subtitle="Re-check if Docker is running now"
            keywords={["retry", "refresh", "check", "reload"]}
            detail={<List.Item.Detail markdown={statusMarkdown} metadata={sharedMeta} />}
            actions={
              <ActionPanel>
                <Action
                  title="Check Connection"
                  icon={Icon.ArrowClockwise}
                  onAction={revalidate}
                />
                {primaryRuntime && (
                  <Action
                    title={`Start ${primaryRuntime.name}`}
                    icon={Icon.Play}
                    onAction={() => startRuntime(primaryRuntime)}
                  />
                )}
                {data?.diagnostic && (
                  <Action.CopyToClipboard
                    title="Copy Diagnostic Details"
                    content={data.diagnostic}
                  />
                )}
              </ActionPanel>
            }
          />
        </List.Section>

        {runtimes.length === 0 && (
          <List.Section title="Container Apps">
            <List.Item
              id="download-orbstack-stopped"
              icon={{ source: Icon.Bolt, tintColor: Color.Purple }}
              title="Download OrbStack"
              subtitle="Fast, lightweight Docker engine for macOS"
              detail={<List.Item.Detail markdown={statusMarkdown} metadata={sharedMeta} />}
              actions={
                <ActionPanel>
                  <Action.OpenInBrowser title="Open orbstack.dev" url="https://orbstack.dev" />
                </ActionPanel>
              }
            />
            <List.Item
              id="download-docker-stopped"
              icon={{ source: Icon.Download, tintColor: Color.Blue }}
              title="Download Docker Desktop"
              subtitle="Official Docker app for macOS"
              detail={<List.Item.Detail markdown={statusMarkdown} metadata={sharedMeta} />}
              actions={
                <ActionPanel>
                  <Action.OpenInBrowser
                    title="Open Docker Desktop Download"
                    url="https://www.docker.com/products/docker-desktop/"
                  />
                </ActionPanel>
              }
            />
          </List.Section>
        )}
      </List>
    );
  }

  if (status === "not_installed") {
    const installMarkdown = [
      "# Docker Is Not Installed",
      "",
      "Hocus could not find the `docker` CLI or a container runtime app (Docker Desktop, OrbStack, Rancher Desktop, or Podman Desktop) on this Mac.",
      "",
      "Install **Docker Desktop** or **OrbStack**, open it once to finish setup, then press **Check Again**.",
    ].join("\n");

    const installMeta = (
      <List.Item.Detail.Metadata>
        <List.Item.Detail.Metadata.TagList title="Status">
          <List.Item.Detail.Metadata.TagList.Item text="Not Installed" color={Color.Orange} />
        </List.Item.Detail.Metadata.TagList>
        <List.Item.Detail.Metadata.Label title="Docker CLI" text="Not found" />
        <List.Item.Detail.Metadata.Label title="Container Apps" text="None detected" />
      </List.Item.Detail.Metadata>
    );

    return (
      <List
        isLoading={isLoading}
        isShowingDetail={true}
        searchBarPlaceholder="Docker is not installed..."
      >
        <List.Section title="Install a Container Runtime">
          <List.Item
            id="install-docker-desktop"
            icon={{ source: Icon.Download, tintColor: Color.Blue }}
            title="Download Docker Desktop"
            subtitle="Official Docker app for macOS"
            accessories={[{ tag: { value: "Official", color: Color.Blue } }]}
            detail={<List.Item.Detail markdown={installMarkdown} metadata={installMeta} />}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser
                  title="Download Docker Desktop"
                  url="https://www.docker.com/products/docker-desktop/"
                />
                <Action
                  title="Check Again"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={revalidate}
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="install-orbstack"
            icon={{ source: Icon.Bolt, tintColor: Color.Purple }}
            title="Download OrbStack"
            subtitle="Fast, lightweight Docker engine for macOS"
            accessories={[{ tag: { value: "Fast", color: Color.Purple } }]}
            detail={<List.Item.Detail markdown={installMarkdown} metadata={installMeta} />}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Download OrbStack" url="https://orbstack.dev" />
                <Action
                  title="Check Again"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={revalidate}
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="install-homebrew"
            icon={{ source: Icon.Terminal, tintColor: Color.SecondaryText }}
            title="Copy Homebrew Install Command"
            subtitle="brew install --cask docker"
            detail={<List.Item.Detail markdown={installMarkdown} metadata={installMeta} />}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard
                  title="Copy Install Command"
                  content="brew install --cask docker"
                />
                <Action
                  title="Check Again"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={revalidate}
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="check-installed-again"
            icon={{ source: Icon.ArrowClockwise, tintColor: Color.SecondaryText }}
            title="Check Again"
            subtitle="Re-check after installing Docker"
            detail={<List.Item.Detail markdown={installMarkdown} metadata={installMeta} />}
            actions={
              <ActionPanel>
                <Action title="Check Again" icon={Icon.ArrowClockwise} onAction={revalidate} />
              </ActionPanel>
            }
          />
        </List.Section>
      </List>
    );
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filter Docker containers by name or image..."
      searchBarAccessory={
        containers.length > 0 ? (
          <List.Dropdown tooltip="Container State" value={filter} onChange={setFilter}>
            <List.Dropdown.Item title="All Containers" value="all" />
            <List.Dropdown.Item title="Running" value="running" />
            <List.Dropdown.Item title="Stopped" value="stopped" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {filtered.length > 0 ? (
        <List.Section title="Containers" subtitle={`${filtered.length} shown`}>
          {filtered.map((c) => {
            const running = c.State.toLowerCase() === "running";
            return (
              <List.Item
                key={c.ID}
                id={c.ID}
                icon={{
                  source: running ? Icon.Play : Icon.Stop,
                  tintColor: running ? Color.Green : Color.SecondaryText,
                }}
                title={c.Names || c.ID}
                subtitle={c.Image}
                keywords={[c.ID, c.Image, c.State, c.Ports]}
                accessories={[
                  ...(c.Ports ? [{ text: c.Ports.split(",")[0] }] : []),
                  {
                    tag: {
                      value: c.State || "unknown",
                      color: running ? Color.Green : Color.Orange,
                    },
                  },
                ]}
                actions={
                  <ActionPanel>
                    {running ? (
                      <Action
                        title="Stop Container"
                        icon={Icon.Stop}
                        onAction={() => runContainerAction("stop", c)}
                      />
                    ) : (
                      <Action
                        title="Start Container"
                        icon={Icon.Play}
                        onAction={() => runContainerAction("start", c)}
                      />
                    )}
                    <Action
                      title="Restart Container"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "r" }}
                      onAction={() => runContainerAction("restart", c)}
                    />
                    <Action.Push
                      title="View Logs"
                      icon={Icon.Terminal}
                      target={<ContainerLogs container={c} />}
                      shortcut={{ modifiers: ["cmd"], key: "l" }}
                    />
                    <ActionPanel.Section>
                      <Action.CopyToClipboard
                        title="Copy Container ID"
                        content={c.ID}
                        shortcut={{ modifiers: ["cmd"], key: "c" }}
                      />
                      <Action.CopyToClipboard title="Copy Container Name" content={c.Names} />
                      {primaryRuntime && (
                        <Action.Open
                          title={`Open ${primaryRuntime.name}`}
                          icon={{ fileIcon: primaryRuntime.appPath }}
                          target={primaryRuntime.appPath}
                        />
                      )}
                      <Action
                        title="Refresh"
                        icon={Icon.ArrowClockwise}
                        shortcut={{ modifiers: ["cmd"], key: "r" }}
                        onAction={revalidate}
                      />
                    </ActionPanel.Section>
                    <ActionPanel.Section title="Danger Zone">
                      <Action
                        title="Remove Container"
                        icon={Icon.Trash}
                        style={Action.Style.Destructive}
                        shortcut={{ modifiers: ["ctrl"], key: "x" }}
                        onAction={() => removeContainer(c)}
                      />
                    </ActionPanel.Section>
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={primaryRuntime ? { fileIcon: primaryRuntime.appPath } : Icon.Box}
          title={
            containers.length > 0 && filter !== "all"
              ? `No ${filter} containers`
              : "No Containers Yet"
          }
          description={
            containers.length > 0 && filter !== "all"
              ? `None of your ${containers.length} container${containers.length === 1 ? "" : "s"} match the ${filter} filter.`
              : "Docker is running. Start a container or Compose stack and it will appear here."
          }
          actions={
            <ActionPanel>
              <Action
                title="Refresh"
                icon={Icon.ArrowClockwise}
                shortcut={{ modifiers: ["cmd"], key: "r" }}
                onAction={revalidate}
              />
              <Action.CopyToClipboard
                title="Copy Quick-Start Command"
                content="docker run -d -p 8080:80 --name hello-nginx nginx"
              />
              {primaryRuntime && (
                <Action.Open
                  title={`Open ${primaryRuntime.name}`}
                  icon={{ fileIcon: primaryRuntime.appPath }}
                  target={primaryRuntime.appPath}
                />
              )}
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
