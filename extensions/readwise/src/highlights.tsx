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

interface ReadwiseTag {
  id: number;
  name: string;
}

interface ReadwiseHighlight {
  id: number;
  text: string;
  note?: string | null;
  location?: number | null;
  url?: string | null;
  color?: string | null;
  highlighted_at?: string | null;
  updated?: string | null;
  book_id?: number;
  tags?: ReadwiseTag[];
}

interface ReadwiseResponse {
  count: number;
  results: ReadwiseHighlight[];
}

function formatCitation(item: ReadwiseHighlight): string {
  const quoteLines = item.text
    .trim()
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join("\n");
  const source = item.url ? `\n\n,  [Readwise Highlight](${item.url})` : "";
  const note = item.note?.trim() ? `\n\n**Note:** ${item.note.trim()}` : "";
  return `${quoteLines}${note}${source}`;
}

export default function ReadwiseHighlightsCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";

  const { data, isLoading, error, revalidate } = usePromise(
    async (authToken: string): Promise<ReadwiseHighlight[]> => {
      if (!authToken) return [];
      const res = await fetch("https://readwise.io/api/v2/highlights/?page_size=50", {
        headers: {
          Authorization: `Token ${authToken}`,
          Accept: "application/json",
        },
      });
      if (!res.ok) {
        throw new Error(`Readwise API error (${res.status}): ${res.statusText}`);
      }
      const json = (await res.json()) as ReadwiseResponse;
      return Array.isArray(json.results) ? json.results : [];
    },
    [token],
    { execute: Boolean(token), failureToastOptions: false },
  );

  const highlights = data ?? [];

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={Boolean(token && highlights.length > 0)}
      searchBarPlaceholder={token ? "Filter Readwise highlights, notes, and tags..." : "Configure Readwise token..."}
    >
      {!token ? (
        <List.Section title="Connect Readwise">
          <List.Item
            id="readwise-setup"
            icon={{ source: Icon.Key, tintColor: Color.Yellow }}
            title="Add Readwise Access Token"
            subtitle="Open Extension Preferences to browse and search your highlights"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser
                  title="Get Readwise Access Token"
                  url="https://readwise.io/access_token"
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="readwise-dashboard"
            icon={Icon.QuoteBlock}
            title="Open Readwise Dashboard"
            subtitle="https://readwise.io/dashboard"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open Readwise" url="https://readwise.io/dashboard" />
              </ActionPanel>
            }
          />
          <List.Item
            id="readwise-reader"
            icon={Icon.Book}
            title="Open Readwise Reader"
            subtitle="https://read.readwise.io"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open Reader" url="https://read.readwise.io" />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : error && highlights.length === 0 ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Could not load Readwise highlights"
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
            </ActionPanel>
          }
        />
      ) : highlights.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.QuoteBlock}
          title="No highlights found"
          description="Your Readwise library doesn't have highlights yet."
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title="Open Readwise" url="https://readwise.io/dashboard" />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Recent Highlights" subtitle={`${highlights.length} highlights`}>
          {highlights.map((item) => {
            const snippet = item.text.replace(/\s+/g, " ").trim();
            const title = snippet.length > 72 ? `${snippet.slice(0, 72)}…` : snippet;
            const tags = (item.tags ?? []).map((t) => t.name);
            const citation = formatCitation(item);
            const openUrl = item.url || `https://readwise.io/open/${item.id}`;
            const dateStr = item.highlighted_at || item.updated;

            const markdown = [
              `> ${item.text.trim().replace(/\n/g, "\n> ")}`,
              item.note?.trim() ? `\n### Note\n${item.note.trim()}` : "",
            ]
              .filter(Boolean)
              .join("\n");

            return (
              <List.Item
                key={item.id}
                id={String(item.id)}
                icon={{ source: Icon.QuoteBlock, tintColor: Color.Yellow }}
                title={title}
                keywords={[item.note ?? "", ...tags].filter(Boolean)}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        {dateStr && (
                          <List.Item.Detail.Metadata.Label
                            title="Highlighted"
                            text={new Date(dateStr).toLocaleDateString()}
                          />
                        )}
                        {item.location !== null && item.location !== undefined && (
                          <List.Item.Detail.Metadata.Label title="Location" text={String(item.location)} />
                        )}
                        {tags.length > 0 && (
                          <List.Item.Detail.Metadata.TagList title="Tags">
                            {tags.map((t) => (
                              <List.Item.Detail.Metadata.TagList.Item
                                key={t}
                                text={`#${t}`}
                                color={Color.Yellow}
                              />
                            ))}
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link title="Readwise" text="Open Highlight" target={openUrl} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.CopyToClipboard title="Copy Quote" content={item.text} />
                    <Action.CopyToClipboard
                      title="Copy Markdown Citation"
                      content={citation}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.OpenInBrowser title="Open in Readwise" url={openUrl} />
                    <Action
                      title="Refresh Highlights"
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
