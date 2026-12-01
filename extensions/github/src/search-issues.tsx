import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  getPreferenceValues,
} from "@hocus/api";
import { useFetch } from "@hocus/utils";

interface Preferences {
  token?: string;
}

interface GitHubLabel {
  name: string;
  color?: string;
}

interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  repository_url: string;
  body?: string | null;
  comments: number;
  created_at: string;
  updated_at: string;
  pull_request?: { url: string };
  user: {
    login: string;
  };
  labels: GitHubLabel[];
}

interface SearchIssuesResponse {
  total_count: number;
  items: GitHubIssue[];
}

function repoFromApiUrl(apiUrl: string): string {
  const parts = apiUrl.split("/repos/");
  return parts.length > 1 ? parts[1] : apiUrl;
}

export default function SearchGitHubIssues() {
  const [searchText, setSearchText] = useState("");
  const [filter, setFilter] = useState("all");
  const [showingDetail, setShowingDetail] = useState(true);

  const prefs = getPreferenceValues<Preferences>();
  const trimmed = searchText.trim();

  const headers = useMemo(() => {
    const h: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "hocus-github-extension/1.0.0",
    };
    if (prefs.token && prefs.token.trim().length > 0) {
      h.Authorization = `Bearer ${prefs.token.trim()}`;
    }
    return h;
  }, [prefs.token]);

  const queryParts: string[] = [];
  if (trimmed) queryParts.push(trimmed);
  if (filter === "open-issues") queryParts.push("is:issue is:open");
  if (filter === "open-prs") queryParts.push("is:pr is:open");
  if (filter === "closed") queryParts.push("is:closed");

  const fullQuery = queryParts.join(" ");
  const url = `https://api.github.com/search/issues?q=${encodeURIComponent(fullQuery || "is:open")}&sort=updated&per_page=25`;

  const { data, isLoading, error } = useFetch<SearchIssuesResponse>(url, {
    headers,
    execute: trimmed.length > 0,
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const issues = data?.items ?? [];

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showingDetail && issues.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search GitHub issues & PRs (e.g. repo:rust-lang/rust async)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Filter Type" value={filter} onChange={setFilter}>
          <List.Dropdown.Item title="All Issues & PRs" value="all" />
          <List.Dropdown.Item title="Open Issues" value="open-issues" />
          <List.Dropdown.Item title="Open Pull Requests" value="open-prs" />
          <List.Dropdown.Item title="Closed" value="closed" />
        </List.Dropdown>
      }
    >
      {trimmed.length === 0 ? (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title="Search GitHub Issues & Pull Requests"
          description="Type keywords or qualifiers like repo:owner/name, label:bug, or author:username."
        />
      ) : issues.length > 0 ? (
        <List.Section
          title={`Results for "${trimmed}"`}
          subtitle={data ? `${data.total_count.toLocaleString()} matches` : undefined}
        >
          {issues.map((item) => {
            const isPr = Boolean(item.pull_request);
            const repoName = repoFromApiUrl(item.repository_url);
            const stateColor =
              item.state === "open"
                ? Color.Green
                : isPr
                  ? Color.Purple
                  : Color.Red;
            const snippet = (item.body ?? "_No description provided._").slice(0, 1800);
            const markdown = [
              `## ${item.title}`,
              "",
              `\`${repoName}#${item.number}\` · opened by **@${item.user.login}**`,
              "",
              "---",
              "",
              snippet,
            ].join("\n");

            return (
              <List.Item
                key={item.id}
                id={String(item.id)}
                icon={{
                  source: isPr ? Icon.CodeBlock : Icon.Bug,
                  tintColor: stateColor,
                }}
                title={item.title}
                subtitle={showingDetail ? undefined : `${repoName}#${item.number}`}
                accessories={[
                  {
                    tag: {
                      value: isPr ? `PR ${item.state}` : item.state,
                      color: stateColor,
                    },
                  },
                ]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Repository" text={repoName} />
                        <List.Item.Detail.Metadata.Label title="Number" text={`#${item.number}`} />
                        <List.Item.Detail.Metadata.Label title="Author" text={`@${item.user.login}`} />
                        <List.Item.Detail.Metadata.Label title="Comments" text={String(item.comments)} />
                        {item.labels.length > 0 && (
                          <List.Item.Detail.Metadata.TagList title="Labels">
                            {item.labels.slice(0, 5).map((label) => (
                              <List.Item.Detail.Metadata.TagList.Item
                                key={label.name}
                                text={label.name}
                                color={Color.Blue}
                              />
                            ))}
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="GitHub"
                          text="Open Thread"
                          target={item.html_url}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on GitHub" url={item.html_url} />
                    <Action.CopyToClipboard
                      title="Copy URL"
                      content={item.html_url}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Reference"
                      content={`${repoName}#${item.number}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action
                      title={showingDetail ? "Hide Detail Pane" : "Show Detail Pane"}
                      icon={Icon.Sidebar}
                      shortcut={{ modifiers: ["cmd"], key: "d" }}
                      onAction={() => setShowingDetail((prev) => !prev)}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={error ? Icon.ExclamationMark : Icon.MagnifyingGlass}
          title={error ? "GitHub API Unavailable" : "No Issues or PRs Found"}
          description={
            error
              ? `${error.message}. Configure a GitHub token in extension preferences for higher rate limits.`
              : `No matching issues or pull requests for "${trimmed}".`
          }
        />
      )}
    </List>
  );
}
