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
  apiToken?: string;
  defaultParentPageId?: string;
}

interface NotionRichText {
  plain_text?: string;
}

interface NotionProperty {
  type?: string;
  title?: NotionRichText[];
}

interface NotionSearchObject {
  id: string;
  object: "page" | "database";
  url?: string;
  last_edited_time?: string;
  icon?: {
    type?: string;
    emoji?: string;
  } | null;
  title?: NotionRichText[];
  properties?: Record<string, NotionProperty>;
}

interface NotionSearchResponse {
  results: NotionSearchObject[];
}

const QUICK_LINKS = [
  {
    id: "notion-home",
    title: "Open Notion Workspace",
    subtitle: "https://www.notion.so",
    url: "https://www.notion.so",
    icon: Icon.House,
  },
  {
    id: "notion-new",
    title: "New Notion Page (Web)",
    subtitle: "https://notion.new",
    url: "https://notion.new",
    icon: Icon.NewDocument,
  },
  {
    id: "notion-integrations",
    title: "Manage Notion Integrations",
    subtitle: "Create or copy an internal integration token",
    url: "https://www.notion.so/profile/integrations",
    icon: Icon.Key,
  },
  {
    id: "notion-templates",
    title: "Notion Marketplace & Templates",
    subtitle: "Browse workspace templates",
    url: "https://www.notion.so/templates",
    icon: Icon.Layers,
  },
];

function extractTitle(item: NotionSearchObject): string {
  if (item.object === "database" && Array.isArray(item.title)) {
    const dbTitle = item.title.map((t) => t.plain_text ?? "").join("").trim();
    if (dbTitle) return dbTitle;
  }
  if (item.properties) {
    for (const prop of Object.values(item.properties)) {
      if (prop?.type === "title" && Array.isArray(prop.title)) {
        const text = prop.title.map((t) => t.plain_text ?? "").join("").trim();
        if (text) return text;
      }
    }
  }
  return "Untitled";
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString();
  } catch {
    return iso.slice(0, 10);
  }
}

export default function SearchNotionCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const [searchText, setSearchText] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const { data, isLoading, error, revalidate } = usePromise(
    async (query: string, filter: string, authToken: string): Promise<NotionSearchObject[]> => {
      if (!authToken) return [];
      const body: Record<string, unknown> = {
        page_size: 30,
        sort: { direction: "descending", timestamp: "last_edited_time" },
      };
      if (query.trim()) {
        body.query = query.trim();
      }
      if (filter === "page" || filter === "database") {
        body.filter = { value: filter, property: "object" };
      }

      const res = await fetch("https://api.notion.com/v1/search", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Notion-Version": "2022-06-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Notion API error (${res.status}): ${errText.slice(0, 140) || res.statusText}`);
      }

      const json = (await res.json()) as NotionSearchResponse;
      return Array.isArray(json.results) ? json.results : [];
    },
    [searchText, filterType, token],
    {
      execute: Boolean(token),
      failureToastOptions: false,
    },
  );

  const results = data ?? [];

  return (
    <List
      isLoading={isLoading}
      throttle={true}
      filtering={!token}
      searchBarPlaceholder={token ? "Search Notion pages & databases..." : "Filter Notion quick links..."}
      onSearchTextChange={setSearchText}
      searchBarAccessory={
        token ? (
          <List.Dropdown tooltip="Filter by Object Type" value={filterType} onChange={setFilterType}>
            <List.Dropdown.Item title="All" value="all" />
            <List.Dropdown.Item title="Pages" value="page" />
            <List.Dropdown.Item title="Databases" value="database" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {!token && (
        <List.Section title="Connect Notion API" subtitle="Optional: enables live workspace search">
          <List.Item
            id="configure-token"
            icon={{ source: Icon.Key, tintColor: Color.Orange }}
            title="Configure Notion Integration Token"
            subtitle="Add your token in preferences to search pages & databases"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser
                  title="Create Integration in Notion"
                  url="https://www.notion.so/profile/integrations"
                />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {token && error && (
        <List.Section title="Connection Notice">
          <List.Item
            id="notion-error"
            icon={{ source: Icon.Warning, tintColor: Color.Red }}
            title="Unable to reach Notion API"
            subtitle={error.message}
            actions={
              <ActionPanel>
                <Action title="Retry Search" icon={Icon.ArrowClockwise} onAction={revalidate} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {token && results.length > 0 && (
        <List.Section title="Workspace Results" subtitle={`${results.length} items`}>
          {results.map((item) => {
            const title = extractTitle(item);
            const url = item.url ?? `https://www.notion.so/${item.id.replace(/-/g, "")}`;
            const emoji = item.icon?.type === "emoji" ? item.icon.emoji : undefined;
            const displayTitle = emoji ? `${emoji} ${title}` : title;
            const isDb = item.object === "database";

            return (
              <List.Item
                key={item.id}
                id={item.id}
                icon={isDb ? Icon.AppWindowGrid2x2 : Icon.Document}
                title={displayTitle}
                accessories={[
                  { tag: { value: isDb ? "Database" : "Page", color: isDb ? Color.Purple : Color.Blue } },
                  ...(item.last_edited_time ? [{ text: formatDate(item.last_edited_time) }] : []),
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open in Notion" url={url} />
                    <Action.CopyToClipboard title="Copy Page URL" content={url} />
                    <Action.CopyToClipboard
                      title="Copy Markdown Link"
                      content={`[${title}](${url})`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard title="Copy Page ID" content={item.id} />
                    <Action
                      title="Refresh Results"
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

      <List.Section title="Quick Jump">
        {QUICK_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={link.icon}
            title={link.title}
            subtitle={link.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title={link.title} url={link.url} />
                <Action.CopyToClipboard title="Copy URL" content={link.url} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
