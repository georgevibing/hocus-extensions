import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { useFetch } from "@hocus/utils";

interface HnHit {
  objectID: string;
  title?: string | null;
  url?: string | null;
  author?: string;
  points?: number | null;
  num_comments?: number | null;
  created_at?: string;
  story_text?: string | null;
}

interface HnResponse {
  hits: HnHit[];
}

type FeedCategory = "front_page" | "ask_hn" | "show_hn" | "launch_hn";

function buildSearchUrl(category: FeedCategory, query: string): string {
  const q = query.trim();
  const base = "https://hn.algolia.com/api/v1/search";
  if (category === "launch_hn") {
    const combined = q ? `Launch HN ${q}` : "Launch HN";
    return `${base}?tags=story&hitsPerPage=35&query=${encodeURIComponent(combined)}`;
  }
  const params = `tags=${encodeURIComponent(category)}&hitsPerPage=35`;
  return q ? `${base}?${params}&query=${encodeURIComponent(q)}` : `${base}?${params}`;
}

function extractDomain(url?: string | null): string {
  if (!url) return "news.ycombinator.com";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "news.ycombinator.com";
  }
}

function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export default function HackerNewsStoriesCommand() {
  const [category, setCategory] = useState<FeedCategory>("front_page");
  const [searchText, setSearchText] = useState("");

  const endpoint = buildSearchUrl(category, searchText);
  const { data, isLoading, error, revalidate } = useFetch<HnResponse>(endpoint, {
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const hits = (data?.hits ?? []).filter((h) => Boolean(h.title));

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={hits.length > 0}
      throttle={true}
      filtering={false}
      searchBarPlaceholder="Search Hacker News stories..."
      onSearchTextChange={setSearchText}
      searchBarAccessory={
        <List.Dropdown
          tooltip="Select HN Feed"
          value={category}
          onChange={(val) => setCategory(val as FeedCategory)}
        >
          <List.Dropdown.Item title="Front Page" value="front_page" />
          <List.Dropdown.Item title="Ask HN" value="ask_hn" />
          <List.Dropdown.Item title="Show HN" value="show_hn" />
          <List.Dropdown.Item title="Launch HN" value="launch_hn" />
        </List.Dropdown>
      }
    >
      {error && hits.length === 0 ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Unable to reach Hacker News"
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title="Open Hacker News" url="https://news.ycombinator.com" />
            </ActionPanel>
          }
        />
      ) : hits.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title="No stories found"
          description="Try a different search query or switch feed categories."
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Stories" subtitle={`${hits.length} results`}>
          {hits.map((hit) => {
            const title = hit.title ?? "Untitled Story";
            const hnUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
            const articleUrl = hit.url || hnUrl;
            const domain = extractDomain(hit.url);
            const points = hit.points ?? 0;
            const comments = hit.num_comments ?? 0;
            const cleanBody = stripHtml(hit.story_text);
            const posted = hit.created_at ? new Date(hit.created_at).toLocaleString() : "";

            const markdown = [
              `# ${title}`,
              "",
              cleanBody || `Link: [${domain}](${articleUrl})`,
            ].join("\n");

            return (
              <List.Item
                key={hit.objectID}
                id={hit.objectID}
                icon={{ source: Icon.Globe, tintColor: Color.Orange }}
                title={title}
                accessories={[{ text: `▲ ${points}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Points" text={String(points)} />
                        <List.Item.Detail.Metadata.Label title="Comments" text={String(comments)} />
                        <List.Item.Detail.Metadata.Label title="Author" text={hit.author ?? "unknown"} />
                        <List.Item.Detail.Metadata.Label title="Domain" text={domain} />
                        {posted && <List.Item.Detail.Metadata.Label title="Posted" text={posted} />}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link title="Discussion" text="HN Thread" target={hnUrl} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open Article" url={articleUrl} />
                    <Action.OpenInBrowser
                      title="Open HN Discussion"
                      url={hnUrl}
                      shortcut={{ modifiers: ["cmd"], key: "d" }}
                    />
                    <Action.CopyToClipboard title="Copy Article Link" content={articleUrl} />
                    <Action.CopyToClipboard
                      title="Copy HN Discussion Link"
                      content={hnUrl}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard title="Copy Markdown Link" content={`[${title}](${articleUrl})`} />
                    <Action
                      title="Refresh Stories"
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
