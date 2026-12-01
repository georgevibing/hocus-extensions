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
  teamId?: string;
}

interface VercelDeployment {
  uid: string;
  name: string;
  url: string;
  state?: string;
  readyState?: string;
  target?: string | null;
  created: number;
  inspectorUrl?: string;
  meta?: {
    githubCommitMessage?: string;
    githubCommitRef?: string;
    gitlabCommitMessage?: string;
    gitlabCommitRef?: string;
  };
}

interface VercelProject {
  id: string;
  name: string;
  framework?: string | null;
  updatedAt?: number;
}

interface VercelData {
  deployments: VercelDeployment[];
  projects: VercelProject[];
}

const DASHBOARD_LINKS = [
  {
    id: "overview",
    title: "Vercel Dashboard",
    subtitle: "vercel.com/dashboard: Projects overview",
    url: "https://vercel.com/dashboard",
    icon: Icon.AppWindowGrid2x2,
  },
  {
    id: "domains",
    title: "Domains",
    subtitle: "vercel.com/dashboard/domains",
    url: "https://vercel.com/dashboard/domains",
    icon: Icon.Globe,
  },
  {
    id: "storage",
    title: "Storage (Blob / Edge Config / Postgres)",
    subtitle: "vercel.com/dashboard/stores",
    url: "https://vercel.com/dashboard/stores",
    icon: Icon.HardDrive,
  },
  {
    id: "logs",
    title: "Runtime & Monitoring Logs",
    subtitle: "vercel.com/dashboard/logs",
    url: "https://vercel.com/dashboard/logs",
    icon: Icon.Terminal,
  },
  {
    id: "tokens",
    title: "Create Vercel API Token",
    subtitle: "vercel.com/account/tokens: Paste into Extension Preferences",
    url: "https://vercel.com/account/tokens",
    icon: Icon.Key,
  },
];

function stateVisual(state: string): { icon: Icon; color: Color } {
  switch (state.toUpperCase()) {
    case "READY":
      return { icon: Icon.CheckCircle, color: Color.Green };
    case "BUILDING":
    case "INITIALIZING":
      return { icon: Icon.CircleProgress50, color: Color.Yellow };
    case "ERROR":
      return { icon: Icon.XMarkCircle, color: Color.Red };
    case "CANCELED":
      return { icon: Icon.MinusCircle, color: Color.SecondaryText };
    default:
      return { icon: Icon.Clock, color: Color.Blue };
  }
}

function relativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

async function fetchVercelData(token: string, teamId: string): Promise<VercelData> {
  const teamQuery = teamId ? `&teamId=${encodeURIComponent(teamId)}` : "";
  const headers = { Authorization: `Bearer ${token}` };

  const [depRes, projRes] = await Promise.all([
    fetch(`https://api.vercel.com/v6/deployments?limit=25${teamQuery}`, { headers }),
    fetch(`https://api.vercel.com/v9/projects?limit=20${teamQuery}`, { headers }),
  ]);

  if (!depRes.ok) {
    throw new Error(`Vercel Deployments API returned HTTP ${depRes.status}`);
  }

  const depJson = (await depRes.json()) as { deployments?: VercelDeployment[] };
  const projJson = projRes.ok
    ? ((await projRes.json()) as { projects?: VercelProject[] })
    : { projects: [] };

  return {
    deployments: depJson.deployments ?? [],
    projects: projJson.projects ?? [],
  };
}

export default function Command() {
  const { apiToken, teamId } = getPreferenceValues<Preferences>();
  const token = (apiToken ?? "").trim();
  const cleanTeamId = (teamId ?? "").trim();
  const [stateFilter, setStateFilter] = useState("ALL");

  const { data, isLoading, error, revalidate } = usePromise(
    async (tok: string, team: string) => fetchVercelData(tok, team),
    [token, cleanTeamId],
    { execute: token.length > 0, failureToastOptions: false },
  );

  const deployments = useMemo(() => {
    const items = data?.deployments ?? [];
    if (stateFilter === "ALL") return items;
    return items.filter(
      (d) => (d.readyState ?? d.state ?? "").toUpperCase() === stateFilter,
    );
  }, [data, stateFilter]);

  const projects = data?.projects ?? [];

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search Vercel deployments, branches, projects, or dashboard links..."
      searchBarAccessory={
        token ? (
          <List.Dropdown
            tooltip="Filter by State"
            value={stateFilter}
            onChange={setStateFilter}
          >
            <List.Dropdown.Item title="All States" value="ALL" />
            <List.Dropdown.Item title="Ready" value="READY" />
            <List.Dropdown.Item title="Building" value="BUILDING" />
            <List.Dropdown.Item title="Error" value="ERROR" />
            <List.Dropdown.Item title="Queued" value="QUEUED" />
            <List.Dropdown.Item title="Canceled" value="CANCELED" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {!token ? (
        <List.Section title="Connect Vercel">
          <List.Item
            id="configure-vercel"
            icon={{ source: Icon.Gear, tintColor: Color.Blue }}
            title="Configure Vercel API Token"
            subtitle="Add a token in Extension Preferences to list live deployments and projects"
            accessories={[{ tag: { value: "Setup", color: Color.Blue } }]}
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Create Token in Vercel"
                  url="https://vercel.com/account/tokens"
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      {error ? (
        <List.Section title="API Error">
          <List.Item
            id="vercel-error"
            icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
            title="Failed to Fetch Vercel Deployments"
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

      {deployments.length > 0 ? (
        <List.Section title="Recent Deployments" subtitle={`${deployments.length}`}>
          {deployments.map((dep) => {
            const state = (dep.readyState ?? dep.state ?? "QUEUED").toUpperCase();
            const vis = stateVisual(state);
            const previewUrl = dep.url.startsWith("http") ? dep.url : `https://${dep.url}`;
            const inspectorUrl =
              dep.inspectorUrl || `https://vercel.com/dashboard?search=${encodeURIComponent(dep.name)}`;
            const commitMsg =
              dep.meta?.githubCommitMessage ||
              dep.meta?.gitlabCommitMessage ||
              dep.url;
            const branch =
              dep.meta?.githubCommitRef || dep.meta?.gitlabCommitRef || undefined;

            return (
              <List.Item
                key={dep.uid}
                id={dep.uid}
                icon={{ source: vis.icon, tintColor: vis.color }}
                title={dep.name}
                subtitle={commitMsg.split("\n")[0]}
                keywords={[dep.name, dep.url, branch ?? "", state, dep.target ?? "preview"]}
                accessories={[
                  ...(branch ? [{ text: branch, icon: Icon.Code }] : []),
                  {
                    tag: {
                      value: dep.target === "production" ? "Prod" : "Preview",
                      color: dep.target === "production" ? Color.Purple : Color.SecondaryText,
                    },
                  },
                  { tag: { value: state, color: vis.color } },
                  { text: relativeTime(dep.created) },
                ]}
                actions={
                  <ActionPanel>
                    <ActionPanel.Section>
                      <Action.OpenInBrowser title="Open Preview URL" url={previewUrl} />
                      <Action.OpenInBrowser
                        title="Open Build Logs / Inspector"
                        icon={Icon.Terminal}
                        url={inspectorUrl}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "l" }}
                      />
                      <Action.CopyToClipboard
                        title="Copy Preview URL"
                        content={previewUrl}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                      <Action.CopyToClipboard
                        title="Copy Inspector URL"
                        content={inspectorUrl}
                      />
                    </ActionPanel.Section>
                    <ActionPanel.Section>
                      <Action
                        title="Refresh"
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

      {projects.length > 0 ? (
        <List.Section title="Projects" subtitle={`${projects.length}`}>
          {projects.map((proj) => {
            const url = `https://vercel.com/dashboard?search=${encodeURIComponent(proj.name)}`;
            return (
              <List.Item
                key={proj.id}
                id={`proj-${proj.id}`}
                icon={Icon.Box}
                title={proj.name}
                subtitle={proj.framework || "Project"}
                accessories={proj.framework ? [{ tag: proj.framework }] : undefined}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open in Vercel Dashboard" url={url} />
                    <Action.CopyToClipboard title="Copy Project Name" content={proj.name} />
                    <Action.CopyToClipboard title="Copy Project ID" content={proj.id} />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : null}

      <List.Section title="Dashboard Quick Links">
        {DASHBOARD_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={link.icon}
            title={link.title}
            subtitle={link.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open in Browser" url={link.url} />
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
