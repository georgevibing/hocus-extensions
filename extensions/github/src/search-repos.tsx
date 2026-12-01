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

interface GitHubRepo {
  id: number;
  full_name: string;
  name: string;
  description: string | null;
  html_url: string;
  clone_url: string;
  ssh_url: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  license?: { spdx_id?: string; name?: string } | null;
  topics?: string[];
  updated_at: string;
  private?: boolean;
  owner: {
    login: string;
  };
}

interface SearchReposResponse {
  total_count: number;
  items: GitHubRepo[];
}

const STARTER_REPOS: GitHubRepo[] = [
  {
    id: 10270250,
    full_name: "facebook/react",
    name: "react",
    description: "The library for web and native user interfaces.",
    html_url: "https://github.com/facebook/react",
    clone_url: "https://github.com/facebook/react.git",
    ssh_url: "git@github.com:facebook/react.git",
    stargazers_count: 234000,
    forks_count: 48000,
    open_issues_count: 950,
    language: "JavaScript",
    license: { spdx_id: "MIT" },
    topics: ["react", "ui", "frontend"],
    updated_at: "2026-01-01T00:00:00Z",
    owner: { login: "facebook" },
  },
  {
    id: 724712,
    full_name: "rust-lang/rust",
    name: "rust",
    description: "Empowering everyone to build reliable and efficient software.",
    html_url: "https://github.com/rust-lang/rust",
    clone_url: "https://github.com/rust-lang/rust.git",
    ssh_url: "git@github.com:rust-lang/rust.git",
    stargazers_count: 102000,
    forks_count: 13200,
    open_issues_count: 10200,
    language: "Rust",
    license: { spdx_id: "MIT" },
    topics: ["rust", "compiler", "systems"],
    updated_at: "2026-01-01T00:00:00Z",
    owner: { login: "rust-lang" },
  },
  {
    id: 20929025,
    full_name: "microsoft/TypeScript",
    name: "TypeScript",
    description: "TypeScript is a superset of JavaScript that compiles to clean JavaScript output.",
    html_url: "https://github.com/microsoft/TypeScript",
    clone_url: "https://github.com/microsoft/TypeScript.git",
    ssh_url: "git@github.com:microsoft/TypeScript.git",
    stargazers_count: 103000,
    forks_count: 12700,
    open_issues_count: 5900,
    language: "TypeScript",
    license: { spdx_id: "Apache-2.0" },
    topics: ["typescript", "javascript", "compiler"],
    updated_at: "2026-01-01T00:00:00Z",
    owner: { login: "microsoft" },
  },
  {
    id: 4164482,
    full_name: "zed-industries/zed",
    name: "zed",
    description: "Code at the speed of thought – high-performance, multiplayer code editor in Rust.",
    html_url: "https://github.com/zed-industries/zed",
    clone_url: "https://github.com/zed-industries/zed.git",
    ssh_url: "git@github.com:zed-industries/zed.git",
    stargazers_count: 58000,
    forks_count: 4100,
    open_issues_count: 2300,
    language: "Rust",
    license: { spdx_id: "GPL-3.0" },
    topics: ["editor", "rust", "collaboration"],
    updated_at: "2026-01-01T00:00:00Z",
    owner: { login: "zed-industries" },
  },
  {
    id: 70107786,
    full_name: "vercel/next.js",
    name: "next.js",
    description: "The React Framework for the Web.",
    html_url: "https://github.com/vercel/next.js",
    clone_url: "https://github.com/vercel/next.js.git",
    ssh_url: "git@github.com:vercel/next.js.git",
    stargazers_count: 130000,
    forks_count: 28000,
    open_issues_count: 3100,
    language: "JavaScript",
    license: { spdx_id: "MIT" },
    topics: ["nextjs", "react", "ssr"],
    updated_at: "2026-01-01T00:00:00Z",
    owner: { login: "vercel" },
  },
];

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function languageColor(lang: string | null): Color {
  switch (lang) {
    case "TypeScript":
    case "Go":
    case "Python":
      return Color.Blue;
    case "Rust":
    case "Swift":
    case "Java":
      return Color.Orange;
    case "JavaScript":
      return Color.Yellow;
    case "Ruby":
    case "C++":
      return Color.Red;
    case "C#":
    case "Vue":
      return Color.Green;
    default:
      return Color.Purple;
  }
}

export default function SearchGitHubRepos() {
  const [searchText, setSearchText] = useState("");
  const [sort, setSort] = useState("stars");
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

  const url = trimmed
    ? `https://api.github.com/search/repositories?q=${encodeURIComponent(trimmed)}&sort=${encodeURIComponent(sort)}&per_page=25`
    : "https://api.github.com/search/repositories?q=stars:>10000&sort=stars&per_page=15";

  const { data, isLoading, error } = useFetch<SearchReposResponse>(url, {
    headers,
    execute: trimmed.length > 0,
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const repos = trimmed.length > 0 ? (data?.items ?? []) : STARTER_REPOS;

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showingDetail}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search GitHub repositories (e.g. typescript, next.js)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Sort By" value={sort} onChange={setSort}>
          <List.Dropdown.Item title="Most Stars" value="stars" />
          <List.Dropdown.Item title="Recently Updated" value="updated" />
          <List.Dropdown.Item title="Most Forks" value="forks" />
          <List.Dropdown.Item title="Best Match" value="best-match" />
        </List.Dropdown>
      }
    >
      {repos.length > 0 ? (
        <List.Section
          title={trimmed ? `Results for "${trimmed}"` : "Popular Repositories"}
          subtitle={trimmed && data ? `${formatCount(data.total_count)} matches` : "Type to search GitHub"}
        >
          {repos.map((repo) => {
            const detailMarkdown = [
              `# ${repo.full_name}`,
              "",
              repo.description || "_No description provided._",
              "",
              "### Clone",
              "```bash",
              `git clone ${repo.clone_url}`,
              "```",
            ].join("\n");

            return (
              <List.Item
                key={repo.id}
                id={String(repo.id)}
                icon={repo.private ? Icon.Lock : Icon.Code}
                title={repo.full_name}
                subtitle={showingDetail ? undefined : (repo.description ?? "")}
                accessories={
                  showingDetail
                    ? [{ text: `★ ${formatCount(repo.stargazers_count)}` }]
                    : [
                        ...(repo.language
                          ? [{ tag: { value: repo.language, color: languageColor(repo.language) } }]
                          : []),
                        { text: `★ ${formatCount(repo.stargazers_count)}` },
                      ]
                }
                detail={
                  <List.Item.Detail
                    markdown={detailMarkdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label
                          title="Stars"
                          text={repo.stargazers_count.toLocaleString()}
                          icon={Icon.Star}
                        />
                        <List.Item.Detail.Metadata.Label
                          title="Forks"
                          text={repo.forks_count.toLocaleString()}
                        />
                        <List.Item.Detail.Metadata.Label
                          title="Open Issues"
                          text={repo.open_issues_count.toLocaleString()}
                          icon={Icon.Bug}
                        />
                        {repo.language && (
                          <List.Item.Detail.Metadata.TagList title="Language">
                            <List.Item.Detail.Metadata.TagList.Item
                              text={repo.language}
                              color={languageColor(repo.language)}
                            />
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        <List.Item.Detail.Metadata.Label
                          title="License"
                          text={repo.license?.spdx_id || repo.license?.name || "None"}
                        />
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="GitHub"
                          text={repo.full_name}
                          target={repo.html_url}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on GitHub" url={repo.html_url} />
                    <Action.CopyToClipboard
                      title="Copy HTTPS Clone URL"
                      content={repo.clone_url}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy SSH Clone URL"
                      content={repo.ssh_url}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Repository URL"
                      content={repo.html_url}
                    />
                    <Action.OpenInBrowser
                      title="Open Issues"
                      url={`${repo.html_url}/issues`}
                      shortcut={{ modifiers: ["cmd"], key: "i" }}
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
          title={error ? "GitHub API Unavailable" : "No Repositories Found"}
          description={
            error
              ? `${error.message}. Add a GitHub Personal Access Token in preferences to raise rate limits.`
              : `No repositories matched "${trimmed}".`
          }
        />
      )}
    </List>
  );
}
