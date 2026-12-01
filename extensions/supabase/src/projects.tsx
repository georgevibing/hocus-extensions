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
  accessToken?: string;
}

interface SupabaseProject {
  id: string;
  organization_id?: string;
  name: string;
  region: string;
  status: string;
  created_at?: string;
  database?: {
    host?: string;
    version?: string;
  };
}

const QUICK_LINKS = [
  {
    id: "sb-dashboard",
    title: "Supabase Dashboard",
    subtitle: "supabase.com/dashboard/projects",
    url: "https://supabase.com/dashboard/projects",
    icon: Icon.AppWindowGrid2x2,
  },
  {
    id: "sb-tokens",
    title: "Create Personal Access Token",
    subtitle: "supabase.com/dashboard/account/tokens",
    url: "https://supabase.com/dashboard/account/tokens",
    icon: Icon.Key,
  },
  {
    id: "sb-docs",
    title: "Supabase Documentation",
    subtitle: "supabase.com/docs: Database, Auth, Edge Functions, Storage",
    url: "https://supabase.com/docs",
    icon: Icon.Book,
  },
  {
    id: "sb-status",
    title: "Supabase Status",
    subtitle: "status.supabase.com",
    url: "https://status.supabase.com",
    icon: Icon.CheckCircle,
  },
];

async function fetchProjects(token: string): Promise<SupabaseProject[]> {
  const res = await fetch("https://api.supabase.com/v1/projects", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`Supabase Management API returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as SupabaseProject[];
  return Array.isArray(data) ? data : [];
}

function statusColor(status: string): Color {
  const upper = status.toUpperCase();
  if (upper.includes("ACTIVE") || upper === "HEALTHY") return Color.Green;
  if (upper.includes("COMING") || upper.includes("RESTORING")) return Color.Yellow;
  if (upper.includes("PAUSE") || upper.includes("INACTIVE")) return Color.SecondaryText;
  return Color.Orange;
}

export default function Command() {
  const { accessToken } = getPreferenceValues<Preferences>();
  const token = (accessToken ?? "").trim();

  const { data, isLoading, error, revalidate } = usePromise(
    async (tok: string) => fetchProjects(tok),
    [token],
    { execute: token.length > 0, failureToastOptions: false },
  );

  const projects = data ?? [];

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search Supabase projects, regions, or dashboard links..."
    >
      {!token ? (
        <List.Section title="Connect Supabase">
          <List.Item
            id="setup-supabase"
            icon={{ source: Icon.Gear, tintColor: Color.Green }}
            title="Configure Supabase Access Token"
            subtitle="Add an sbp_ personal access token in Extension Preferences to list projects"
            accessories={[{ tag: { value: "Setup", color: Color.Green } }]}
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Create Access Token"
                  url="https://supabase.com/dashboard/account/tokens"
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      {error ? (
        <List.Section title="API Error">
          <List.Item
            id="sb-error"
            icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
            title="Could Not Load Supabase Projects"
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

      {projects.length > 0 ? (
        <List.Section title="Projects" subtitle={`${projects.length}`}>
          {projects.map((project) => {
            const base = `https://supabase.com/dashboard/project/${project.id}`;
            const apiUrl = `https://${project.id}.supabase.co`;
            const color = statusColor(project.status);

            return (
              <List.Item
                key={project.id}
                id={project.id}
                icon={{ source: Icon.Bolt, tintColor: color }}
                title={project.name}
                subtitle={project.id}
                keywords={[project.name, project.id, project.region, project.status]}
                accessories={[
                  { text: project.region, icon: Icon.Globe },
                  { tag: { value: project.status, color } },
                ]}
                actions={
                  <ActionPanel>
                    <ActionPanel.Section title="Jump to Studio">
                      <Action.OpenInBrowser title="Open Table Editor" url={`${base}/editor`} />
                      <Action.OpenInBrowser
                        title="Open SQL Editor"
                        icon={Icon.Code}
                        url={`${base}/sql`}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "s" }}
                      />
                      <Action.OpenInBrowser
                        title="Open Authentication"
                        icon={Icon.Person}
                        url={`${base}/auth/users`}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "a" }}
                      />
                      <Action.OpenInBrowser
                        title="Open Storage"
                        icon={Icon.HardDrive}
                        url={`${base}/storage/buckets`}
                      />
                      <Action.OpenInBrowser
                        title="Open Logs Explorer"
                        icon={Icon.Terminal}
                        url={`${base}/logs/explorer`}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "l" }}
                      />
                      <Action.OpenInBrowser
                        title="Open Edge Functions"
                        icon={Icon.Bolt}
                        url={`${base}/functions`}
                      />
                      <Action.OpenInBrowser title="Open Project Home" url={base} />
                    </ActionPanel.Section>
                    <ActionPanel.Section title="Copy">
                      <Action.CopyToClipboard
                        title="Copy Project Ref ID"
                        content={project.id}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                      <Action.CopyToClipboard title="Copy Project API URL" content={apiUrl} />
                      <Action.CopyToClipboard title="Copy Dashboard URL" content={base} />
                    </ActionPanel.Section>
                    <ActionPanel.Section>
                      <Action
                        title="Refresh Projects"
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

      <List.Section title="Quick Links">
        {QUICK_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={{ source: link.icon, tintColor: Color.Green }}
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
