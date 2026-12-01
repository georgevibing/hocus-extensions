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

interface Preferences {
  accessToken?: string;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface DriveFilesResponse {
  files?: DriveFile[];
}

interface QuickActionItem {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  icon: Icon;
  color: Color;
  keywords: string[];
}

const CREATE_ACTIONS: QuickActionItem[] = [
  {
    id: "new-doc",
    title: "New Google Doc",
    subtitle: "docs.new",
    url: "https://docs.new",
    icon: Icon.Document,
    color: Color.Blue,
    keywords: ["document", "write", "word", "docs"],
  },
  {
    id: "new-sheet",
    title: "New Google Sheet",
    subtitle: "sheets.new",
    url: "https://sheets.new",
    icon: Icon.BarChart,
    color: Color.Green,
    keywords: ["spreadsheet", "excel", "table", "sheets"],
  },
  {
    id: "new-slide",
    title: "New Google Slide",
    subtitle: "slides.new",
    url: "https://slides.new",
    icon: Icon.Monitor,
    color: Color.Yellow,
    keywords: ["presentation", "deck", "powerpoint", "slides"],
  },
  {
    id: "new-form",
    title: "New Google Form",
    subtitle: "forms.new",
    url: "https://forms.new",
    icon: Icon.List,
    color: Color.Purple,
    keywords: ["survey", "questionnaire", "quiz", "forms"],
  },
  {
    id: "new-keep",
    title: "New Google Keep Note",
    subtitle: "keep.new",
    url: "https://keep.new",
    icon: Icon.LightBulb,
    color: Color.Orange,
    keywords: ["note", "memo", "checklist", "keep"],
  },
  {
    id: "new-meet",
    title: "New Google Meet",
    subtitle: "meet.new",
    url: "https://meet.new",
    icon: Icon.Video,
    color: Color.Green,
    keywords: ["meeting", "video", "call", "meet"],
  },
  {
    id: "new-calendar",
    title: "New Calendar Event",
    subtitle: "cal.new",
    url: "https://cal.new",
    icon: Icon.Calendar,
    color: Color.Blue,
    keywords: ["schedule", "event", "invite", "calendar"],
  },
];

const DRIVE_NAV_LINKS: QuickActionItem[] = [
  {
    id: "drive-home",
    title: "Open My Drive",
    subtitle: "drive.google.com",
    url: "https://drive.google.com/drive/my-drive",
    icon: Icon.HardDrive,
    color: Color.Blue,
    keywords: ["drive", "files", "home"],
  },
  {
    id: "drive-recent",
    title: "Recent Drive Files",
    subtitle: "drive.google.com/drive/recent",
    url: "https://drive.google.com/drive/recent",
    icon: Icon.Clock,
    color: Color.SecondaryText,
    keywords: ["recent", "history"],
  },
  {
    id: "drive-starred",
    title: "Starred Drive Files",
    subtitle: "drive.google.com/drive/starred",
    url: "https://drive.google.com/drive/starred",
    icon: Icon.Star,
    color: Color.Yellow,
    keywords: ["starred", "favorites"],
  },
];

function friendlyMimeLabel(mimeType: string): { label: string; color: Color; icon: Icon } {
  if (mimeType.includes("document")) return { label: "Doc", color: Color.Blue, icon: Icon.Document };
  if (mimeType.includes("spreadsheet")) return { label: "Sheet", color: Color.Green, icon: Icon.BarChart };
  if (mimeType.includes("presentation")) return { label: "Slide", color: Color.Yellow, icon: Icon.Monitor };
  if (mimeType.includes("folder")) return { label: "Folder", color: Color.Orange, icon: Icon.Folder };
  if (mimeType.includes("pdf")) return { label: "PDF", color: Color.Red, icon: Icon.TextDocument };
  return { label: "File", color: Color.SecondaryText, icon: Icon.Document };
}

export default function GoogleDriveQuickActionsCommand() {
  const { accessToken } = getPreferenceValues<Preferences>();
  const token = accessToken?.trim() ?? "";
  const [searchText, setSearchText] = useState("");
  const query = searchText.trim();

  const { data: driveFiles = [], isLoading, error, revalidate } = usePromise(
    async (q: string, authToken: string): Promise<DriveFile[]> => {
      if (!authToken) return [];
      const escaped = q.replace(/'/g, "\\'");
      const driveQuery = escaped
        ? `name contains '${escaped}' and trashed = false`
        : "trashed = false";
      const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(driveQuery)}&orderBy=modifiedTime%20desc&pageSize=20&fields=files(id,name,mimeType,modifiedTime,webViewLink)`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        throw new Error(`Google Drive API (${res.status}): ${res.statusText}`);
      }
      const json = (await res.json()) as DriveFilesResponse;
      return Array.isArray(json.files) ? json.files : [];
    },
    [query, token],
    { execute: Boolean(token), failureToastOptions: false },
  );

  const driveSearchUrl = query
    ? `https://drive.google.com/drive/search?q=${encodeURIComponent(query)}`
    : "https://drive.google.com/drive/search";

  return (
    <List
      isLoading={isLoading}
      throttle={true}
      searchBarPlaceholder="Create a Workspace doc or search Google Drive..."
      onSearchTextChange={setSearchText}
    >
      {query.length > 0 && (
        <List.Section title="Web Search">
          <List.Item
            id="drive-web-search"
            icon={{ source: Icon.MagnifyingGlass, tintColor: Color.Blue }}
            title={`Search Google Drive for "${query}"`}
            subtitle={driveSearchUrl}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Search in Google Drive" url={driveSearchUrl} />
                <Action.CopyToClipboard title="Copy Search URL" content={driveSearchUrl} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {token && error && (
        <List.Section title="Drive API Notice">
          <List.Item
            id="drive-api-err"
            icon={{ source: Icon.Warning, tintColor: Color.Red }}
            title="Live Drive API search unavailable"
            subtitle={error.message}
            actions={
              <ActionPanel>
                <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {token && driveFiles.length > 0 && (
        <List.Section title="Google Drive Files" subtitle={`${driveFiles.length} files`}>
          {driveFiles.map((file) => {
            const meta = friendlyMimeLabel(file.mimeType);
            const url = file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`;
            return (
              <List.Item
                key={file.id}
                id={file.id}
                icon={{ source: meta.icon, tintColor: meta.color }}
                title={file.name}
                accessories={[
                  { tag: { value: meta.label, color: meta.color } },
                  ...(file.modifiedTime
                    ? [{ text: new Date(file.modifiedTime).toLocaleDateString() }]
                    : []),
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open in Google Drive" url={url} />
                    <Action.CopyToClipboard title="Copy File URL" content={url} />
                    <Action.CopyToClipboard
                      title="Copy Markdown Link"
                      content={`[${file.name}](${url})`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action
                      title="Refresh Files"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}

      <List.Section title="Quick Create">
        {CREATE_ACTIONS.map((item) => (
          <List.Item
            key={item.id}
            id={item.id}
            icon={{ source: item.icon, tintColor: item.color }}
            title={item.title}
            subtitle={item.subtitle}
            keywords={item.keywords}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title={item.title} url={item.url} />
                <Action.CopyToClipboard title="Copy URL" content={item.url} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>

      <List.Section title="Google Drive">
        <List.Item
          id="drive-search-default"
          icon={{ source: Icon.MagnifyingGlass, tintColor: Color.Blue }}
          title="Drive Search"
          subtitle="Search your Google Drive in browser"
          keywords={["search", "find", "drive"]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="Open Drive Search" url={driveSearchUrl} />
              <Action.CopyToClipboard title="Copy URL" content={driveSearchUrl} />
            </ActionPanel>
          }
        />
        {DRIVE_NAV_LINKS.map((item) => (
          <List.Item
            key={item.id}
            id={item.id}
            icon={{ source: item.icon, tintColor: item.color }}
            title={item.title}
            subtitle={item.subtitle}
            keywords={item.keywords}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title={item.title} url={item.url} />
                <Action.CopyToClipboard title="Copy URL" content={item.url} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
