import { useEffect, useState } from "react";
import {
  Action,
  ActionPanel,
  Grid,
  Icon,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
} from "@hocus/api";

interface Preferences {
  apiKey?: string;
  rating?: string;
}

interface GiphyGif {
  id: string;
  title?: string;
  url: string;
  images: {
    fixed_width?: { url?: string };
    fixed_width_small?: { url?: string };
    original?: { url?: string };
  };
}

interface ReactionShortcut {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  url: string;
  bgA: string;
  bgB: string;
}

const REACTION_LINKS: ReactionShortcut[] = [
  { id: "trending", title: "Trending GIFs", subtitle: "Most popular right now", emoji: "🔥", url: "https://giphy.com/trending-gifs", bgA: "#FF512F", bgB: "#DD2476" },
  { id: "reactions", title: "Reactions", subtitle: "All reaction GIFs", emoji: "😮", url: "https://giphy.com/reactions", bgA: "#4776E6", bgB: "#8E54E9" },
  { id: "applause", title: "Applause", subtitle: "Clapping & bravo", emoji: "👏", url: "https://giphy.com/search/applause", bgA: "#11998E", bgB: "#38EF7D" },
  { id: "mind-blown", title: "Mind Blown", subtitle: "Whoa moments", emoji: "🤯", url: "https://giphy.com/search/mind-blown", bgA: "#7F00FF", bgB: "#E100FF" },
  { id: "celebrate", title: "Celebration", subtitle: "Party & confetti", emoji: "🎉", url: "https://giphy.com/search/celebration", bgA: "#F7971E", bgB: "#FFD200" },
  { id: "thumbs-up", title: "Thumbs Up", subtitle: "Approved & nice", emoji: "👍", url: "https://giphy.com/search/thumbs-up", bgA: "#00B4DB", bgB: "#0083B0" },
  { id: "laughing", title: "Laughing", subtitle: "LOL & comedy", emoji: "😂", url: "https://giphy.com/search/laughing", bgA: "#F953C6", bgB: "#B91D73" },
  { id: "facepalm", title: "Facepalm", subtitle: "Oh no moments", emoji: "🤦", url: "https://giphy.com/search/facepalm", bgA: "#434343", bgB: "#000000" },
  { id: "coding", title: "Coding & Tech", subtitle: "Ship it & debugging", emoji: "💻", url: "https://giphy.com/search/coding", bgA: "#0F2027", bgB: "#2C5364" },
  { id: "coffee", title: "Coffee", subtitle: "Morning fuel", emoji: "☕", url: "https://giphy.com/search/coffee", bgA: "#603813", bgB: "#B29F94" },
  { id: "cats", title: "Cats", subtitle: "Classic internet cats", emoji: "🐱", url: "https://giphy.com/search/cats", bgA: "#EC008C", bgB: "#FC6767" },
  { id: "dancing", title: "Dancing", subtitle: "Victory dance", emoji: "🕺", url: "https://giphy.com/search/dancing", bgA: "#1D4350", bgB: "#A43931" },
];

function makeBadgeSvg(bgA: string, bgB: string, label: string): string {
  const safe = label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></linearGradient></defs><rect width="120" height="90" rx="12" fill="url(#g)"/><text x="60" y="56" font-size="36" text-anchor="middle" font-family="sans-serif">${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function GiphySearch() {
  const prefs = getPreferenceValues<Preferences>();
  const apiKey = (prefs.apiKey || "").trim();
  const defaultRating = prefs.rating || "g";

  const [query, setQuery] = useState("");
  const [rating, setRating] = useState(defaultRating);
  const [gifs, setGifs] = useState<GiphyGif[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!apiKey) {
      setGifs([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const trimmed = query.trim();
        const params = new URLSearchParams({
          api_key: apiKey,
          limit: "24",
          rating,
        });
        const endpoint = trimmed
          ? `https://api.giphy.com/v1/gifs/search?${params.toString()}&q=${encodeURIComponent(trimmed)}`
          : `https://api.giphy.com/v1/gifs/trending?${params.toString()}`;

        const res = await fetch(endpoint);
        if (!res.ok) {
          throw new Error(`GIPHY API returned HTTP ${res.status}`);
        }
        const json = (await res.json()) as { data?: GiphyGif[] };
        if (!cancelled) {
          setGifs(json.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setGifs([]);
          await showToast({
            style: Toast.Style.Failure,
            title: "GIPHY Search Failed",
            message: err instanceof Error ? err.message : "Check your GIPHY API key.",
          });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [apiKey, query, rating]);

  const trimmed = query.trim();
  const webSearchUrl = trimmed
    ? `https://giphy.com/search/${encodeURIComponent(trimmed.replace(/\s+/g, "-"))}`
    : "https://giphy.com/trending-gifs";

  return (
    <Grid
      columns={4}
      aspectRatio="4/3"
      fit={Grid.Fit.Fill}
      isLoading={isLoading}
      filtering={!apiKey}
      throttle
      onSearchTextChange={setQuery}
      searchBarPlaceholder={apiKey ? "Search GIPHY GIFs..." : "Filter reactions or search GIPHY on the web..."}
      searchBarAccessory={
        apiKey ? (
          <Grid.Dropdown tooltip="Rating" value={rating} onChange={setRating}>
            <Grid.Dropdown.Item title="Rating: G" value="g" />
            <Grid.Dropdown.Item title="Rating: PG" value="pg" />
            <Grid.Dropdown.Item title="Rating: PG-13" value="pg-13" />
          </Grid.Dropdown>
        ) : undefined
      }
    >
      {apiKey ? (
        gifs.length > 0 ? (
          <Grid.Section title={trimmed ? `GIFs for "${trimmed}"` : "Trending GIFs"} subtitle={`${gifs.length} GIFs`}>
            {gifs.map((gif) => {
              const title = (gif.title || "GIPHY GIF").trim();
              const previewUrl =
                gif.images.fixed_width?.url || gif.images.fixed_width_small?.url || gif.images.original?.url || "";
              const originalUrl = gif.images.original?.url || previewUrl || gif.url;
              const markdown = `![${title.replace(/[\[\]]/g, "")}](${originalUrl})`;
              return (
                <Grid.Item
                  key={gif.id}
                  id={gif.id}
                  content={{ value: previewUrl || Icon.Image, tooltip: title }}
                  title={title}
                  actions={
                    <ActionPanel>
                      <Action.CopyToClipboard
                        title="Copy GIF URL"
                        content={originalUrl}
                        shortcut={{ modifiers: ["cmd"], key: "c" }}
                      />
                      <Action.CopyToClipboard
                        title="Copy Markdown Embed"
                        content={markdown}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                      <Action.Paste title="Paste Markdown Embed" content={markdown} />
                      <Action.OpenInBrowser title="Open on GIPHY" url={gif.url} />
                      <Action.CopyToClipboard title="Copy GIPHY Page URL" content={gif.url} />
                    </ActionPanel>
                  }
                />
              );
            })}
          </Grid.Section>
        ) : (
          <Grid.EmptyView
            icon={Icon.Image}
            title={isLoading ? "Searching GIPHY..." : "No GIFs Found"}
            description="Try another keyword or search directly on giphy.com."
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Search on GIPHY" url={webSearchUrl} />
                <Action title="Configure GIPHY API Key" icon={Icon.Key} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        )
      ) : (
        <>
          {trimmed.length > 0 && (
            <Grid.Section title="Search GIPHY Web">
              <Grid.Item
                id="search-web"
                content={makeBadgeSvg("#9933FF", "#00CCFF", "🔎")}
                title={`Search "${trimmed}"`}
                subtitle="Open on giphy.com"
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Search on GIPHY" url={webSearchUrl} />
                    <Action.CopyToClipboard title="Copy Search URL" content={webSearchUrl} />
                    <Action title="Add GIPHY API Key" icon={Icon.Key} onAction={openExtensionPreferences} />
                  </ActionPanel>
                }
              />
            </Grid.Section>
          )}
          <Grid.Section
            title="Trending & Reactions"
            subtitle="Add an optional GIPHY API Key in Preferences for inline GIF previews"
          >
            {REACTION_LINKS.map((item) => (
              <Grid.Item
                key={item.id}
                id={item.id}
                content={makeBadgeSvg(item.bgA, item.bgB, item.emoji)}
                title={item.title}
                subtitle={item.subtitle}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title={`Open ${item.title}`} url={item.url} />
                    <Action.CopyToClipboard title="Copy Link" content={item.url} />
                    <Action title="Configure GIPHY API Key" icon={Icon.Key} onAction={openExtensionPreferences} />
                  </ActionPanel>
                }
              />
            ))}
          </Grid.Section>
        </>
      )}
    </Grid>
  );
}
