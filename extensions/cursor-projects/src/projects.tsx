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
  open,
  showToast,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface CursorProject {
  id: string;
  name: string;
  path: string;
  kind: "Folder" | "Workspace";
}

const STORAGE_CANDIDATES = [
  "~/Library/Application Support/Cursor/User/globalStorage/storage.json",
  "~/.config/Cursor/User/globalStorage/storage.json",
];

function uriToPath(uri: string): string | null {
  if (!uri.startsWith("file://")) return null;
  try {
    return decodeURIComponent(uri.slice("file://".length));
  } catch {
    return uri.slice("file://".length);
  }
}

function basename(filePath: string): string {
  const cleaned = filePath.replace(/\/+$/, "");
  const idx = cleaned.lastIndexOf("/");
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}

function extractProjects(json: Record<string, unknown>): CursorProject[] {
  const seen = new Set<string>();
  const projects: CursorProject[] = [];

  const pushUri = (uri: unknown, kind: "Folder" | "Workspace") => {
    if (typeof uri !== "string") return;
    const p = uriToPath(uri);
    if (!p || seen.has(p)) return;
    seen.add(p);
    projects.push({ id: p, name: basename(p), path: p, kind });
  };

  const opened = json.openedPathsList as Record<string, unknown> | undefined;
  if (opened && Array.isArray(opened.entries)) {
    for (const entry of opened.entries as Array<Record<string, unknown>>) {
      if (entry.folderUri) pushUri(entry.folderUri, "Folder");
      else if (entry.workspace && typeof entry.workspace === "object") {
        pushUri((entry.workspace as Record<string, unknown>).configPath, "Workspace");
      }
    }
  }

  const profiles = json.profileAssociations as Record<string, unknown> | undefined;
  const workspacesMap = profiles?.workspaces as Record<string, unknown> | undefined;
  if (workspacesMap && typeof workspacesMap === "object") {
    for (const uri of Object.keys(workspacesMap)) {
      pushUri(uri, uri.endsWith(".code-workspace") ? "Workspace" : "Folder");
    }
  }

  const backup = json.backupWorkspaces as Record<string, unknown> | undefined;
  if (backup && Array.isArray(backup.folders)) {
    for (const f of backup.folders as Array<Record<string, unknown>>) {
      pushUri(f.folderUri, "Folder");
    }
  }

  return projects;
}

async function loadProjects(): Promise<{ projects: CursorProject[]; note?: string }> {
  for (const candidate of STORAGE_CANDIDATES) {
    try {
      if (await fs.exists(candidate)) {
        const raw = await fs.readTextFile(candidate);
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        return { projects: extractProjects(parsed) };
      }
    } catch {
      // Try next path
    }
  }
  return {
    projects: [],
    note: "Could not find Cursor's storage.json. Open a folder in Cursor to populate recent projects.",
  };
}

export default function CursorProjects() {
  const { data, isLoading, revalidate } = usePromise(loadProjects, [], {
    failureToastOptions: false,
  });

  const projects = data?.projects ?? [];
  const note = data?.note;

  async function openInCursor(projectPath: string) {
    try {
      const res = await exec("cursor", [projectPath], { timeoutMs: 8000 });
      if (res.exitCode !== 0) {
        await open(projectPath, "Cursor");
      }
      await closeMainWindow();
    } catch {
      try {
        await open(projectPath, "Cursor");
        await closeMainWindow();
      } catch (err) {
        await showFailureToast(err, { title: "Failed to open project in Cursor" });
      }
    }
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search recent Cursor projects...">
      {projects.length > 0 ? (
        <List.Section title="Recent Cursor Projects" subtitle={`${projects.length} found`}>
          {projects.map((project) => (
            <List.Item
              key={project.id}
              id={project.id}
              icon={{
                source: project.kind === "Workspace" ? Icon.Layers : Icon.Folder,
                tintColor: Color.Purple,
              }}
              title={project.name}
              subtitle={project.path}
              keywords={[project.name, project.path, project.kind]}
              accessories={[{ tag: project.kind }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Open in Cursor"
                    icon={Icon.Code}
                    onAction={() => openInCursor(project.path)}
                  />
                  <Action.ShowInFinder path={project.path} />
                  <Action.CopyToClipboard
                    title="Copy Path"
                    content={project.path}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action
                    title="Refresh"
                    icon={Icon.ArrowClockwise}
                    shortcut={{ modifiers: ["cmd"], key: "r" }}
                    onAction={async () => {
                      revalidate();
                      await showToast({ style: Toast.Style.Success, title: "Refreshed projects" });
                    }}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.Code}
          title="No Recent Cursor Projects"
          description={note || "Open a folder in Cursor to see your recent projects here."}
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
