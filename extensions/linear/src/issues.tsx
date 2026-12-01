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
  apiKey?: string;
}

interface LinearIssue {
  id: string;
  identifier: string;
  title: string;
  url: string;
  branchName: string;
  priority: number;
  priorityLabel: string;
  updatedAt: string;
  state: {
    name: string;
    type: string;
    color: string;
  };
  assignee?: {
    name: string;
  } | null;
  team?: {
    key: string;
    name: string;
  } | null;
}

interface GraphQLResponse {
  data?: {
    issues?: {
      nodes: LinearIssue[];
    };
  };
  errors?: Array<{ message: string }>;
}

const ISSUES_QUERY = `
  query RecentIssues($first: Int!) {
    issues(first: $first, orderBy: updatedAt) {
      nodes {
        id
        identifier
        title
        url
        branchName
        priority
        priorityLabel
        updatedAt
        state { name type color }
        assignee { name }
        team { key name }
      }
    }
  }
`;

const STATUS_FILTERS = [
  { title: "All Statuses", value: "all" },
  { title: "In Progress", value: "started" },
  { title: "Todo / Unstarted", value: "unstarted" },
  { title: "Backlog", value: "backlog" },
  { title: "Done", value: "completed" },
  { title: "Canceled", value: "canceled" },
];

const QUICK_LINKS = [
  {
    id: "my-issues",
    title: "My Assigned Issues",
    subtitle: "linear.app: Open your active issues",
    url: "https://linear.app/my-issues",
    icon: Icon.Person,
  },
  {
    id: "inbox",
    title: "Linear Inbox",
    subtitle: "linear.app: Notifications and mentions",
    url: "https://linear.app/inbox",
    icon: Icon.Tray,
  },
  {
    id: "api-settings",
    title: "Create Linear Personal API Key",
    subtitle: "linear.app/settings/api: Paste into extension preferences",
    url: "https://linear.app/settings/api",
    icon: Icon.Key,
  },
  {
    id: "new-issue",
    title: "New Issue in Browser",
    subtitle: "linear.app/new: File an issue directly on the web",
    url: "https://linear.app/new",
    icon: Icon.PlusCircle,
  },
];

function stateIcon(stateType: string): { source: Icon; tintColor: Color } {
  switch (stateType) {
    case "started":
      return { source: Icon.CircleProgress50, tintColor: Color.Yellow };
    case "completed":
      return { source: Icon.CheckCircle, tintColor: Color.Green };
    case "canceled":
      return { source: Icon.XMarkCircle, tintColor: Color.SecondaryText };
    case "backlog":
      return { source: Icon.Circle, tintColor: Color.SecondaryText };
    default:
      return { source: Icon.CircleProgress, tintColor: Color.Blue };
  }
}

function priorityColor(priority: number): Color {
  switch (priority) {
    case 1:
      return Color.Red;
    case 2:
      return Color.Orange;
    case 3:
      return Color.Yellow;
    case 4:
      return Color.Blue;
    default:
      return Color.SecondaryText;
  }
}

async function fetchLinearIssues(apiKey: string): Promise<LinearIssue[]> {
  const response = await fetch("https://api.linear.app/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: apiKey.trim(),
    },
    body: JSON.stringify({
      query: ISSUES_QUERY,
      variables: { first: 50 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Linear API returned HTTP ${response.status}`);
  }

  const json = (await response.json()) as GraphQLResponse;
  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors[0].message);
  }
  return json.data?.issues?.nodes ?? [];
}

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();
  const trimmedKey = (apiKey ?? "").trim();
  const [statusFilter, setStatusFilter] = useState("all");

  const { data, isLoading, error, revalidate } = usePromise(
    async (key: string) => fetchLinearIssues(key),
    [trimmedKey],
    { execute: trimmedKey.length > 0, failureToastOptions: false },
  );

  const filteredIssues = useMemo(() => {
    const items = data ?? [];
    if (statusFilter === "all") return items;
    return items.filter((issue) => issue.state?.type === statusFilter);
  }, [data, statusFilter]);

  if (!trimmedKey) {
    return (
      <List searchBarPlaceholder="Search Linear quick links...">
        <List.Section title="Connect Your Linear Account">
          <List.Item
            id="configure-key"
            icon={{ source: Icon.Gear, tintColor: Color.Purple }}
            title="Configure Linear API Key"
            subtitle="Add a personal API key to search and filter live issues"
            accessories={[{ tag: { value: "Setup", color: Color.Purple } }]}
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Create API Key in Linear"
                  url="https://linear.app/settings/api"
                />
              </ActionPanel>
            }
          />
        </List.Section>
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
                  <Action.OpenInBrowser title="Open in Linear" url={link.url} />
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

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search Linear issues by title, ID, assignee, or branch..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Filter by Status"
          value={statusFilter}
          onChange={setStatusFilter}
        >
          {STATUS_FILTERS.map((opt) => (
            <List.Dropdown.Item key={opt.value} title={opt.title} value={opt.value} />
          ))}
        </List.Dropdown>
      }
    >
      {error ? (
        <List.EmptyView
          icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
          title="Could Not Load Linear Issues"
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
        <List.Section title="Issues" subtitle={`${filteredIssues.length}`}>
          {filteredIssues.map((issue) => (
            <List.Item
              key={issue.id}
              id={issue.id}
              icon={stateIcon(issue.state?.type ?? "unstarted")}
              title={issue.title}
              subtitle={issue.identifier}
              keywords={[
                issue.identifier,
                issue.branchName,
                issue.assignee?.name ?? "",
                issue.team?.key ?? "",
                issue.state?.name ?? "",
              ]}
              accessories={[
                ...(issue.assignee ? [{ text: issue.assignee.name, icon: Icon.Person }] : []),
                {
                  tag: {
                    value: issue.state?.name ?? "Unknown",
                    color: issue.state?.color || Color.Blue,
                  },
                },
                ...(issue.priority > 0
                  ? [
                      {
                        tag: {
                          value: issue.priorityLabel,
                          color: priorityColor(issue.priority),
                        },
                      },
                    ]
                  : []),
              ]}
              actions={
                <ActionPanel>
                  <ActionPanel.Section>
                    <Action.OpenInBrowser title="Open in Linear" url={issue.url} />
                    <Action.CopyToClipboard
                      title="Copy Branch Name"
                      content={issue.branchName}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "b" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Issue ID"
                      content={issue.identifier}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Issue URL"
                      content={issue.url}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "u" }}
                    />
                  </ActionPanel.Section>
                  <ActionPanel.Section>
                    <Action
                      title="Refresh Issues"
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
      )}
      <List.EmptyView
        icon={Icon.MagnifyingGlass}
        title="No Matching Issues"
        description="Try adjusting your search query or status filter."
      />
    </List>
  );
}
