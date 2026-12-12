import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  exec,
  getPreferenceValues,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  sshUser?: string;
}

interface RawTailscaleNode {
  ID?: string;
  HostName?: string;
  DNSName?: string;
  OS?: string;
  TailscaleIPs?: string[];
  Online?: boolean;
  Active?: boolean;
  ExitNode?: boolean;
  ExitNodeOption?: boolean;
  Relay?: string;
  Tags?: string[];
  LastSeen?: string;
}

interface TailscaleStatusJson {
  BackendState?: string;
  CurrentTailnet?: { Name?: string; MagicDNSSuffix?: string };
  Self?: RawTailscaleNode;
  Peer?: Record<string, RawTailscaleNode>;
}

interface TailscaleDevice {
  id: string;
  hostname: string;
  dnsName: string;
  ipv4: string;
  ipv6: string;
  os: string;
  online: boolean;
  isSelf: boolean;
  exitNode: boolean;
  exitNodeOption: boolean;
  relay: string;
  tags: string[];
}

function normalizeNode(raw: RawTailscaleNode, isSelf: boolean, fallbackId: string): TailscaleDevice {
  const ips = raw.TailscaleIPs ?? [];
  const ipv4 = ips.find((ip) => ip.includes(".")) ?? "";
  const ipv6 = ips.find((ip) => ip.includes(":")) ?? "";
  const dnsName = (raw.DNSName ?? "").replace(/\.$/, "");
  return {
    id: raw.ID || fallbackId,
    hostname: raw.HostName || dnsName.split(".")[0] || fallbackId,
    dnsName,
    ipv4,
    ipv6,
    os: raw.OS || "unknown",
    online: isSelf ? true : Boolean(raw.Online),
    isSelf,
    exitNode: Boolean(raw.ExitNode),
    exitNodeOption: Boolean(raw.ExitNodeOption),
    relay: raw.Relay || "",
    tags: raw.Tags ?? [],
  };
}

async function fetchTailscaleDevices(): Promise<{
  tailnet: string;
  backendState: string;
  devices: TailscaleDevice[];
}> {
  const result = await exec("tailscale", ["status", "--json"]);
  if (result.exitCode !== 0) {
    throw new Error(result.stderr.trim() || `tailscale exited with code ${result.exitCode}`);
  }
  const parsed = JSON.parse(result.stdout) as TailscaleStatusJson;
  const devices: TailscaleDevice[] = [];
  if (parsed.Self) {
    devices.push(normalizeNode(parsed.Self, true, "self"));
  }
  if (parsed.Peer && typeof parsed.Peer === "object") {
    for (const [key, peer] of Object.entries(parsed.Peer)) {
      devices.push(normalizeNode(peer, false, key));
    }
  }
  devices.sort((a, b) => {
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    if (a.online !== b.online) return a.online ? -1 : 1;
    return a.hostname.localeCompare(b.hostname);
  });
  return {
    tailnet: parsed.CurrentTailnet?.Name || "Tailnet",
    backendState: parsed.BackendState || "Running",
    devices,
  };
}

export default function Command() {
  const { sshUser } = getPreferenceValues<Preferences>();
  const userPrefix = (sshUser ?? "").trim() ? `${(sshUser ?? "").trim()}@` : "";
  const [filter, setFilter] = useState("all");

  const { data, isLoading, error, revalidate } = usePromise(fetchTailscaleDevices, [], {
    failureToastOptions: false,
    // Follow changes made elsewhere while the view is on screen.
    refreshInterval: 10000,
  });

  const devices = useMemo(() => {
    const all = data?.devices ?? [];
    if (filter === "online") return all.filter((d) => d.online);
    if (filter === "offline") return all.filter((d) => !d.online);
    if (filter === "exit") return all.filter((d) => d.exitNode || d.exitNodeOption);
    return all;
  }, [data, filter]);

  if (error) {
    return (
      <List searchBarPlaceholder="Tailscale CLI not available...">
        <List.Section title="Tailscale CLI Unavailable">
          <List.Item
            id="ts-unavailable"
            icon={{ source: Icon.Warning, tintColor: Color.Orange }}
            title="Could Not Run `tailscale status --json`"
            subtitle={error.message}
            actions={
              <ActionPanel>
                <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
                <Action.OpenInBrowser
                  title="Download Tailscale"
                  url="https://tailscale.com/download"
                />
                <Action.OpenInBrowser
                  title="Open Tailscale Admin Console"
                  url="https://login.tailscale.com/admin/machines"
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="ts-install-mac"
            icon={Icon.Terminal}
            title="Install Tailscale on macOS (Homebrew)"
            subtitle="brew install --cask tailscale"
            actions={
              <ActionPanel>
                <Action.CopyToClipboard
                  title="Copy Install Command"
                  content="brew install --cask tailscale"
                />
                <Action.OpenInBrowser
                  title="Tailscale Download Page"
                  url="https://tailscale.com/download"
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="ts-admin"
            icon={Icon.Globe}
            title="Open Tailscale Admin Console"
            subtitle="login.tailscale.com/admin/machines"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser
                  title="Open Admin Console"
                  url="https://login.tailscale.com/admin/machines"
                />
                <Action.CopyToClipboard
                  title="Copy Admin Console URL"
                  content="https://login.tailscale.com/admin/machines"
                />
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
      searchBarPlaceholder="Search Tailscale devices by hostname, IP, OS, or MagicDNS..."
      searchBarAccessory={
        <List.Dropdown tooltip="Filter Devices" value={filter} onChange={setFilter}>
          <List.Dropdown.Item title="All Devices" value="all" />
          <List.Dropdown.Item title="Online Only" value="online" />
          <List.Dropdown.Item title="Offline Only" value="offline" />
          <List.Dropdown.Item title="Exit Nodes" value="exit" />
        </List.Dropdown>
      }
    >
      <List.Section
        title={data?.tailnet || "Tailnet Devices"}
        subtitle={`${devices.length} ${devices.length === 1 ? "device" : "devices"}`}
      >
        {devices.map((device) => {
          const targetHost = device.dnsName || device.ipv4 || device.hostname;
          const sshCommand = `ssh ${userPrefix}${targetHost}`;
          const pingCommand = `tailscale ping ${targetHost}`;

          return (
            <List.Item
              key={device.id}
              id={device.id}
              icon={{
                source: device.online ? Icon.CircleProgress100 : Icon.Circle,
                tintColor: device.online ? Color.Green : Color.SecondaryText,
              }}
              title={device.hostname}
              subtitle={device.ipv4 || device.dnsName}
              keywords={[
                device.hostname,
                device.dnsName,
                device.ipv4,
                device.ipv6,
                device.os,
                ...device.tags,
              ]}
              accessories={[
                ...(device.isSelf ? [{ tag: { value: "This Device", color: Color.Blue } }] : []),
                ...(device.exitNode
                  ? [{ tag: { value: "Active Exit", color: Color.Purple } }]
                  : device.exitNodeOption
                    ? [{ tag: { value: "Exit Option", color: Color.SecondaryText } }]
                    : []),
                { text: device.os },
                {
                  tag: {
                    value: device.online ? "Online" : "Offline",
                    color: device.online ? Color.Green : Color.SecondaryText,
                  },
                },
              ]}
              actions={
                <ActionPanel>
                  <ActionPanel.Section title="Copy">
                    {device.ipv4 ? (
                      <Action.CopyToClipboard
                        title="Copy Tailscale IPv4"
                        content={device.ipv4}
                      />
                    ) : null}
                    {device.dnsName ? (
                      <Action.CopyToClipboard
                        title="Copy MagicDNS Hostname"
                        content={device.dnsName}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "d" }}
                      />
                    ) : null}
                    <Action.CopyToClipboard
                      title="Copy SSH Command"
                      icon={Icon.Terminal}
                      content={sshCommand}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "s" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Ping Command"
                      content={pingCommand}
                    />
                    {device.ipv6 ? (
                      <Action.CopyToClipboard
                        title="Copy Tailscale IPv6"
                        content={device.ipv6}
                      />
                    ) : null}
                  </ActionPanel.Section>
                  <ActionPanel.Section>
                    <Action.OpenInBrowser
                      title="Open Tailscale Admin Console"
                      url="https://login.tailscale.com/admin/machines"
                    />
                    <Action
                      title="Refresh Devices"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
                    />
                  </ActionPanel.Section>
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
      <List.EmptyView
        icon={Icon.Network}
        title="No Matching Devices"
        description="Try changing your search query or device filter."
      />
    </List>
  );
}
