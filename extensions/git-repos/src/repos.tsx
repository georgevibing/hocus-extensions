import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  Toast,
  closeMainWindow,
  exec,
  fs,
  getPreferenceValues,
  open,
  showToast,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface Preferences {
  roots?: string;
  maxDepth?: string;
}

interface GitRepo {
  id: string;
  name: string;
  path: string;
  branch: string;
  remoteUrl?: string;
}

const IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  "target",
  "dist",
  "build",
  ".venv",
  "venv",
  ".next",
  ".cache",
]);

function normalizeRemoteToWebUrl(remote: string): string | undefined {
  const trimmed = remote.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed.replace(/\.git$/, "");
  }
  const sshMatch = /^git@([^:]+):(.+?)(?:\.git)?$/.exec(trimmed);
  if (sshMatch) {
    return `https://${sshMatch[1]}/${sshMatch[2]}`;
  }
  return undefined;
}

function joinPath(base: string, child: string): string {
  return base.endsWith("/") ? `${base}${child}` : `${base}/${child}`;
}

function basename(filePath: string): string {
  const clean = filePath.replace(/\/+$/, "");
  const idx = clean.lastIndexOf("/");
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

async function discoverRepoPaths(
  dir: string,
  depth: number,
  maxDepth: number,
  found: string[],
): Promise<void> {
  if (found.length >= 120) return;
  let entries: fs.DirEntry[];
  try {
    entries = await fs.readDir(dir);
  } catch {
    return;
  }

  const hasGit = entries.some((e) => e.name === ".git");
  if (hasGit) {
    found.push(dir);
    return;
  }

  if (depth >= maxDepth) return;

  for (const entry of entries) {
    if (!entry.isDirectory || entry.name.startsWith(".") || IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    await discoverRepoPaths(joinPath(dir, entry.name), depth + 1, maxDepth, found);
    if (found.length >= 120) break;
  }
}

async function inspectRepo(repoPath: string): Promise<GitRepo> {
  let branch = "detached";
  let remoteUrl: string | undefined;

  try {
    const branchRes = await exec("git", ["-C", repoPath, "rev-parse", "--abbrev-ref", "HEAD"], {
      timeoutMs: 3000,
    });
    if (branchRes.exitCode === 0 && branchRes.stdout.trim()) {
      branch = branchRes.stdout.trim();
    }
  } catch {
    branch = "git";
  }

  try {
    const remoteRes = await exec("git", ["-C", repoPath, "remote", "get-url", "origin"], {
      timeoutMs: 3000,
    });
    if (remoteRes.exitCode === 0) {
      remoteUrl = normalizeRemoteToWebUrl(remoteRes.stdout);
    }
  } catch {
    // No origin remote
  }

  return {
    id: repoPath,
    name: basename(repoPath),
    path: repoPath,
    branch,
    remoteUrl,
  };
}

async function scanAllRepos(rootsPref: string, maxDepth: number): Promise<GitRepo[]> {
  const roots = rootsPref
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);

  const repoPaths: string[] = [];
  for (const root of roots) {
    await discoverRepoPaths(root, 0, maxDepth, repoPaths);
  }

  const uniquePaths = Array.from(new Set(repoPaths)).sort((a, b) =>
    basename(a).localeCompare(basename(b)),
  );

  const repos: GitRepo[] = [];
  const batchSize = 8;
  for (let i = 0; i < uniquePaths.length; i += batchSize) {
    const batch = uniquePaths.slice(i, i + batchSize);
    const inspected = await Promise.all(batch.map((p) => inspectRepo(p)));
    repos.push(...inspected);
  }
  return repos;
}

export default function LocalGitRepos() {
  const prefs = getPreferenceValues<Preferences>();
  const rootsPref = prefs.roots?.trim() || "~/workspace";
  const maxDepth = Math.min(3, Math.max(1, Number(prefs.maxDepth || "2") || 2));

  const { data: repos, isLoading, revalidate } = usePromise(
    scanAllRepos,
    [rootsPref, maxDepth],
    { failureToastOptions: false },
  );

  const items = repos ?? [];

  async function openInTerminal(repoPath: string) {
    try {
      await open(repoPath, "Terminal");
      await closeMainWindow();
    } catch (err) {
      await showFailureToast(err, { title: "Unable to open in Terminal" });
    }
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search local Git repositories or branches...">
      {items.length > 0 ? (
        <List.Section
          title={`Git Repositories (${rootsPref})`}
          subtitle={`${items.length} found`}
        >
          {items.map((repo) => (
            <List.Item
              key={repo.id}
              id={repo.id}
              icon={{ source: Icon.Folder, tintColor: Color.Orange }}
              title={repo.name}
              subtitle={repo.path}
              keywords={[repo.name, repo.path, repo.branch]}
              accessories={[
                {
                  tag: {
                    value: repo.branch,
                    color: repo.branch === "main" || repo.branch === "master" ? Color.Green : Color.Blue,
                  },
                },
              ]}
              actions={
                <ActionPanel>
                  <Action.ShowInFinder path={repo.path} />
                  <Action
                    title="Open in Terminal"
                    icon={Icon.Terminal}
                    shortcut={{ modifiers: ["cmd"], key: "t" }}
                    onAction={() => openInTerminal(repo.path)}
                  />
                  {repo.remoteUrl && (
                    <Action.OpenInBrowser
                      title="Open Remote Repository"
                      url={repo.remoteUrl}
                      shortcut={{ modifiers: ["cmd"], key: "o" }}
                    />
                  )}
                  <Action.CopyToClipboard
                    title="Copy Path"
                    content={repo.path}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy cd Command"
                    content={`cd ${repo.path}`}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action
                    title="Rescan Workspace"
                    icon={Icon.ArrowClockwise}
                    shortcut={{ modifiers: ["cmd"], key: "r" }}
                    onAction={async () => {
                      revalidate();
                      await showToast({ style: Toast.Style.Success, title: "Rescanning repositories" });
                    }}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.Folder}
          title="No Git Repositories Found"
          description={`No .git repositories found under "${rootsPref}". Adjust Workspace Roots in preferences.`}
          actions={
            <ActionPanel>
              <Action title="Rescan" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
