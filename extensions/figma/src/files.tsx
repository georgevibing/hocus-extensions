import { useCallback, useEffect, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  Image,
  List,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
} from "@hocus/api";

interface Preferences {
  accessToken?: string;
  teamIds?: string;
}

interface FigmaUser {
  id: string;
  handle: string;
  email?: string;
}

interface FigmaProject {
  id: string;
  name: string;
}

interface FigmaFileItem {
  key: string;
  name: string;
  thumbnail_url?: string;
  last_modified?: string;
  projectName: string;
}

const QUICK_JUMPS = [
  { id: "new-design", title: "New Design File", subtitle: "figma.new", url: "https://figma.new", icon: Icon.NewDocument, color: Color.Blue },
  { id: "new-figjam", title: "New FigJam Board", subtitle: "figjam.new", url: "https://figjam.new", icon: Icon.Brush, color: Color.Purple },
  { id: "new-slides", title: "New Figma Slides", subtitle: "slides.new", url: "https://slides.new", icon: Icon.AppWindow, color: Color.Orange },
  { id: "recent", title: "Recent Files", subtitle: "figma.com/files/recent", url: "https://www.figma.com/files/recent", icon: Icon.Clock, color: Color.Green },
  { id: "drafts", title: "Drafts", subtitle: "figma.com/files/drafts", url: "https://www.figma.com/files/drafts", icon: Icon.Document, color: Color.Yellow },
  { id: "community", title: "Figma Community", subtitle: "Explore templates, plugins & UI kits", url: "https://www.figma.com/community", icon: Icon.Globe, color: Color.Magenta },
];

function formatRelativeDate(iso?: string): string {
  if (!iso) return "";
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${Math.max(1, mins)}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso.slice(0, 10);
  }
}

export default function FigmaFiles() {
  const prefs = getPreferenceValues<Preferences>();
  const token = (prefs.accessToken || "").trim();
  const teamIds = (prefs.teamIds || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const [user, setUser] = useState<FigmaUser | null>(null);
  const [files, setFiles] = useState<FigmaFileItem[]>([]);
  const [selectedProject, setSelectedProject] = useState("all");
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [errorText, setErrorText] = useState<string | null>(null);

  const loadFigmaData = useCallback(async () => {
    if (!token) {
      setUser(null);
      setFiles([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorText(null);
    const headers = { "X-Figma-Token": token };

    try {
      const meRes = await fetch("https://api.figma.com/v1/me", { headers });
      if (!meRes.ok) {
        throw new Error(`Figma authentication failed (HTTP ${meRes.status})`);
      }
      const meData = (await meRes.json()) as FigmaUser;
      setUser(meData);

      if (teamIds.length === 0) {
        setFiles([]);
        setIsLoading(false);
        return;
      }

      const collected: FigmaFileItem[] = [];
      for (const teamId of teamIds.slice(0, 5)) {
        const projRes = await fetch(`https://api.figma.com/v1/teams/${encodeURIComponent(teamId)}/projects`, { headers });
        if (!projRes.ok) continue;
        const projJson = (await projRes.json()) as { projects?: FigmaProject[] };
        const projects = (projJson.projects || []).slice(0, 8);

        for (const project of projects) {
          const filesRes = await fetch(
            `https://api.figma.com/v1/projects/${encodeURIComponent(project.id)}/files`,
            { headers },
          );
          if (!filesRes.ok) continue;
          const filesJson = (await filesRes.json()) as {
            files?: Array<{ key: string; name: string; thumbnail_url?: string; last_modified?: string }>;
          };
          for (const f of filesJson.files || []) {
            collected.push({
              key: f.key,
              name: f.name,
              thumbnail_url: f.thumbnail_url,
              last_modified: f.last_modified,
              projectName: project.name,
            });
          }
        }
      }

      collected.sort((a, b) => (b.last_modified || "").localeCompare(a.last_modified || ""));
      setFiles(collected);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not connect to Figma API";
      setErrorText(msg);
      await showToast({ style: Toast.Style.Failure, title: "Figma Error", message: msg });
    } finally {
      setIsLoading(false);
    }
  }, [token, prefs.teamIds]);

  useEffect(() => {
    void loadFigmaData();
  }, [loadFigmaData]);

  const projectNames = Array.from(new Set(files.map((f) => f.projectName))).sort();
  const visibleFiles =
    selectedProject === "all" ? files : files.filter((f) => f.projectName === selectedProject);

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search Figma files or quick actions..."
      searchBarAccessory={
        projectNames.length > 1 ? (
          <List.Dropdown tooltip="Filter by Project" value={selectedProject} onChange={setSelectedProject}>
            <List.Dropdown.Item title="All Projects" value="all" />
            {projectNames.map((name) => (
              <List.Dropdown.Item key={name} title={name} value={name} />
            ))}
          </List.Dropdown>
        ) : undefined
      }
    >
      {errorText && (
        <List.Section title="Connection Notice">
          <List.Item
            id="figma-error"
            icon={{ source: Icon.Warning, tintColor: Color.Orange }}
            title="Could not load Figma files"
            subtitle={errorText}
            actions={
              <ActionPanel>
                <Action title="Retry" icon={Icon.ArrowClockwise} onAction={loadFigmaData} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {visibleFiles.length > 0 && (
        <List.Section
          title={user ? `Files (${user.handle})` : "Team Files"}
          subtitle={`${visibleFiles.length} files`}
        >
          {visibleFiles.map((file) => {
            const fileUrl = `https://www.figma.com/file/${encodeURIComponent(file.key)}`;
            return (
              <List.Item
                key={file.key}
                id={file.key}
                icon={
                  file.thumbnail_url
                    ? { source: file.thumbnail_url, mask: Image.Mask.RoundedRectangle }
                    : { source: Icon.Document, tintColor: Color.Purple }
                }
                title={file.name}
                subtitle={file.projectName}
                keywords={[file.projectName, file.key]}
                accessories={file.last_modified ? [{ text: formatRelativeDate(file.last_modified) }] : []}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open File in Figma" url={fileUrl} />
                    <Action.CopyToClipboard
                      title="Copy File URL"
                      content={fileUrl}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy File Key"
                      content={file.key}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action
                      title="Refresh Files"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={loadFigmaData}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}

      {token && teamIds.length === 0 && !errorText && !isLoading && (
        <List.Section title={user ? `Connected as ${user.handle}` : "Setup"}>
          <List.Item
            id="add-team-ids"
            icon={{ source: Icon.Info, tintColor: Color.Blue }}
            title="Add Team IDs to List Project Files"
            subtitle="Open Preferences and enter comma-separated Figma Team IDs"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser title="Open Figma Files in Browser" url="https://www.figma.com/files/recent" />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      <List.Section title="Quick Jump">
        {QUICK_JUMPS.map((item) => (
          <List.Item
            key={item.id}
            id={item.id}
            icon={{ source: item.icon, tintColor: item.color }}
            title={item.title}
            subtitle={item.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser url={item.url} />
                <Action.CopyToClipboard title="Copy URL" content={item.url} />
                {!token && (
                  <Action
                    title="Configure Figma Personal Access Token"
                    icon={Icon.Key}
                    onAction={openExtensionPreferences}
                  />
                )}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
