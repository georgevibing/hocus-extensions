import { useEffect, useState } from "react";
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
  apiKey?: string;
}

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: {
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface VideoResult {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  publishedAt: string;
  thumbnail: string;
}

const QUICK_JUMPS = [
  {
    id: "subscriptions",
    title: "Subscriptions",
    subtitle: "Latest uploads from channels you follow",
    url: "https://www.youtube.com/feed/subscriptions",
    icon: Icon.Bell,
  },
  {
    id: "watch-later",
    title: "Watch Later",
    subtitle: "Your saved Watch Later playlist",
    url: "https://www.youtube.com/playlist?list=WL",
    icon: Icon.Clock,
  },
  {
    id: "music",
    title: "YouTube Music",
    subtitle: "music.youtube.com",
    url: "https://music.youtube.com",
    icon: Icon.Music,
  },
  {
    id: "liked",
    title: "Liked Videos",
    subtitle: "Videos you have liked",
    url: "https://www.youtube.com/playlist?list=LL",
    icon: Icon.Heart,
  },
  {
    id: "history",
    title: "Watch History",
    subtitle: "Recently watched videos",
    url: "https://www.youtube.com/feed/history",
    icon: Icon.RotateAntiClockwise,
  },
  {
    id: "trending",
    title: "Explore & Trending",
    subtitle: "Popular videos on YouTube",
    url: "https://www.youtube.com/feed/trending",
    icon: Icon.Stars,
  },
  {
    id: "studio",
    title: "YouTube Studio",
    subtitle: "Creator dashboard & analytics",
    url: "https://studio.youtube.com",
    icon: Icon.Video,
  },
];

function decodeHtml(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function formatDate(iso: string): string {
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

export default function YouTubeSearch() {
  const prefs = getPreferenceValues<Preferences>();
  const apiKey = (prefs.apiKey || "").trim();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<VideoResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!apiKey || trimmed.length < 2) {
      setResults([]);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=15&q=${encodeURIComponent(
          trimmed,
        )}&key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`YouTube API returned HTTP ${response.status}`);
        }
        const data = (await response.json()) as { items?: YouTubeSearchItem[] };
        if (cancelled) return;
        const mapped: VideoResult[] = (data.items || [])
          .filter((item) => Boolean(item.id?.videoId))
          .map((item) => ({
            videoId: item.id?.videoId || "",
            title: decodeHtml(item.snippet?.title || "Untitled Video"),
            description: decodeHtml(item.snippet?.description || ""),
            channelTitle: decodeHtml(item.snippet?.channelTitle || "YouTube"),
            publishedAt: item.snippet?.publishedAt || "",
            thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || "",
          }));
        setResults(mapped);
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Unable to reach YouTube API";
          setErrorMessage(msg);
          setResults([]);
          await showToast({ style: Toast.Style.Failure, title: "YouTube Search Failed", message: msg });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [apiKey, query]);

  const trimmedQuery = query.trim();
  const browserSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmedQuery)}`;
  const musicSearchUrl = `https://music.youtube.com/search?q=${encodeURIComponent(trimmedQuery)}`;

  return (
    <List
      isLoading={isLoading}
      filtering={!apiKey}
      throttle
      onSearchTextChange={setQuery}
      searchBarPlaceholder={
        apiKey ? "Search YouTube videos..." : "Type a query to search YouTube or filter quick jumps..."
      }
    >
      {trimmedQuery.length > 0 && (
        <List.Section title="Direct Search">
          <List.Item
            id="search-web"
            icon={{ source: Icon.MagnifyingGlass, tintColor: Color.Red }}
            title={`Search YouTube for "${trimmedQuery}"`}
            subtitle="Open results in browser"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Search on YouTube" url={browserSearchUrl} />
                <Action.CopyToClipboard title="Copy Search URL" content={browserSearchUrl} />
                <Action.OpenInBrowser title="Search on YouTube Music" url={musicSearchUrl} />
              </ActionPanel>
            }
          />
          <List.Item
            id="search-music"
            icon={{ source: Icon.Music, tintColor: Color.Red }}
            title={`Search YouTube Music for "${trimmedQuery}"`}
            subtitle="music.youtube.com"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Search on YouTube Music" url={musicSearchUrl} />
                <Action.CopyToClipboard title="Copy Music Search URL" content={musicSearchUrl} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {results.length > 0 && (
        <List.Section title="Videos" subtitle={`${results.length} results`}>
          {results.map((video) => {
            const watchUrl = `https://www.youtube.com/watch?v=${video.videoId}`;
            const shortUrl = `https://youtu.be/${video.videoId}`;
            const embedCode = `<iframe width="560" height="315" src="https://www.youtube.com/embed/${video.videoId}" title="${video.title.replace(/"/g, "&quot;")}" frameborder="0" allowfullscreen></iframe>`;
            return (
              <List.Item
                key={video.videoId}
                id={video.videoId}
                icon={
                  video.thumbnail
                    ? { source: video.thumbnail, mask: Image.Mask.RoundedRectangle }
                    : { source: Icon.Video, tintColor: Color.Red }
                }
                title={video.title}
                subtitle={video.channelTitle}
                accessories={video.publishedAt ? [{ text: formatDate(video.publishedAt) }] : []}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Watch on YouTube" url={watchUrl} />
                    <Action.CopyToClipboard
                      title="Copy Video URL"
                      content={watchUrl}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Short URL (youtu.be)"
                      content={shortUrl}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Embed Code"
                      content={embedCode}
                      shortcut={{ modifiers: ["cmd", "opt"], key: "c" }}
                    />
                    <Action.CopyToClipboard title="Copy Markdown Link" content={`[${video.title}](${watchUrl})`} />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}

      {errorMessage && (
        <List.Section title="API Notice">
          <List.Item
            id="api-error"
            icon={{ source: Icon.Warning, tintColor: Color.Orange }}
            title="Live API search unavailable"
            subtitle={errorMessage}
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      <List.Section title="Quick Jumps">
        {QUICK_JUMPS.map((item) => (
          <List.Item
            key={item.id}
            id={item.id}
            icon={{ source: item.icon, tintColor: Color.Red }}
            title={item.title}
            subtitle={item.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser url={item.url} />
                <Action.CopyToClipboard title="Copy URL" content={item.url} />
                {!apiKey && (
                  <Action
                    title="Configure YouTube API Key for Live Search"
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
