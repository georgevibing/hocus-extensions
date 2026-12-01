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
  accessKey?: string;
}

interface UnsplashPhoto {
  id: string;
  alt_description?: string | null;
  description?: string | null;
  likes?: number;
  width?: number;
  height?: number;
  urls: {
    small: string;
    regular: string;
    full: string;
  };
  links: {
    html: string;
  };
  user: {
    name: string;
    username: string;
    links?: { html?: string };
  };
}

interface CuratedTopic {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  bgA: string;
  bgB: string;
  glyph: string;
}

const CURATED_TOPICS: CuratedTopic[] = [
  { id: "wallpapers", title: "Wallpapers", subtitle: "Crisp desktop backgrounds", url: "https://unsplash.com/t/wallpapers", bgA: "#0F172A", bgB: "#3B82F6", glyph: "M8 44L22 28L34 39L44 26L56 44Z" },
  { id: "nature", title: "Nature", subtitle: "Landscapes & wildlife", url: "https://unsplash.com/t/nature", bgA: "#064E3B", bgB: "#10B981", glyph: "M32 14C22 22 18 32 18 42C26 42 36 38 46 28C46 20 40 16 32 14Z" },
  { id: "architecture", title: "Architecture", subtitle: "Interiors & skylines", url: "https://unsplash.com/t/architecture-interior", bgA: "#1E293B", bgB: "#64748B", glyph: "M16 48V24L32 14L48 24V48H38V34H26V48Z" },
  { id: "minimal", title: "Minimal", subtitle: "Clean studio compositions", url: "https://unsplash.com/s/photos/minimal", bgA: "#334155", bgB: "#94A3B8", glyph: "M20 20H44V44H20Z" },
  { id: "street", title: "Street Photography", subtitle: "Urban candids & neon", url: "https://unsplash.com/t/street-photography", bgA: "#312E81", bgB: "#EC4899", glyph: "M16 42H48M22 32H42M28 22H36" },
  { id: "textures", title: "Textures & Patterns", subtitle: "Abstract gradients & grain", url: "https://unsplash.com/t/textures-patterns", bgA: "#7C2D12", bgB: "#F97316", glyph: "M16 20L48 44M48 20L16 44M32 14V50" },
  { id: "film", title: "Analog Film", subtitle: "35mm grain & timeless color", url: "https://unsplash.com/t/film", bgA: "#451A03", bgB: "#D97706", glyph: "M18 18H46V46H18ZM26 26H38V38H26Z" },
  { id: "travel", title: "Travel", subtitle: "Destinations worldwide", url: "https://unsplash.com/t/travel", bgA: "#0C4A6E", bgB: "#06B6D4", glyph: "M32 14A18 18 0 1 0 32 50A18 18 0 1 0 32 14Z" },
  { id: "3d", title: "3D Renders", subtitle: "Glassmorphism & abstract 3D", url: "https://unsplash.com/t/3d-renders", bgA: "#4C1D95", bgB: "#A855F7", glyph: "M32 14L48 23V41L32 50L16 41V23Z" },
  { id: "workspace", title: "Workspace & Tech", subtitle: "Desks, laptops & setups", url: "https://unsplash.com/s/photos/workspace", bgA: "#111827", bgB: "#4F46E5", glyph: "M14 20H50V40H14ZM24 46H40" },
  { id: "food", title: "Food & Drink", subtitle: "Coffee, pastry & culinary", url: "https://unsplash.com/t/food-drink", bgA: "#7F1D1D", bgB: "#EF4444", glyph: "M20 26H44V38A10 10 0 0 1 34 48H30A10 10 0 0 1 20 38Z" },
  { id: "monochrome", title: "Black & White", subtitle: "High-contrast monochrome", url: "https://unsplash.com/s/photos/black-and-white", bgA: "#09090B", bgB: "#52525B", glyph: "M32 14A18 18 0 0 1 32 50Z" },
];

function makeCardSvg(bgA: string, bgB: string, glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></linearGradient></defs><rect width="64" height="64" rx="10" fill="url(#g)"/><path d="${glyph}" fill="none" stroke="rgba(255,255,255,0.88)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function UnsplashSearch() {
  const prefs = getPreferenceValues<Preferences>();
  const accessKey = (prefs.accessKey || "").trim();

  const [query, setQuery] = useState("");
  const [orientation, setOrientation] = useState("all");
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!accessKey) {
      setPhotos([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const trimmed = query.trim();
        const params = new URLSearchParams({ per_page: "24" });
        let url: string;
        if (trimmed) {
          params.set("query", trimmed);
          if (orientation !== "all") {
            params.set("orientation", orientation);
          }
          url = `https://api.unsplash.com/search/photos?${params.toString()}`;
        } else {
          params.set("order_by", "popular");
          url = `https://api.unsplash.com/photos?${params.toString()}`;
        }

        const res = await fetch(url, {
          headers: {
            Authorization: `Client-ID ${accessKey}`,
            "Accept-Version": "v1",
          },
        });
        if (!res.ok) {
          throw new Error(`Unsplash API returned HTTP ${res.status}`);
        }
        const json = (await res.json()) as UnsplashPhoto[] | { results?: UnsplashPhoto[] };
        if (!cancelled) {
          const items = Array.isArray(json) ? json : json.results || [];
          setPhotos(items);
        }
      } catch (err) {
        if (!cancelled) {
          setPhotos([]);
          await showToast({
            style: Toast.Style.Failure,
            title: "Unsplash Request Failed",
            message: err instanceof Error ? err.message : "Check your Unsplash Access Key.",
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
  }, [accessKey, query, orientation]);

  const trimmed = query.trim();
  const webSearchUrl = trimmed
    ? `https://unsplash.com/s/photos/${encodeURIComponent(trimmed.replace(/\s+/g, "-"))}`
    : "https://unsplash.com";

  return (
    <Grid
      columns={4}
      aspectRatio="4/3"
      fit={Grid.Fit.Fill}
      isLoading={isLoading}
      filtering={!accessKey}
      throttle
      onSearchTextChange={setQuery}
      searchBarPlaceholder={
        accessKey ? "Search Unsplash photos..." : "Filter curated collections or search Unsplash on the web..."
      }
      searchBarAccessory={
        accessKey ? (
          <Grid.Dropdown tooltip="Orientation" value={orientation} onChange={setOrientation}>
            <Grid.Dropdown.Item title="All Orientations" value="all" />
            <Grid.Dropdown.Item title="Landscape" value="landscape" />
            <Grid.Dropdown.Item title="Portrait" value="portrait" />
            <Grid.Dropdown.Item title="Square" value="squarish" />
          </Grid.Dropdown>
        ) : undefined
      }
    >
      {accessKey ? (
        photos.length > 0 ? (
          <Grid.Section title={trimmed ? `Results for "${trimmed}"` : "Popular Photos"} subtitle={`${photos.length} photos`}>
            {photos.map((photo) => {
              const title = photo.alt_description || photo.description || `Photo by ${photo.user.name}`;
              const attribution = `Photo by ${photo.user.name} on Unsplash (${photo.links.html})`;
              const markdown = `![${title}](${photo.urls.regular})`;
              return (
                <Grid.Item
                  key={photo.id}
                  id={photo.id}
                  content={{ value: photo.urls.small, tooltip: title }}
                  title={photo.user.name}
                  subtitle={photo.likes !== undefined ? `♥ ${photo.likes}` : undefined}
                  actions={
                    <ActionPanel>
                      <Action.CopyToClipboard
                        title="Copy Image URL"
                        content={photo.urls.regular}
                        shortcut={{ modifiers: ["cmd"], key: "c" }}
                      />
                      <Action.OpenInBrowser title="Open on Unsplash" url={photo.links.html} />
                      <Action.CopyToClipboard
                        title="Copy Full-Resolution URL"
                        content={photo.urls.full}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                      <Action.CopyToClipboard
                        title="Copy Attribution"
                        content={attribution}
                        shortcut={{ modifiers: ["cmd", "opt"], key: "c" }}
                      />
                      <Action.CopyToClipboard title="Copy Markdown Image" content={markdown} />
                      {photo.user.links?.html && (
                        <Action.OpenInBrowser title={`Open ${photo.user.name}'s Profile`} url={photo.user.links.html} />
                      )}
                    </ActionPanel>
                  }
                />
              );
            })}
          </Grid.Section>
        ) : (
          <Grid.EmptyView
            icon={Icon.Image}
            title={isLoading ? "Loading Photos..." : "No Photos Found"}
            description="Try a different search term or open Unsplash in your browser."
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open on Unsplash" url={webSearchUrl} />
                <Action title="Configure Access Key" icon={Icon.Key} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        )
      ) : (
        <>
          {trimmed.length > 0 && (
            <Grid.Section title="Search Unsplash Web">
              <Grid.Item
                id="web-search"
                content={makeCardSvg("#111827", "#374151", "M28 16A12 12 0 1 0 28 40A12 12 0 1 0 28 16ZM37 37L48 48")}
                title={`Search "${trimmed}"`}
                subtitle="Open on unsplash.com"
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Search on Unsplash" url={webSearchUrl} />
                    <Action.CopyToClipboard title="Copy Search URL" content={webSearchUrl} />
                    <Action title="Add Unsplash Access Key" icon={Icon.Key} onAction={openExtensionPreferences} />
                  </ActionPanel>
                }
              />
            </Grid.Section>
          )}
          <Grid.Section
            title="Curated Collections"
            subtitle="Add an optional Unsplash Access Key in Preferences for live inline photos"
          >
            {CURATED_TOPICS.map((topic) => (
              <Grid.Item
                key={topic.id}
                id={topic.id}
                content={makeCardSvg(topic.bgA, topic.bgB, topic.glyph)}
                title={topic.title}
                subtitle={topic.subtitle}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title={`Browse ${topic.title}`} url={topic.url} />
                    <Action.CopyToClipboard title="Copy Collection URL" content={topic.url} />
                    <Action title="Configure Unsplash Access Key" icon={Icon.Key} onAction={openExtensionPreferences} />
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
