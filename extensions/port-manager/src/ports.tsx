import {
  Action,
  ActionPanel,
  Alert,
  Application,
  Color,
  Icon,
  Image,
  List,
  Toast,
  confirmAlert,
  exec,
  getApplications,
  showToast,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface ListeningPort {
  id: string;
  port: string;
  pid: string;
  command: string;
  displayName: string;
  appPath?: string;
  user: string;
  address: string;
  protocol: string;
}

interface PortScanResult {
  ports: ListeningPort[];
  errorMessage?: string;
}

/** Decode lsof hex escapes such as `Google\x20C` -> `Google C`. */
function decodeLsofCommand(raw: string): string {
  return raw.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
}

function normName(s: string): string {
  return s.toLowerCase().replace(/\.app$/i, "").replace(/[^a-z0-9]/g, "");
}

const PROCESS_APP_ALIASES: Record<string, string[]> = {
  agy: ["antigravity"],
  antigravi: ["antigravity"],
  codehelpe: ["visualstudiocode", "cursor"],
  code: ["visualstudiocode"],
  comdocke: ["docker", "dockerdesktop"],
  dockerd: ["docker", "dockerdesktop"],
  googlec: ["googlechrome"],
  googlech: ["googlechrome"],
  bravebro: ["bravebrowser"],
  controlce: ["controlcenter"],
  figmaage: ["figma"],
  slackhelp: ["slack"],
  discordhe: ["discord"],
};

function matchInstalledApp(command: string, apps: Application[]): Application | undefined {
  if (!apps.length) return undefined;
  const cmd = normName(command);
  if (cmd.length < 2) return undefined;

  // 1. Exact app name or bundle stem match
  for (const app of apps) {
    const appNorm = normName(app.name);
    if (appNorm === cmd) return app;
    const stem = app.path.split("/").pop() || "";
    if (stem && normName(stem) === cmd) return app;
  }

  // 2. Known macOS truncated/helper process aliases
  const aliasTargets = PROCESS_APP_ALIASES[cmd];
  if (aliasTargets) {
    for (const target of aliasTargets) {
      const hit = apps.find(
        (app) =>
          normName(app.name) === target ||
          normName(app.path.split("/").pop() || "") === target
      );
      if (hit) return hit;
    }
  }

  // 3. lsof truncates COMMAND to 9 chars; match unique prefix when >= 6 chars
  if (cmd.length >= 6) {
    const prefixHits = apps.filter((app) => normName(app.name).startsWith(cmd));
    if (prefixHits.length === 1) return prefixHits[0];
  }

  return undefined;
}

function iconForPort(entry: ListeningPort): Image.ImageLike {
  if (entry.appPath) {
    return { fileIcon: entry.appPath };
  }
  const lower = entry.command.toLowerCase();
  if (
    /^(postgres|postmaster|mysql|mariadb|redis|mongo|clickhous|sqlite|cockroach|surreal)/.test(
      lower
    )
  ) {
    return { source: Icon.HardDrive, tintColor: Color.Purple };
  }
  if (/^(docker|com\.docke|orbstack|colima|lima|kubectl|k3s|podman)/.test(lower)) {
    return { source: Icon.Box, tintColor: Color.Blue };
  }
  if (
    /^(node|bun|deno|tsx|vite|next|nuxt|astro|webpack|esbuild|python|uvicorn|gunicorn|ruby|rails|php|java|gradle|go|cargo|rustc|beam|mix|dotnet|agy|claude|codex|zsh|bash|fish)/.test(
      lower
    )
  ) {
    return { source: Icon.Terminal, tintColor: Color.Green };
  }
  if (/^(nginx|caddy|httpd|apache|traefik|envoy|haproxy|cloudflar)/.test(lower)) {
    return { source: Icon.Globe, tintColor: Color.Orange };
  }
  return { source: Icon.Network, tintColor: Color.Green };
}

function parseLsof(stdout: string, apps: Application[]): ListeningPort[] {
  const seen = new Set<string>();
  const results: ListeningPort[] = [];
  const lines = stdout.split("\n").slice(1);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const cols = line.split(/\s+/);
    if (cols.length < 9) continue;

    const command = decodeLsofCommand(cols[0]);
    const pid = cols[1];
    const user = cols[2];
    const protocol = cols[4] || "IPv4";
    const nameField = cols.slice(8).join(" ").replace(/\s*\(LISTEN\)\s*$/, "");
    const colonIdx = nameField.lastIndexOf(":");
    if (colonIdx === -1) continue;

    const address = nameField.slice(0, colonIdx) || "*";
    const port = nameField.slice(colonIdx + 1);
    if (!/^\d+$/.test(port)) continue;

    const key = `${pid}:${port}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const app = matchInstalledApp(command, apps);
    results.push({
      id: key,
      port,
      pid,
      command,
      displayName: app?.name || command,
      appPath: app?.path || undefined,
      user,
      address,
      protocol,
    });
  }

  return results.sort((a, b) => Number(a.port) - Number(b.port));
}

async function scanPorts(): Promise<PortScanResult> {
  try {
    const [res, apps] = await Promise.all([
      exec("lsof", ["-iTCP", "-sTCP:LISTEN", "-P", "-n"], {
        timeoutMs: 10000,
      }),
      getApplications().catch(() => [] as Application[]),
    ]);
    if (res.exitCode !== 0 && !res.stdout.trim()) {
      return {
        ports: [],
        errorMessage: res.stderr.trim() || "No listening TCP ports reported by lsof.",
      };
    }
    return { ports: parseLsof(res.stdout, apps) };
  } catch (err) {
    return {
      ports: [],
      errorMessage:
        err instanceof Error ? err.message : "Could not run lsof to inspect listening ports.",
    };
  }
}

export default function InspectListeningPorts() {
  const { data, isLoading, revalidate } = usePromise(scanPorts, [], {
    failureToastOptions: false,
    // Follow changes made elsewhere while the view is on screen.
    refreshInterval: 5000,
  });

  const ports = data?.ports ?? [];
  const errorMessage = data?.errorMessage;

  async function killProcess(entry: ListeningPort, force: boolean) {
    const confirmed = await confirmAlert({
      title: `${force ? "Force Kill" : "Terminate"} "${entry.displayName}" (PID ${entry.pid})?`,
      message: `Listening on ${entry.address}:${entry.port}.`,
      primaryAction: {
        title: force ? "Force Kill (-9)" : "Kill Process",
        style: Alert.ActionStyle.Destructive,
      },
    });
    if (!confirmed) return;

    const toast = await showToast({
      style: Toast.Style.Animated,
      title: `Stopping PID ${entry.pid}...`,
    });
    try {
      const args = force ? ["-9", entry.pid] : [entry.pid];
      const res = await exec("kill", args, { timeoutMs: 5000 });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || `kill exited with ${res.exitCode}`);
      }
      toast.style = Toast.Style.Success;
      toast.title = `Stopped ${entry.displayName} (:${entry.port})`;
      revalidate();
    } catch (err) {
      await showFailureToast(err, { title: `Failed to kill PID ${entry.pid}` });
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filter by port number, process name, or PID..."
    >
      {ports.length > 0 ? (
        <List.Section title="Listening TCP Ports" subtitle={`${ports.length} active`}>
          {ports.map((entry) => {
            const url = `http://localhost:${entry.port}`;
            const subtitle =
              entry.address === "*"
                ? entry.displayName
                : `${entry.displayName} · ${entry.address}`;
            return (
              <List.Item
                key={entry.id}
                id={entry.id}
                icon={iconForPort(entry)}
                title={`:${entry.port}`}
                subtitle={subtitle}
                keywords={[
                  entry.port,
                  entry.displayName,
                  entry.command,
                  entry.pid,
                  entry.user,
                  entry.address,
                ]}
                accessories={[
                  { text: `PID ${entry.pid}` },
                  { tag: { value: entry.protocol, color: Color.Blue } },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title={`Open ${url}`} url={url} />
                    <Action.CopyToClipboard
                      title="Copy Localhost URL"
                      content={url}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy PID"
                      content={entry.pid}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard title="Copy Port" content={entry.port} />
                    <Action
                      title="Refresh Ports"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
                    />
                    <ActionPanel.Section title="Process Control">
                      <Action
                        title="Kill Process (SIGTERM)"
                        icon={Icon.XMarkCircle}
                        style={Action.Style.Destructive}
                        shortcut={{ modifiers: ["ctrl"], key: "x" }}
                        onAction={() => killProcess(entry, false)}
                      />
                      <Action
                        title="Force Kill Process (SIGKILL)"
                        icon={Icon.ExclamationMark}
                        style={Action.Style.Destructive}
                        shortcut={{ modifiers: ["ctrl", "shift"], key: "x" }}
                        onAction={() => killProcess(entry, true)}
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
          icon={errorMessage ? Icon.ExclamationMark : Icon.Network}
          title={errorMessage ? "Unable to Inspect Ports" : "No Listening Ports"}
          description={
            errorMessage || "No processes are currently listening on TCP ports."
          }
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
