import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  getPreferenceValues,
  openExtensionPreferences,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  apiToken?: string;
  accountId?: string;
}

interface CloudflareZone {
  id: string;
  name: string;
  status: string;
  paused: boolean;
  name_servers?: string[];
  plan?: { name?: string };
  account?: { id?: string; name?: string };
}

async function fetchZones(token: string): Promise<CloudflareZone[]> {
  const res = await fetch("https://api.cloudflare.com/client/v4/zones?per_page=50", {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`Cloudflare API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    success?: boolean;
    result?: CloudflareZone[];
    errors?: Array<{ message: string }>;
  };
  if (json.success === false) {
    throw new Error(json.errors?.[0]?.message ?? "Cloudflare API error");
  }
  return json.result ?? [];
}

function zoneStatusColor(status: string, paused: boolean): Color {
  if (paused) return Color.Yellow;
  switch (status.toLowerCase()) {
    case "active":
      return Color.Green;
    case "pending":
      return Color.Orange;
    default:
      return Color.SecondaryText;
  }
}

export default function Command() {
  const { apiToken, accountId } = getPreferenceValues<Preferences>();
  const token = (apiToken ?? "").trim();
  const configuredAccount = (accountId ?? "").trim();
  const [statusFilter, setStatusFilter] = useState("all");

  const { data, isLoading, error, revalidate } = usePromise(
    async (tok: string) => fetchZones(tok),
    [token],
    { execute: token.length > 0, failureToastOptions: false },
  );

  const zones = useMemo(() => {
    const items = data ?? [];
    if (statusFilter === "all") return items;
    if (statusFilter === "paused") return items.filter((z) => z.paused);
    return items.filter((z) => z.status.toLowerCase() === statusFilter);
  }, [data, statusFilter]);

  const activeAccountId = configuredAccount || zones[0]?.account?.id || "";
  const accountPrefix = activeAccountId
    ? `https://dash.cloudflare.com/${activeAccountId}`
    : "https://dash.cloudflare.com";

  const dashboardLinks = [
    {
      id: "cf-home",
      title: "Cloudflare Dashboard Home",
      subtitle: "Websites & Account Overview",
      url: accountPrefix,
      icon: Icon.Cloud,
    },
    {
      id: "cf-workers",
      title: "Workers & Pages",
      subtitle: "Serverless edge functions and static deployments",
      url: activeAccountId
        ? `${accountPrefix}/workers-and-pages`
        : "https://dash.cloudflare.com/?to=/:account/workers-and-pages",
      icon: Icon.Bolt,
    },
    {
      id: "cf-r2",
      title: "R2 Object Storage",
      subtitle: "Zero-egress S3-compatible buckets",
      url: activeAccountId
        ? `${accountPrefix}/r2/overview`
        : "https://dash.cloudflare.com/?to=/:account/r2/overview",
      icon: Icon.HardDrive,
    },
    {
      id: "cf-d1",
      title: "D1 SQL Databases",
      subtitle: "Serverless SQLite at the edge",
      url: activeAccountId
        ? `${accountPrefix}/workers/d1`
        : "https://dash.cloudflare.com/?to=/:account/workers/d1",
      icon: Icon.Layers,
    },
    {
      id: "cf-kv",
      title: "Workers KV",
      subtitle: "Global low-latency key-value namespaces",
      url: activeAccountId
        ? `${accountPrefix}/workers/kv/namespaces`
        : "https://dash.cloudflare.com/?to=/:account/workers/kv/namespaces",
      icon: Icon.List,
    },
    {
      id: "cf-zero-trust",
      title: "Zero Trust & Tunnels",
      subtitle: "Cloudflare Access, Gateway, and cloudflared tunnels",
      url: "https://one.dash.cloudflare.com/",
      icon: Icon.Shield,
    },
    {
      id: "cf-tokens",
      title: "API Tokens",
      subtitle: "dash.cloudflare.com/profile/api-tokens",
      url: "https://dash.cloudflare.com/profile/api-tokens",
      icon: Icon.Key,
    },
  ];

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search Cloudflare zones, DNS, Workers, Pages, or R2..."
      searchBarAccessory={
        token ? (
          <List.Dropdown
            tooltip="Filter Zone Status"
            value={statusFilter}
            onChange={setStatusFilter}
          >
            <List.Dropdown.Item title="All Zones" value="all" />
            <List.Dropdown.Item title="Active" value="active" />
            <List.Dropdown.Item title="Pending" value="pending" />
            <List.Dropdown.Item title="Paused" value="paused" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {!token ? (
        <List.Section title="Connect Cloudflare">
          <List.Item
            id="setup-cf"
            icon={{ source: Icon.Gear, tintColor: Color.Orange }}
            title="Configure Cloudflare API Token"
            subtitle="Add a Zone:Read token in Extension Preferences to list all your domains"
            accessories={[{ tag: { value: "Setup", color: Color.Orange } }]}
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Create Scoped API Token"
                  url="https://dash.cloudflare.com/profile/api-tokens"
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      {error ? (
        <List.Section title="API Error">
          <List.Item
            id="cf-error"
            icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
            title="Could Not Load Cloudflare Zones"
            subtitle={error.message}
            actions={
              <ActionPanel>
                <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      {zones.length > 0 ? (
        <List.Section title="Zones" subtitle={`${zones.length}`}>
          {zones.map((zone) => {
            const acct = zone.account?.id || configuredAccount;
            const zoneBase = acct
              ? `https://dash.cloudflare.com/${acct}/${zone.name}`
              : `https://dash.cloudflare.com/?to=/:account/${zone.name}`;
            const statusLabel = zone.paused ? "Paused" : zone.status;
            const color = zoneStatusColor(zone.status, zone.paused);

            return (
              <List.Item
                key={zone.id}
                id={zone.id}
                icon={{ source: Icon.Globe, tintColor: color }}
                title={zone.name}
                subtitle={zone.plan?.name || undefined}
                keywords={[zone.name, zone.id, zone.account?.name ?? "", statusLabel]}
                accessories={[
                  { tag: { value: statusLabel, color } },
                  ...(zone.name_servers?.length
                    ? [{ text: zone.name_servers[0], tooltip: zone.name_servers.join(", ") }]
                    : []),
                ]}
                actions={
                  <ActionPanel>
                    <ActionPanel.Section>
                      <Action.OpenInBrowser title="Open DNS Records" url={`${zoneBase}/dns/records`} />
                      <Action.OpenInBrowser
                        title="Open Zone Overview"
                        icon={Icon.Globe}
                        url={zoneBase}
                      />
                      <Action.OpenInBrowser
                        title="Open Workers Routes"
                        icon={Icon.Bolt}
                        url={`${zoneBase}/workers/routes`}
                      />
                      <Action.OpenInBrowser
                        title="Open SSL/TLS"
                        icon={Icon.Lock}
                        url={`${zoneBase}/ssl-tls`}
                      />
                      <Action.OpenInBrowser
                        title="Open Caching"
                        icon={Icon.ArrowClockwise}
                        url={`${zoneBase}/caching/configuration`}
                      />
                    </ActionPanel.Section>
                    <ActionPanel.Section>
                      <Action.CopyToClipboard
                        title="Copy Zone Domain"
                        content={zone.name}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                      <Action.CopyToClipboard title="Copy Zone ID" content={zone.id} />
                      {zone.name_servers?.length ? (
                        <Action.CopyToClipboard
                          title="Copy Nameservers"
                          content={zone.name_servers.join("\n")}
                        />
                      ) : null}
                    </ActionPanel.Section>
                    <ActionPanel.Section>
                      <Action
                        title="Refresh Zones"
                        icon={Icon.ArrowClockwise}
                        shortcut={{ modifiers: ["cmd"], key: "r" }}
                        onAction={revalidate}
                      />
                      <Action
                        title="Open Extension Preferences"
                        icon={Icon.Gear}
                        onAction={openExtensionPreferences}
                      />
                    </ActionPanel.Section>
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : null}

      <List.Section title="Cloudflare Dashboards">
        {dashboardLinks.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={{ source: link.icon, tintColor: Color.Orange }}
            title={link.title}
            subtitle={link.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open in Cloudflare" url={link.url} />
                <Action.CopyToClipboard title="Copy URL" content={link.url} />
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
