import { useEffect, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface WikiSearchHit {
  pageid: number;
  title: string;
  snippet?: string;
  wordcount?: number;
}

interface WikiSearchResponse {
  query?: {
    search?: WikiSearchHit[];
  };
}

interface WikiSummary {
  title: string;
  description?: string;
  extract?: string;
  content_urls?: {
    desktop?: {
      page?: string;
    };
  };
  timestamp?: string;
}

const STARTER_TOPICS: WikiSearchHit[] = [
  { pageid: 1, title: "Rust (programming language)", snippet: "Systems programming language focused on safety and concurrency" },
  { pageid: 2, title: "TypeScript", snippet: "Strongly typed programming language that builds on JavaScript" },
  { pageid: 3, title: "SQLite", snippet: "C-language library implementing a self-contained SQL database engine" },
  { pageid: 4, title: "Alan Turing", snippet: "English mathematician, computer scientist, and logician" },
  { pageid: 5, title: "Unix philosophy", snippet: "Set of cultural norms and philosophical approaches to minimalist software" },
  { pageid: 6, title: "WebAssembly", snippet: "Portable binary-code format for executable programs" },
];

function stripHtmlTags(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .trim();
}

function articleUrlForTitle(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}

export default function SearchWikipediaCommand() {
  const [searchText, setSearchText] = useState("");
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null);
  const [summaryMap, setSummaryMap] = useState<Record<string, WikiSummary>>({});

  const query = searchText.trim();

  const { data: results, isLoading, error, revalidate } = usePromise(
    async (q: string): Promise<WikiSearchHit[]> => {
      if (!q) return STARTER_TOPICS;
      const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=20&format=json&origin=*`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        throw new Error(`Wikipedia API error (${res.status})`);
      }
      const json = (await res.json()) as WikiSearchResponse;
      return json.query?.search ?? [];
    },
    [query],
    { failureToastOptions: false },
  );

  const items = results ?? STARTER_TOPICS;
  const activeTitle = selectedTitle ?? items[0]?.title ?? null;

  useEffect(() => {
    if (!activeTitle || summaryMap[activeTitle]) return;
    let cancelled = false;
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(activeTitle)}`;
    fetch(summaryUrl, { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: WikiSummary | null) => {
        if (!cancelled && json) {
          setSummaryMap((prev) => ({ ...prev, [activeTitle]: json }));
        }
      })
      .catch(() => {
        // Fallback to search snippet if offline
      });
    return () => {
      cancelled = true;
    };
  }, [activeTitle, summaryMap]);

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={items.length > 0}
      throttle={true}
      filtering={false}
      searchBarPlaceholder="Search Wikipedia articles..."
      onSearchTextChange={setSearchText}
      onSelectionChange={(id) => {
        const hit = items.find((item) => String(item.pageid) === id);
        if (hit) setSelectedTitle(hit.title);
      }}
    >
      {error && items.length === 0 ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Unable to reach Wikipedia"
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title="Open Wikipedia" url="https://en.wikipedia.org" />
            </ActionPanel>
          }
        />
      ) : items.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.Book}
          title={`No Wikipedia results for "${query}"`}
          description="Try checking spelling or broadening your search terms."
          actions={
            <ActionPanel>
              <Action.OpenInBrowser
                title="Search on Wikipedia.org"
                url={`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`}
              />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section
          title={query ? "Search Results" : "Suggested Articles"}
          subtitle={`${items.length} articles`}
        >
          {items.map((item) => {
            const summary = summaryMap[item.title];
            const url = summary?.content_urls?.desktop?.page ?? articleUrlForTitle(item.title);
            const extract = summary?.extract || stripHtmlTags(item.snippet);
            const markdown = [
              `# ${summary?.title ?? item.title}`,
              summary?.description ? `_${summary.description}_` : "",
              "",
              extract || "_Select to load article summary..._",
            ]
              .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
              .join("\n");

            return (
              <List.Item
                key={item.pageid}
                id={String(item.pageid)}
                icon={Icon.Book}
                title={item.title}
                detail={
                  <List.Item.Detail
                    isLoading={!summary && activeTitle === item.title}
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Title" text={item.title} />
                        {summary?.description && (
                          <List.Item.Detail.Metadata.Label title="Topic" text={summary.description} />
                        )}
                        {item.wordcount !== undefined && (
                          <List.Item.Detail.Metadata.Label
                            title="Word Count"
                            text={item.wordcount.toLocaleString()}
                          />
                        )}
                        <List.Item.Detail.Metadata.TagList title="Source">
                          <List.Item.Detail.Metadata.TagList.Item text="Wikipedia" color={Color.Blue} />
                        </List.Item.Detail.Metadata.TagList>
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link title="Article" text="Read on Wikipedia" target={url} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open in Browser" url={url} />
                    <Action.CopyToClipboard
                      title="Copy Summary"
                      content={extract || item.title}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Article URL"
                      content={url}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Markdown Link"
                      content={`[${item.title}](${url})`}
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
