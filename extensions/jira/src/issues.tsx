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
import {
  JiraPreferences,
  buildAuthHeaders,
  isConfigured,
  normalizeSiteUrl,
} from "./jira-client";

interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    status?: {
      name: string;
      statusCategory?: { key?: string };
    };
    issuetype?: { name: string };
    priority?: { name: string };
    assignee?: { displayName: string } | null;
    project?: { key: string; name: string };
    updated?: string;
  };
}

const FILTER_PRESETS = [
  { title: "All Recent", value: "all" },
  { title: "Assigned to Me", value: "mine" },
  { title: "In Progress", value: "inprogress" },
  { title: "To Do", value: "todo" },
  { title: "Done", value: "done" },
];

const SETUP_LINKS = [
  {
    id: "api-tokens",
    title: "Create Atlassian API Token",
    subtitle: "id.atlassian.com/manage-profile/security/api-tokens",
    url: "https://id.atlassian.com/manage-profile/security/api-tokens",
    icon: Icon.Key,
  },
  {
    id: "jira-home",
    title: "Open Atlassian Home",
    subtitle: "home.atlassian.com: Find your *.atlassian.net site URL",
    url: "https://home.atlassian.com",
    icon: Icon.Globe,
  },
  {
    id: "jql-docs",
    title: "JQL Search Syntax Reference",
    subtitle: "Atlassian documentation for advanced Jira Query Language",
    url: "https://support.atlassian.com/jira-service-management-cloud/docs/use-advanced-search-with-jira-query-language-jql/",
    icon: Icon.Book,
  },
];

function buildJql(searchText: string, filter: string): string {
  const q = searchText.trim();
  if (q && (/[=~<>]/.test(q) || /\bORDER\s+BY\b/i.test(q))) {
    return q;
  }

  const clauses: string[] = [];
  if (filter === "mine") clauses.push("assignee = currentUser()");
  else if (filter === "inprogress") clauses.push('statusCategory = "In Progress"');
  else if (filter === "todo") clauses.push('statusCategory = "To Do"');
  else if (filter === "done") clauses.push('statusCategory = "Done"');

  if (q) {
    const escaped = q.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    if (/^[A-Z][A-Z0-9]+-\d+$/i.test(q)) {
      clauses.push(`key = "${escaped.toUpperCase()}"`);
    } else {
      clauses.push(`text ~ "${escaped}"`);
    }
  }

  const where = clauses.length > 0 ? `${clauses.join(" AND ")} ` : "";
  return `${where}ORDER BY updated DESC`;
}

function statusColor(categoryKey?: string): Color {
  switch (categoryKey) {
    case "done":
      return Color.Green;
    case "indeterminate":
      return Color.Blue;
    case "new":
      return Color.SecondaryText;
    default:
      return Color.Orange;
  }
}

async function fetchJiraIssues(
  siteUrl: string,
  email: string,
  apiToken: string,
  jql: string,
): Promise<JiraIssue[]> {
  const params = new URLSearchParams({
    jql,
    maxResults: "40",
    fields: "summary,status,issuetype,priority,assignee,project,updated",
  });

  const res = await fetch(`${siteUrl}/rest/api/3/search/jql?${params.toString()}`, {
    headers: buildAuthHeaders(email, apiToken),
  });

  if (!res.ok) {
    throw new Error(`Jira API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as { issues?: JiraIssue[] };
  return json.issues ?? [];
}

export default function Command() {
  const prefs = getPreferenceValues<JiraPreferences>();
  const configured = isConfigured(prefs);
  const siteUrl = normalizeSiteUrl(prefs.siteUrl);
  const [searchText, setSearchText] = useState("");
  const [filter, setFilter] = useState("all");

  const jql = buildJql(searchText, filter);

  const { data, isLoading, error, revalidate } = usePromise(
    async (base: string, email: string, token: string, query: string) =>
      fetchJiraIssues(base, email, token, query),
    [siteUrl, prefs.email ?? "", prefs.apiToken ?? "", jql],
    { execute: configured, failureToastOptions: false },
  );

  if (!configured) {
    return (
      <List searchBarPlaceholder="Search Jira setup links...">
        <List.Section title="Configure Jira Cloud">
          <List.Item
            id="setup-jira"
            icon={{ source: Icon.Gear, tintColor: Color.Blue }}
            title="Set Jira Site URL, Email & API Token"
            subtitle="Open Extension Preferences to enable live JQL search"
            accessories={[{ tag: { value: "Setup", color: Color.Blue } }]}
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Create Atlassian API Token"
                  url="https://id.atlassian.com/manage-profile/security/api-tokens"
                />
              </ActionPanel>
            }
          />
        </List.Section>
        <List.Section title="Quick Links">
          {SETUP_LINKS.map((link) => (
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

  const issues = data ?? [];

  return (
    <List
      isLoading={isLoading}
      filtering={false}
      throttle
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search by keyword, issue key (ENG-42), or JQL..."
      searchBarAccessory={
        <List.Dropdown tooltip="Quick Filter" value={filter} onChange={setFilter}>
          {FILTER_PRESETS.map((p) => (
            <List.Dropdown.Item key={p.value} title={p.title} value={p.value} />
          ))}
        </List.Dropdown>
      }
    >
      {error ? (
        <List.EmptyView
          icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
          title="Could Not Query Jira"
          description={error.message}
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
      ) : (
        <List.Section title="Jira Issues" subtitle={`${issues.length}`}>
          {issues.map((issue) => {
            const url = `${siteUrl}/browse/${issue.key}`;
            const statusName = issue.fields.status?.name ?? "Unknown";
            const catKey = issue.fields.status?.statusCategory?.key;
            return (
              <List.Item
                key={issue.id}
                id={issue.id}
                icon={{
                  source:
                    issue.fields.issuetype?.name?.toLowerCase() === "bug"
                      ? Icon.Bug
                      : Icon.CheckCircle,
                  tintColor: statusColor(catKey),
                }}
                title={issue.fields.summary}
                subtitle={issue.key}
                accessories={[
                  ...(issue.fields.assignee?.displayName
                    ? [{ text: issue.fields.assignee.displayName, icon: Icon.Person }]
                    : []),
                  { tag: { value: statusName, color: statusColor(catKey) } },
                  ...(issue.fields.priority?.name
                    ? [{ tag: issue.fields.priority.name }]
                    : []),
                ]}
                actions={
                  <ActionPanel>
                    <ActionPanel.Section>
                      <Action.OpenInBrowser title="Open in Jira" url={url} />
                      <Action.CopyToClipboard
                        title="Copy Issue Key"
                        content={issue.key}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                      <Action.CopyToClipboard
                        title="Copy Issue URL"
                        content={url}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "u" }}
                      />
                      <Action.CopyToClipboard
                        title="Copy Markdown Link"
                        content={`[${issue.key}: ${issue.fields.summary}](${url})`}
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
      )}
      <List.EmptyView
        icon={Icon.MagnifyingGlass}
        title="No Matching Jira Issues"
        description={`JQL: ${jql}`}
      />
    </List>
  );
}
