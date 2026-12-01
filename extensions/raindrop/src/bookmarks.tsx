import { useMemo, useState } from "react";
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
}

interface RaindropCollection {
  _id: number;
  title: string;
}

interface RaindropItem {
  _id: number;
  title: string;
  link: string;
  excerpt?: string;
  note?: string;
  domain?: string;
  tags?: string[];
  created?: string;
  collection?: {
    $id: number;
  };
}

interface RaindropsResponse {
  items: RaindropItem[];
}

interface CollectionsResponse {
  items: RaindropCollection[];
}

export default function RaindropBookmarksCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const [searchText, setSearchText] = useState("");
  const [collectionId, setCollectionId] = useState("0");

  const { data: collections = [] } = usePromise(
    async (authToken: string): Promise<RaindropCollection[]> => {
      if (!authToken) return [];
      const res = await fetch("https://api.raindrop.io/rest/v1/collections", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return [];
      const json = (await res.json()) as CollectionsResponse;
      return Array.isArray(json.items) ? json.items : [];
    },
    [token],
    { execute: Boolean(token), failureToastOptions: false },
  );

  const collectionMap = useMemo(() => {
    const map = new Map<number, string>();
    map.set(-1, "Unsorted");
    for (const c of collections) map.set(c._id, c.title);
    return map;
  }, [collections]);

  const { data, isLoading, error, revalidate } = usePromise(
    async (q: string, colId: string, authToken: string): Promise<RaindropItem[]> => {
      if (!authToken) return [];
      const params = q.trim()
        ? `perpage=35&search=${encodeURIComponent(q.trim())}`
        : "perpage=35";
      const url = `https://api.raindrop.io/rest/v1/raindrops/${encodeURIComponent(colId)}?${params}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        throw new Error(`Raindrop API error (${res.status}): ${res.statusText}`);
      }
      const json = (await res.json()) as RaindropsResponse;
      return Array.isArray(json.items) ? json.items : [];
    },
    [searchText, collectionId, token],
    { execute: Boolean(token), failureToastOptions: false },
  );

  const items = data ?? [];

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={Boolean(token && items.length > 0)}
      throttle={true}
      filtering={!token}
      searchBarPlaceholder={token ? "Search Raindrop.io bookmarks..." : "Configure Raindrop.io token..."}
      onSearchTextChange={setSearchText}
      searchBarAccessory={
        token ? (
          <List.Dropdown tooltip="Collection" value={collectionId} onChange={setCollectionId}>
            <List.Dropdown.Item title="All Bookmarks" value="0" />
            <List.Dropdown.Item title="Unsorted" value="-1" />
            {collections.map((c) => (
              <List.Dropdown.Item key={c._id} title={c.title} value={String(c._id)} />
            ))}
          </List.Dropdown>
        ) : undefined
      }
    >
      {!token ? (
        <List.Section title="Connect Raindrop.io">
          <List.Item
            id="raindrop-setup"
            icon={{ source: Icon.Key, tintColor: Color.Blue }}
            title="Configure Raindrop.io Test Token"
            subtitle="Open Extension Preferences to search all your bookmarks"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser
                  title="Create Integration in Raindrop.io"
                  url="https://app.raindrop.io/settings/integrations"
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="raindrop-web"
            icon={Icon.Bookmark}
            title="Open Raindrop.io Web App"
            subtitle="https://app.raindrop.io"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open Raindrop.io" url="https://app.raindrop.io" />
                <Action.CopyToClipboard title="Copy URL" content="https://app.raindrop.io" />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : error && items.length === 0 ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Could not load Raindrop bookmarks"
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
            </ActionPanel>
          }
        />
      ) : items.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.Bookmark}
          title="No matching bookmarks"
          description="Try another search term or switch collections."
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title="Open Raindrop.io" url="https://app.raindrop.io" />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Bookmarks" subtitle={`${items.length} results`}>
          {items.map((item) => {
            const colName =
              item.collection?.$id !== undefined
                ? collectionMap.get(item.collection.$id) ?? "Collection"
                : "Bookmarks";
            const tags = item.tags ?? [];
            const markdown = [
              `# ${item.title}`,
              "",
              item.excerpt || "",
              item.note ? `\n---\n**Note:** ${item.note}` : "",
            ]
              .filter(Boolean)
              .join("\n");

            return (
              <List.Item
                key={item._id}
                id={String(item._id)}
                icon={{ source: Icon.Bookmark, tintColor: Color.Blue }}
                title={item.title}
                subtitle={item.domain}
                keywords={tags}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Collection" text={colName} />
                        {item.domain && <List.Item.Detail.Metadata.Label title="Domain" text={item.domain} />}
                        {item.created && (
                          <List.Item.Detail.Metadata.Label
                            title="Saved"
                            text={new Date(item.created).toLocaleDateString()}
                          />
                        )}
                        {tags.length > 0 && (
                          <List.Item.Detail.Metadata.TagList title="Tags">
                            {tags.slice(0, 6).map((t) => (
                              <List.Item.Detail.Metadata.TagList.Item
                                key={t}
                                text={`#${t}`}
                                color={Color.Blue}
                              />
                            ))}
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link title="Link" text={item.domain || "Open"} target={item.link} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open Bookmark" url={item.link} />
                    <Action.CopyToClipboard title="Copy URL" content={item.link} />
                    <Action.CopyToClipboard
                      title="Copy Markdown Link"
                      content={`[${item.title}](${item.link})`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    {item.excerpt && <Action.CopyToClipboard title="Copy Excerpt" content={item.excerpt} />}
                    <Action
                      title="Refresh Bookmarks"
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
    </List>
  );
}
