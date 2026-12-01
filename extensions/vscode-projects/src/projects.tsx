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

interface ProjectEntry {
  id: string;
  name: string;
  path: string;
  kind: "Folder" | "Workspace";
}

const STORAGE_CANDIDATES = [
  "~/Library/Application Support/Code/User/globalStorage/storage.json",
  "~/.config/Code/User/globalStorage/storage.json",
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

function extractProjects(json: Record<string, unknown>): ProjectEntry[] {
  const seen = new Set<string>();
  const projects: ProjectEntry[] = [];

  const pushUri = (uri: unknown, kind: "Folder" | "Workspace") => {
    if (typeof uri !== "string") return;
    const p = uriToPath(uri);
    if (!p || seen.has(p)) return;
    seen.add(p);
    projects.push({
      id: p,
      name: basename(p),
      path: p,
      kind,
    });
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
  if (opened && Array.isArray(opened.workspaces3)) {
    for (const item of opened.workspaces3) {
      if (typeof item === "string") pushUri(item, "Folder");
      else if (item && typeof item === "object") {
        pushUri((item as Record<string, unknown>).configURIPath, "Workspace");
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

async function loadProjects(): Promise<{ projects: ProjectEntry[]; note?: string }> {
  for (const candidate of STORAGE_CANDIDATES) {
    try {
      if (await fs.exists(candidate)) {
        const raw = await fs.readTextFile(candidate);
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        return { projects: extractProjects(parsed) };
      }
    } catch {
      // Try next storage location
    }
  }
  return {
    projects: [],
    note: "Could not locate VS Code's storage.json. Open a folder in Visual Studio Code first.",
  };
}

export default function VSCodeProjects() {
  const { data, isLoading, revalidate } = usePromise(loadProjects, [], {
    failureToastOptions: false,
  });

  const projects = data?.projects ?? [];
  const note = data?.note;

  async function openInVSCode(projectPath: string) {
    try {
      const res = await exec("code", [projectPath], { timeoutMs: 8000 });
      if (res.exitCode !== 0) {
        await open(projectPath, "Visual Studio Code");
      }
      await closeMainWindow();
    } catch {
      try {
        await open(projectPath, "Visual Studio Code");
        await closeMainWindow();
      } catch (err) {
        await showFailureToast(err, { title: "Failed to open project in VS Code" });
      }
    }
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search recent VS Code projects...">
      {projects.length > 0 ? (
        <List.Section title="Recent VS Code Projects" subtitle={`${projects.length} found`}>
          {projects.map((project) => (
            <List.Item
              key={project.id}
              id={project.id}
              icon={{
                source: project.kind === "Workspace" ? Icon.Layers : Icon.Folder,
                tintColor: Color.Blue,
              }}
              title={project.name}
              subtitle={project.path}
              keywords={[project.name, project.path, project.kind]}
              accessories={[{ tag: project.kind }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Open in VS Code"
                    icon={Icon.Code}
                    onAction={() => openInVSCode(project.path)}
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
          title="No Recent VS Code Projects"
          description={note || "Open a folder or workspace in Visual Studio Code to see it listed here."}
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
