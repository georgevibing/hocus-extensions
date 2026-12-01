import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Detail,
  Icon,
  List,
  Toast,
  confirmAlert,
  exec,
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

interface DockerResult {
  containers: DockerContainer[];
  errorMessage?: string;
}

async function fetchContainers(): Promise<DockerResult> {
  try {
    const res = await exec("docker", ["ps", "-a", "--format", "{{json .}}"], {
      timeoutMs: 10000,
    });
    if (res.exitCode !== 0) {
      const msg = res.stderr.trim() || "Docker daemon is not running.";
      return { containers: [], errorMessage: msg };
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
    return { containers };
  } catch (err) {
    return {
      containers: [],
      errorMessage:
        err instanceof Error
          ? err.message
          : "Docker CLI was not found or the Docker daemon is stopped.",
    };
  }
}

function ContainerLogs({ container }: { container: DockerContainer }) {
  const { data, isLoading, error, revalidate } = usePromise(
    async (id: string) => {
      const res = await exec("docker", ["logs", "--tail", "200", id], { timeoutMs: 15000 });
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
  const { data, isLoading, revalidate } = usePromise(fetchContainers, [], {
    failureToastOptions: false,
  });

  const containers = data?.containers ?? [];
  const errorMessage = data?.errorMessage;

  const filtered = useMemo(() => {
    if (filter === "running") {
      return containers.filter((c) => c.State.toLowerCase() === "running");
    }
    if (filter === "stopped") {
      return containers.filter((c) => c.State.toLowerCase() !== "running");
    }
    return containers;
  }, [containers, filter]);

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
      const res = await exec("docker", [action, container.ID], { timeoutMs: 30000 });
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
      const res = await exec("docker", ["rm", "-f", container.ID], { timeoutMs: 20000 });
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

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filter Docker containers by name or image..."
      searchBarAccessory={
        <List.Dropdown tooltip="Container State" value={filter} onChange={setFilter}>
          <List.Dropdown.Item title="All Containers" value="all" />
          <List.Dropdown.Item title="Running" value="running" />
          <List.Dropdown.Item title="Stopped" value="stopped" />
        </List.Dropdown>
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
          icon={errorMessage ? Icon.ExclamationMark : Icon.Box}
          title={errorMessage ? "Docker Not Running" : "No Containers Found"}
          description={
            errorMessage ||
            "Start Docker Desktop or OrbStack, or run a container to manage it here."
          }
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
