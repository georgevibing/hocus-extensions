import {
  Action,
  ActionPanel,
  Color,
  Form,
  Icon,
  List,
  LocalStorage,
  Toast,
  closeMainWindow,
  exec,
  fs,
  open,
  showToast,
  useNavigation,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface ZedProject {
  id: string;
  name: string;
  path: string;
  source: "Recent" | "Saved" | "Config";
}

const SAVED_KEY = "zed_saved_projects";

const RECENT_JSON_CANDIDATES = [
  "~/Library/Application Support/Zed/recent_projects.json",
  "~/.config/zed/recent_projects.json",
  "~/.local/share/zed/recent_projects.json",
];

const CONFIG_CANDIDATES = [
  { name: "Zed Settings (settings.json)", path: "~/.config/zed/settings.json" },
  { name: "Zed Keymap (keymap.json)", path: "~/.config/zed/keymap.json" },
  { name: "Zed Tasks (tasks.json)", path: "~/.config/zed/tasks.json" },
];

function basename(filePath: string): string {
  const cleaned = filePath.replace(/\/+$/, "");
  const idx = cleaned.lastIndexOf("/");
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}

async function getSavedPaths(): Promise<string[]> {
  try {
    const raw = await LocalStorage.getItem<string>(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

async function loadZedProjects(): Promise<ZedProject[]> {
  const seen = new Set<string>();
  const projects: ZedProject[] = [];

  const push = (p: string, source: ZedProject["source"], customName?: string) => {
    const trimmed = p.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    projects.push({
      id: trimmed,
      name: customName || basename(trimmed),
      path: trimmed,
      source,
    });
  };

  for (const saved of await getSavedPaths()) {
    push(saved, "Saved");
  }

  for (const candidate of RECENT_JSON_CANDIDATES) {
    try {
      if (await fs.exists(candidate)) {
        const raw = await fs.readTextFile(candidate);
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === "string") push(item, "Recent");
            else if (item && typeof item === "object" && typeof (item as Record<string, unknown>).path === "string") {
              push((item as Record<string, unknown>).path as string, "Recent");
            }
          }
        }
      }
    } catch {
      // Ignore unreadable or missing recent json
    }
  }

  for (const cfg of CONFIG_CANDIDATES) {
    try {
      if (await fs.exists(cfg.path)) {
        push(cfg.path, "Config", cfg.name);
      }
    } catch {
      // Ignore
    }
  }

  return projects;
}

function AddProjectForm({ onAdded }: { onAdded: () => void }) {
  const { pop } = useNavigation();

  async function handleSubmit(values: { path: string }) {
    const clean = (values.path || "").trim();
    if (!clean) {
      await showToast({ style: Toast.Style.Failure, title: "Enter a folder path" });
      return;
    }
    const existing = await getSavedPaths();
    if (!existing.includes(clean)) {
      await LocalStorage.setItem(SAVED_KEY, JSON.stringify([clean, ...existing]));
    }
    await showToast({ style: Toast.Style.Success, title: `Saved ${basename(clean)}` });
    onAdded();
    pop();
  }

  return (
    <Form
      navigationTitle="Add Zed Project"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Project" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="path"
        title="Project Path"
        placeholder="~/workspace/my-project"
        info="Full or tilde-prefixed path to a folder you want quick access to in Zed."
      />
    </Form>
  );
}

export default function ZedProjects() {
  const { data: projects, isLoading, revalidate } = usePromise(loadZedProjects, [], {
    failureToastOptions: false,
  });

  const items = projects ?? [];

  async function openInZed(projectPath: string) {
    try {
      const res = await exec("zed", [projectPath], { timeoutMs: 8000 });
      if (res.exitCode !== 0) {
        await open(projectPath, "Zed");
      }
      await closeMainWindow();
    } catch {
      try {
        await open(projectPath, "Zed");
        await closeMainWindow();
      } catch (err) {
        await showFailureToast(err, { title: "Failed to open project in Zed" });
      }
    }
  }

  async function removeSaved(projectPath: string) {
    const existing = await getSavedPaths();
    const next = existing.filter((p) => p !== projectPath);
    await LocalStorage.setItem(SAVED_KEY, JSON.stringify(next));
    await showToast({ style: Toast.Style.Success, title: "Removed saved project" });
    revalidate();
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search Zed projects & config files...">
      {items.length > 0 ? (
        <List.Section title="Zed Projects" subtitle={`${items.length} entries`}>
          {items.map((item) => (
            <List.Item
              key={item.id}
              id={item.id}
              icon={{
                source: item.source === "Config" ? Icon.Gear : Icon.Folder,
                tintColor: item.source === "Saved" ? Color.Blue : Color.SecondaryText,
              }}
              title={item.name}
              subtitle={item.path}
              keywords={[item.name, item.path, item.source]}
              accessories={[{ tag: item.source }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Open in Zed"
                    icon={Icon.Code}
                    onAction={() => openInZed(item.path)}
                  />
                  <Action.ShowInFinder path={item.path} />
                  <Action.CopyToClipboard
                    title="Copy Path"
                    content={item.path}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.Push
                    title="Add Project Path"
                    icon={Icon.Plus}
                    shortcut={{ modifiers: ["cmd"], key: "n" }}
                    target={<AddProjectForm onAdded={revalidate} />}
                  />
                  {item.source === "Saved" && (
                    <Action
                      title="Remove Saved Project"
                      icon={Icon.Trash}
                      style={Action.Style.Destructive}
                      shortcut={{ modifiers: ["ctrl"], key: "x" }}
                      onAction={() => removeSaved(item.path)}
                    />
                  )}
                  <Action
                    title="Refresh"
                    icon={Icon.ArrowClockwise}
                    shortcut={{ modifiers: ["cmd"], key: "r" }}
                    onAction={revalidate}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.Code}
          title="No Zed Projects Found"
          description="Add a project path with Cmd+N or open a project in Zed."
          actions={
            <ActionPanel>
              <Action.Push
                title="Add Project Path"
                icon={Icon.Plus}
                target={<AddProjectForm onAdded={revalidate} />}
              />
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
