import { useEffect, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  fs,
  getPreferenceValues,
  open,
  openExtensionPreferences,
  showInFinder,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  vaultPath?: string;
  dailyNotesFolder?: string;
}

interface NoteEntry {
  id: string;
  title: string;
  relativePath: string;
  fullPath: string;
  folder: string;
  modifiedAtMs: number;
}

const IGNORED_DIRS = new Set([".obsidian", ".git", ".trash", "node_modules", ".DS_Store"]);
const MAX_NOTES = 400;
const MAX_DEPTH = 6;

function normalizeBase(raw?: string): string {
  const cleaned = (raw ?? "~/Documents/Obsidian").trim().replace(/\/+$/, "");
  return cleaned || "~/Documents/Obsidian";
}

function joinPath(base: string, part: string): string {
  if (!base) return part;
  return `${base.replace(/\/+$/, "")}/${part.replace(/^\/+/, "")}`;
}

async function scanVaultNotes(vaultRoot: string): Promise<NoteEntry[]> {
  const vaultExists = await fs.exists(vaultRoot);
  if (!vaultExists) {
    return [];
  }

  const notes: NoteEntry[] = [];

  async function walk(dirPath: string, relPrefix: string, depth: number): Promise<void> {
    if (depth > MAX_DEPTH || notes.length >= MAX_NOTES) return;
    let entries: fs.DirEntry[] = [];
    try {
      entries = await fs.readDir(dirPath);
    } catch {
      return;
    }

    for (const entry of entries) {
      if (notes.length >= MAX_NOTES) break;
      if (entry.name.startsWith(".") || IGNORED_DIRS.has(entry.name)) continue;

      const fullPath = joinPath(dirPath, entry.name);
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;

      if (entry.isDirectory) {
        await walk(fullPath, relPath, depth + 1);
      } else if (entry.isFile && entry.name.toLowerCase().endsWith(".md")) {
        let modifiedAtMs = 0;
        try {
          const st = await fs.stat(fullPath);
          modifiedAtMs = st.modifiedAtMs ?? 0;
        } catch {
          // ignore stat errors
        }
        const title = entry.name.replace(/\.md$/i, "");
        notes.push({
          id: relPath,
          title,
          relativePath: relPath,
          fullPath,
          folder: relPrefix || "Vault Root",
          modifiedAtMs,
        });
      }
    }
  }

  await walk(vaultRoot, "", 0);
  notes.sort((a, b) => b.modifiedAtMs - a.modifiedAtMs);
  return notes;
}

export default function SearchObsidianCommand() {
  const prefs = getPreferenceValues<Preferences>();
  const vaultPath = normalizeBase(prefs.vaultPath);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewCache, setPreviewCache] = useState<Record<string, string>>({});

  const { data: notes = [], isLoading, error, revalidate } = usePromise(
    async (root: string) => scanVaultNotes(root),
    [vaultPath],
    { failureToastOptions: false },
  );

  const selectedNote = notes.find((n) => n.id === selectedId) ?? notes[0];

  useEffect(() => {
    if (!selectedNote) return;
    if (previewCache[selectedNote.id] !== undefined) return;
    let cancelled = false;
    fs.readTextFile(selectedNote.fullPath)
      .then((content) => {
        if (!cancelled) {
          setPreviewCache((prev) => ({ ...prev, [selectedNote.id]: content.slice(0, 12000) }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewCache((prev) => ({
            ...prev,
            [selectedNote.id]: "_Unable to read note preview._",
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedNote, previewCache]);

  const showEmpty = !isLoading && notes.length === 0;

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={!showEmpty}
      searchBarPlaceholder={`Search notes in ${vaultPath}...`}
      onSelectionChange={(id) => setSelectedId(id)}
    >
      {showEmpty ? (
        <List.EmptyView
          icon={error ? Icon.Warning : Icon.Document}
          title={error ? "Cannot access Obsidian vault" : "No Markdown notes found"}
          description={
            error
              ? `${error.message}. Ensure your vault path is inside ~/Documents, ~/Obsidian, or iCloud Obsidian.`
              : `No .md files found in "${vaultPath}". Update your Vault Path in Extension Preferences.`
          }
          actions={
            <ActionPanel>
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              <Action
                title="Open Obsidian App"
                icon={Icon.AppWindow}
                onAction={() => open("obsidian://open")}
              />
              <Action title="Retry Scan" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Vault Notes" subtitle={`${notes.length} notes`}>
          {notes.map((note) => {
            const preview = previewCache[note.id];
            const wikilink = `[[${note.title}]]`;
            const obsidianUri = `obsidian://open?path=${encodeURIComponent(note.fullPath)}`;

            return (
              <List.Item
                key={note.id}
                id={note.id}
                icon={Icon.Document}
                title={note.title}
                subtitle={note.folder !== "Vault Root" ? note.folder : undefined}
                keywords={[note.folder, note.relativePath]}
                detail={
                  <List.Item.Detail
                    isLoading={preview === undefined && selectedNote?.id === note.id}
                    markdown={preview ?? `# ${note.title}\n\n_Loading preview..._`}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Folder" text={note.folder} />
                        <List.Item.Detail.Metadata.Label title="Wikilink" text={wikilink} />
                        {note.modifiedAtMs > 0 && (
                          <List.Item.Detail.Metadata.Label
                            title="Modified"
                            text={new Date(note.modifiedAtMs).toLocaleString()}
                          />
                        )}
                        <List.Item.Detail.Metadata.TagList title="Format">
                          <List.Item.Detail.Metadata.TagList.Item text="Markdown" color={Color.Purple} />
                        </List.Item.Detail.Metadata.TagList>
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action
                      title="Open in Obsidian"
                      icon={Icon.AppWindow}
                      onAction={() => open(obsidianUri)}
                    />
                    <Action.CopyToClipboard title="Copy Wikilink" content={wikilink} />
                    {preview && (
                      <Action.CopyToClipboard
                        title="Copy Note Content"
                        content={preview}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                    )}
                    <Action.CopyToClipboard title="Copy File Path" content={note.fullPath} />
                    <Action
                      title="Show in Finder"
                      icon={Icon.Finder}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "f" }}
                      onAction={() => showInFinder(note.fullPath)}
                    />
                    <Action
                      title="Refresh Vault"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
                    />
                    <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}
    </List>
  );
}
