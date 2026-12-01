import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Action, ActionPanel, Color, Icon, List, Toast, showToast } from "@hocus/api";

interface UrbanEntry {
  defid: number;
  word: string;
  definition: string;
  example: string;
  author: string;
  permalink: string;
  thumbs_up: number;
  thumbs_down: number;
  written_on: string;
}

function cleanUdText(raw: string): string {
  return (raw || "")
    .replace(/\[([^\]]+)\]/g, "$1")
    .replace(/\r\n/g, "\n")
    .trim();
}

function formatWrittenDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export default function DefineSlang() {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"upvotes" | "ratio" | "newest">("upvotes");
  const [entries, setEntries] = useState<UrbanEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRandom, setIsRandom] = useState(false);
  const requestIdRef = useRef(0);

  const loadRandom = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setIsLoading(true);
    setIsRandom(true);
    try {
      const res = await fetch("https://api.urbandictionary.com/v0/random");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { list?: UrbanEntry[] };
      if (requestIdRef.current !== reqId) return;
      setEntries(json.list || []);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setEntries([]);
      await showToast({
        style: Toast.Style.Failure,
        title: "Urban Dictionary Unavailable",
        message: err instanceof Error ? err.message : "Could not load random terms.",
      });
    } finally {
      if (requestIdRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      void loadRandom();
      return () => {
        requestIdRef.current++;
      };
    }

    const reqId = ++requestIdRef.current;
    setIsRandom(false);
    setEntries([]);
    setIsLoading(true);
    const timer = setTimeout(async () => {
      if (requestIdRef.current !== reqId) return;
      try {
        const res = await fetch(
          `https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(trimmed)}`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { list?: UrbanEntry[] };
        if (requestIdRef.current === reqId) {
          setEntries(json.list || []);
        }
      } catch (err) {
        if (requestIdRef.current === reqId) {
          setEntries([]);
          await showToast({
            style: Toast.Style.Failure,
            title: "Lookup Failed",
            message: err instanceof Error ? err.message : "Check your internet connection.",
          });
        }
      } finally {
        if (requestIdRef.current === reqId) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      requestIdRef.current++;
      clearTimeout(timer);
    };
  }, [query, loadRandom]);

  const sortedEntries = useMemo(() => {
    const copy = [...entries];
    if (sortBy === "upvotes") {
      copy.sort((a, b) => b.thumbs_up - a.thumbs_up);
    } else if (sortBy === "ratio") {
      const ratio = (e: UrbanEntry) => e.thumbs_up / Math.max(1, e.thumbs_up + e.thumbs_down);
      copy.sort((a, b) => ratio(b) - ratio(a));
    } else {
      copy.sort((a, b) => (b.written_on || "").localeCompare(a.written_on || ""));
    }
    return copy;
  }, [entries, sortBy]);

  return (
    <List
      isShowingDetail
      isLoading={isLoading}
      filtering={false}
      throttle
      onSearchTextChange={setQuery}
      searchBarPlaceholder="Type any slang term (e.g., yeet, lowkey, rubber ducking)..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Sort Definitions"
          value={sortBy}
          onChange={(val) => setSortBy(val as "upvotes" | "ratio" | "newest")}
        >
          <List.Dropdown.Item title="Most Upvoted" value="upvotes" />
          <List.Dropdown.Item title="Highest Approval" value="ratio" />
          <List.Dropdown.Item title="Newest First" value="newest" />
        </List.Dropdown>
      }
    >
      {sortedEntries.length > 0 ? (
        <List.Section
          title={isRandom ? "Random Slang" : `Definitions for "${query.trim()}"`}
          subtitle={`${sortedEntries.length} entries`}
        >
          {sortedEntries.map((entry, idx) => {
            const def = cleanUdText(entry.definition);
            const example = cleanUdText(entry.example);
            const totalVotes = Math.max(1, entry.thumbs_up + entry.thumbs_down);
            const approvalPct = Math.round((entry.thumbs_up / totalVotes) * 100);
            const preview = def.replace(/\s+/g, " ").slice(0, 70);

            const markdown = [
              `# ${entry.word}`,
              "",
              def,
              ...(example
                ? [
                    "",
                    "### Example",
                    example
                      .split("\n")
                      .map((line) => `> *${line}*`)
                      .join("\n"),
                  ]
                : []),
            ].join("\n");

            const formattedCopy = `${entry.word}: ${def}${example ? `\n\nExample: ${example}` : ""}`;

            return (
              <List.Item
                key={`${entry.defid}-${idx}`}
                id={`${entry.defid}-${idx}`}
                icon={{ source: Icon.Book, tintColor: Color.Yellow }}
                title={entry.word}
                subtitle={preview}
                accessories={[{ text: `👍 ${entry.thumbs_up}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Thumbs Up" text={`👍 ${entry.thumbs_up.toLocaleString()}`} />
                        <List.Item.Detail.Metadata.Label title="Thumbs Down" text={`👎 ${entry.thumbs_down.toLocaleString()}`} />
                        <List.Item.Detail.Metadata.TagList title="Approval">
                          <List.Item.Detail.Metadata.TagList.Item
                            text={`${approvalPct}%`}
                            color={approvalPct >= 70 ? Color.Green : approvalPct >= 45 ? Color.Yellow : Color.Red}
                          />
                        </List.Item.Detail.Metadata.TagList>
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Label title="Author" text={entry.author || "Anonymous"} />
                        <List.Item.Detail.Metadata.Label title="Written" text={formatWrittenDate(entry.written_on)} />
                        {entry.permalink && (
                          <List.Item.Detail.Metadata.Link
                            title="Urban Dictionary"
                            text="Open Permalink"
                            target={entry.permalink}
                          />
                        )}
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.CopyToClipboard
                      title="Copy Definition"
                      content={def}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Term & Definition"
                      content={formattedCopy}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    {example && <Action.CopyToClipboard title="Copy Example" content={example} />}
                    {entry.permalink && <Action.OpenInBrowser title="Open on Urban Dictionary" url={entry.permalink} />}
                    <Action
                      title="Load Random Slang"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={loadRandom}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.Book}
          title={isLoading ? "Looking up slang..." : "No Definitions Found"}
          description={
            query.trim()
              ? `No Urban Dictionary entries matched "${query.trim()}".`
              : "Type a slang word above or load random definitions."
          }
          actions={
            <ActionPanel>
              <Action title="Load Random Slang" icon={Icon.ArrowClockwise} onAction={loadRandom} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
