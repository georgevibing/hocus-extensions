import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Icon,
  List,
  Toast,
  confirmAlert,
  exec,
  showToast,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface ListeningPort {
  id: string;
  port: string;
  pid: string;
  command: string;
  user: string;
  address: string;
  protocol: string;
}

interface PortScanResult {
  ports: ListeningPort[];
  errorMessage?: string;
}

function parseLsof(stdout: string): ListeningPort[] {
  const seen = new Set<string>();
  const results: ListeningPort[] = [];
  const lines = stdout.split("\n").slice(1);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const cols = line.split(/\s+/);
    if (cols.length < 9) continue;

    const command = cols[0];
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

    results.push({
      id: key,
      port,
      pid,
      command,
      user,
      address,
      protocol,
    });
  }

  return results.sort((a, b) => Number(a.port) - Number(b.port));
}

async function scanPorts(): Promise<PortScanResult> {
  try {
    const res = await exec("lsof", ["-iTCP", "-sTCP:LISTEN", "-P", "-n"], {
      timeoutMs: 10000,
    });
    if (res.exitCode !== 0 && !res.stdout.trim()) {
      return {
        ports: [],
        errorMessage: res.stderr.trim() || "No listening TCP ports reported by lsof.",
      };
    }
    return { ports: parseLsof(res.stdout) };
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
  });

  const ports = data?.ports ?? [];
  const errorMessage = data?.errorMessage;

  async function killProcess(entry: ListeningPort, force: boolean) {
    const confirmed = await confirmAlert({
      title: `${force ? "Force Kill" : "Terminate"} "${entry.command}" (PID ${entry.pid})?`,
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
      toast.title = `Stopped ${entry.command} (:${entry.port})`;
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
            return (
              <List.Item
                key={entry.id}
                id={entry.id}
                icon={{ source: Icon.Network, tintColor: Color.Green }}
                title={`:${entry.port}`}
                subtitle={`${entry.command}  (${entry.address})`}
                keywords={[entry.port, entry.command, entry.pid, entry.user, entry.address]}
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
