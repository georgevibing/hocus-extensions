import { useState } from "react";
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
  personalAccessToken?: string;
}

interface GitLabProject {
  id: number;
  name: string;
  path_with_namespace: string;
  description: string | null;
  web_url: string;
  ssh_url_to_repo: string;
  http_url_to_repo: string;
  star_count: number;
  forks_count: number;
  visibility?: string;
  last_activity_at?: string;
}

const QUICK_LINKS = [
  {
    id: "dashboard-projects",
    title: "Your GitLab Projects",
    subtitle: "gitlab.com/dashboard/projects",
    url: "https://gitlab.com/dashboard/projects",
    icon: Icon.Folder,
  },
  {
    id: "merge-requests",
    title: "Assigned Merge Requests",
    subtitle: "gitlab.com/dashboard/merge_requests",
    url: "https://gitlab.com/dashboard/merge_requests",
    icon: Icon.Code,
  },
  {
    id: "explore",
    title: "Explore Public Projects",
    subtitle: "gitlab.com/explore",
    url: "https://gitlab.com/explore",
    icon: Icon.Globe,
  },
  {
    id: "pat-settings",
    title: "Create Personal Access Token",
    subtitle: "gitlab.com/-/user_settings/personal_access_tokens",
    url: "https://gitlab.com/-/user_settings/personal_access_tokens",
    icon: Icon.Key,
  },
];

async function searchProjects(
  query: string,
  scope: string,
  token: string,
): Promise<GitLabProject[]> {
  const params = new URLSearchParams({
    per_page: "25",
    order_by: "last_activity_at",
    sort: "desc",
  });

  if (query.trim()) {
    params.set("search", query.trim());
  }
  if (scope === "membership") {
    params.set("membership", "true");
  } else if (scope === "starred") {
    params.set("starred", "true");
  } else if (!query.trim()) {
    params.set("order_by", "star_count");
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (token) {
    headers["PRIVATE-TOKEN"] = token;
  }

  const res = await fetch(`https://gitlab.com/api/v4/projects?${params.toString()}`, {
    headers,
  });

  if (!res.ok) {
    throw new Error(`GitLab API returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as GitLabProject[];
  return Array.isArray(data) ? data : [];
}

export default function Command() {
  const { personalAccessToken } = getPreferenceValues<Preferences>();
  const token = (personalAccessToken ?? "").trim();
  const [searchText, setSearchText] = useState("");
  const [scope, setScope] = useState(token ? "membership" : "public");

  const needsToken = (scope === "membership" || scope === "starred") && !token;

  const { data, isLoading, error, revalidate } = usePromise(
    async (q: string, sc: string, pat: string) => searchProjects(q, sc, pat),
    [searchText, scope, token],
    {
      execute: !needsToken,
      failureToastOptions: false,
    },
  );

  const projects = data ?? [];

  return (
    <List
      isLoading={isLoading}
      filtering={false}
      throttle
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search GitLab projects (e.g. runner, omnibus, inkscape)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Project Scope" value={scope} onChange={setScope}>
          <List.Dropdown.Item title="Public Projects" value="public" />
          <List.Dropdown.Item title="My Projects (Token)" value="membership" />
          <List.Dropdown.Item title="Starred (Token)" value="starred" />
        </List.Dropdown>
      }
    >
      {needsToken ? (
        <List.Section title="Personal Access Token Needed">
          <List.Item
            id="setup-token"
            icon={{ source: Icon.Key, tintColor: Color.Orange }}
            title="Configure GitLab Personal Access Token"
            subtitle="Required for My Projects and Starred scopes (Public search works without a token)"
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Create Token on GitLab"
                  url="https://gitlab.com/-/user_settings/personal_access_tokens"
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      {error ? (
        <List.Section title="Connection Notice">
          <List.Item
            id="error-item"
            icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
            title="Could Not Query GitLab API"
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

      {!needsToken && projects.length > 0 ? (
        <List.Section title="Projects" subtitle={`${projects.length}`}>
          {projects.map((project) => (
            <List.Item
              key={String(project.id)}
              id={String(project.id)}
              icon={{
                source: project.visibility === "private" ? Icon.Lock : Icon.Globe,
                tintColor: project.visibility === "private" ? Color.Yellow : Color.Orange,
              }}
              title={project.path_with_namespace}
              subtitle={project.description || undefined}
              accessories={[
                { text: `${project.star_count}`, icon: Icon.Star },
                ...(project.visibility
                  ? [
                      {
                        tag: {
                          value: project.visibility,
                          color:
                            project.visibility === "private" ? Color.Yellow : Color.SecondaryText,
                        },
                      },
                    ]
                  : []),
              ]}
              actions={
                <ActionPanel>
                  <ActionPanel.Section>
                    <Action.OpenInBrowser title="Open Project" url={project.web_url} />
                    <Action.OpenInBrowser
                      title="Open Merge Requests"
                      icon={Icon.Code}
                      url={`${project.web_url}/-/merge_requests`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "m" }}
                    />
                    <Action.OpenInBrowser
                      title="Open Issues"
                      icon={Icon.Bug}
                      url={`${project.web_url}/-/issues`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "i" }}
                    />
                    <Action.OpenInBrowser
                      title="Open Pipelines"
                      icon={Icon.Rocket}
                      url={`${project.web_url}/-/pipelines`}
                    />
                  </ActionPanel.Section>
                  <ActionPanel.Section>
                    <Action.CopyToClipboard
                      title="Copy SSH Clone URL"
                      content={project.ssh_url_to_repo}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy HTTPS Clone URL"
                      content={project.http_url_to_repo}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "h" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Project URL"
                      content={project.web_url}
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
          ))}
        </List.Section>
      ) : null}

      <List.Section title="Quick Links">
        {QUICK_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={link.icon}
            title={link.title}
            subtitle={link.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open in GitLab" url={link.url} />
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
