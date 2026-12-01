import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface FeatureSupport {
  slug: string;
  title: string;
  category: "CSS" | "JavaScript" | "HTML" | "Web API";
  description: string;
  globalSupport: number;
  chrome: string;
  safari: string;
  firefox: string;
  edge: string;
  keywords: string[];
}

const FEATURES: FeatureSupport[] = [
  {
    slug: "css-grid",
    title: "CSS Grid Layout",
    category: "CSS",
    description: "Two-dimensional grid-based layout system for rows and columns.",
    globalSupport: 97.6,
    chrome: "57+",
    safari: "10.1+",
    firefox: "52+",
    edge: "16+",
    keywords: ["grid", "layout", "css"],
  },
  {
    slug: "css-subgrid",
    title: "CSS Subgrid",
    category: "CSS",
    description: "Allows nested grid containers to inherit track sizing from their parent grid.",
    globalSupport: 91.2,
    chrome: "117+",
    safari: "16+",
    firefox: "71+",
    edge: "117+",
    keywords: ["subgrid", "grid", "layout"],
  },
  {
    slug: "css-container-queries",
    title: "CSS Container Queries",
    category: "CSS",
    description: "Style elements based on the size or style of a containment context rather than the viewport.",
    globalSupport: 93.4,
    chrome: "105+",
    safari: "16+",
    firefox: "110+",
    edge: "105+",
    keywords: ["@container", "responsive", "cq"],
  },
  {
    slug: "css-has",
    title: "CSS :has() relational pseudo-class",
    category: "CSS",
    description: "Parent selector matching elements that contain matching descendants or siblings.",
    globalSupport: 93.1,
    chrome: "105+",
    safari: "15.4+",
    firefox: "121+",
    edge: "105+",
    keywords: ["has", "parent", "selector"],
  },
  {
    slug: "css-nesting",
    title: "CSS Nesting",
    category: "CSS",
    description: "Native nesting of CSS style rules inside parent selectors.",
    globalSupport: 90.8,
    chrome: "120+",
    safari: "17.2+",
    firefox: "117+",
    edge: "120+",
    keywords: ["nesting", "sass", "postcss"],
  },
  {
    slug: "view-transitions",
    title: "View Transitions API",
    category: "Web API",
    description: "Smooth animated transitions between DOM states and page navigations.",
    globalSupport: 81.5,
    chrome: "111+",
    safari: "18+",
    firefox: "Partial",
    edge: "111+",
    keywords: ["transition", "animation", "mpa", "spa"],
  },
  {
    slug: "css-anchor-positioning",
    title: "CSS Anchor Positioning",
    category: "CSS",
    description: "Position elements relative to other anchor elements without JavaScript.",
    globalSupport: 72.0,
    chrome: "125+",
    safari: "No",
    firefox: "No",
    edge: "125+",
    keywords: ["anchor", "popover", "tooltip"],
  },
  {
    slug: "mdn-css_types_color_color-mix",
    title: "CSS color-mix()",
    category: "CSS",
    description: "Mix two colors in a specified color space such as oklch or srgb.",
    globalSupport: 92.6,
    chrome: "111+",
    safari: "16.2+",
    firefox: "113+",
    edge: "111+",
    keywords: ["color", "mix", "oklch"],
  },
  {
    slug: "flexbox",
    title: "CSS Flexible Box Layout",
    category: "CSS",
    description: "One-dimensional layout model for distributing space and aligning items.",
    globalSupport: 98.4,
    chrome: "29+",
    safari: "9+",
    firefox: "28+",
    edge: "12+",
    keywords: ["flex", "layout", "gap"],
  },
  {
    slug: "flexbox-gap",
    title: "gap property for Flexbox",
    category: "CSS",
    description: "Use gap, row-gap, and column-gap spacing between flex items.",
    globalSupport: 95.8,
    chrome: "84+",
    safari: "14.1+",
    firefox: "63+",
    edge: "84+",
    keywords: ["gap", "flexbox", "spacing"],
  },
  {
    slug: "css-backdrop-filter",
    title: "CSS backdrop-filter",
    category: "CSS",
    description: "Apply blur and color filters to the area behind a translucent element.",
    globalSupport: 95.5,
    chrome: "76+",
    safari: "9+",
    firefox: "103+",
    edge: "79+",
    keywords: ["blur", "glass", "frosted"],
  },
  {
    slug: "mdn-css_properties_aspect-ratio",
    title: "CSS aspect-ratio",
    category: "CSS",
    description: "Define a preferred width-to-height ratio for responsive boxes.",
    globalSupport: 95.3,
    chrome: "88+",
    safari: "15+",
    firefox: "89+",
    edge: "88+",
    keywords: ["ratio", "responsive", "media"],
  },
  {
    slug: "css-math-functions",
    title: "CSS clamp(), min(), max()",
    category: "CSS",
    description: "Mathematical comparison functions for fluid typography and sizing.",
    globalSupport: 96.4,
    chrome: "79+",
    safari: "13.1+",
    firefox: "75+",
    edge: "79+",
    keywords: ["clamp", "min", "max", "fluid"],
  },
  {
    slug: "mdn-api_htmlelement_popover",
    title: "Popover API",
    category: "HTML",
    description: "Declarative top-layer popovers with light-dismiss and focus management.",
    globalSupport: 90.2,
    chrome: "114+",
    safari: "17+",
    firefox: "125+",
    edge: "114+",
    keywords: ["popover", "modal", "top-layer"],
  },
  {
    slug: "dialog",
    title: "HTML <dialog> element",
    category: "HTML",
    description: "Native modal and non-modal dialog boxes with ::backdrop styling.",
    globalSupport: 95.6,
    chrome: "37+",
    safari: "15.4+",
    firefox: "98+",
    edge: "79+",
    keywords: ["dialog", "modal", "html"],
  },
  {
    slug: "loading-lazy-attr",
    title: "Native Lazy Loading (loading='lazy')",
    category: "HTML",
    description: "Defer loading off-screen images and iframes natively.",
    globalSupport: 94.8,
    chrome: "77+",
    safari: "15.4+",
    firefox: "75+",
    edge: "79+",
    keywords: ["lazy", "img", "iframe", "performance"],
  },
  {
    slug: "webgpu",
    title: "WebGPU API",
    category: "Web API",
    description: "Modern low-level GPU rendering and compute API for the web.",
    globalSupport: 74.0,
    chrome: "113+",
    safari: "Partial",
    firefox: "Partial",
    edge: "113+",
    keywords: ["gpu", "shader", "3d", "compute"],
  },
  {
    slug: "wasm",
    title: "WebAssembly (Wasm)",
    category: "Web API",
    description: "Binary instruction format for near-native code execution in browsers.",
    globalSupport: 97.1,
    chrome: "57+",
    safari: "11+",
    firefox: "52+",
    edge: "16+",
    keywords: ["wasm", "rust", "c++", "binary"],
  },
  {
    slug: "es6-module",
    title: "ES Modules (import/export)",
    category: "JavaScript",
    description: "Native JavaScript module loading via <script type='module'>.",
    globalSupport: 97.4,
    chrome: "61+",
    safari: "10.1+",
    firefox: "60+",
    edge: "16+",
    keywords: ["esm", "import", "module"],
  },
  {
    slug: "import-maps",
    title: "Import Maps",
    category: "JavaScript",
    description: "Control how bare module specifiers resolve in native ES modules.",
    globalSupport: 93.8,
    chrome: "89+",
    safari: "16.4+",
    firefox: "108+",
    edge: "89+",
    keywords: ["importmap", "esm", "modules"],
  },
  {
    slug: "fetch",
    title: "Fetch API",
    category: "Web API",
    description: "Promise-based interface for making HTTP requests and streaming responses.",
    globalSupport: 97.9,
    chrome: "42+",
    safari: "10.1+",
    firefox: "39+",
    edge: "14+",
    keywords: ["http", "ajax", "request"],
  },
  {
    slug: "mdn-api_structuredclone",
    title: "structuredClone()",
    category: "JavaScript",
    description: "Deep-clone JavaScript values using the structured clone algorithm.",
    globalSupport: 94.6,
    chrome: "98+",
    safari: "15.4+",
    firefox: "94+",
    edge: "98+",
    keywords: ["clone", "deep copy", "js"],
  },
  {
    slug: "serviceworkers",
    title: "Service Workers",
    category: "Web API",
    description: "Background scripts enabling offline caching, push notifications, and intercepting fetches.",
    globalSupport: 96.7,
    chrome: "40+",
    safari: "11.1+",
    firefox: "44+",
    edge: "17+",
    keywords: ["pwa", "offline", "cache"],
  },
  {
    slug: "websockets",
    title: "WebSockets",
    category: "Web API",
    description: "Full-duplex bidirectional TCP messaging between browser and server.",
    globalSupport: 98.2,
    chrome: "16+",
    safari: "7+",
    firefox: "11+",
    edge: "12+",
    keywords: ["ws", "realtime", "socket"],
  },
  {
    slug: "avif",
    title: "AVIF Image Format",
    category: "Web API",
    description: "Next-generation AV1-based image format with high compression efficiency.",
    globalSupport: 93.2,
    chrome: "85+",
    safari: "16.4+",
    firefox: "93+",
    edge: "121+",
    keywords: ["image", "av1", "compression"],
  },
  {
    slug: "webp",
    title: "WebP Image Format",
    category: "Web API",
    description: "Lossy and lossless web image format with alpha transparency.",
    globalSupport: 96.8,
    chrome: "32+",
    safari: "14+",
    firefox: "65+",
    edge: "18+",
    keywords: ["image", "webp", "compression"],
  },
  {
    slug: "async-clipboard",
    title: "Async Clipboard API",
    category: "Web API",
    description: "Promise-based navigator.clipboard read and write access.",
    globalSupport: 95.1,
    chrome: "66+",
    safari: "13.1+",
    firefox: "63+",
    edge: "79+",
    keywords: ["clipboard", "copy", "paste"],
  },
  {
    slug: "sharedarraybuffer",
    title: "SharedArrayBuffer",
    category: "JavaScript",
    description: "Shared memory buffers across Web Workers (requires COOP/COEP headers).",
    globalSupport: 92.3,
    chrome: "68+",
    safari: "15.2+",
    firefox: "79+",
    edge: "79+",
    keywords: ["workers", "threads", "atomics"],
  },
];

interface RawCaniuseFeature {
  title: string;
  description?: string;
  usage_perc_y?: number;
  usage_perc_a?: number;
  stats?: Record<string, Record<string, string>>;
}

function minSupportedVersion(stats: Record<string, string> | undefined): string {
  if (!stats) return "Unknown";
  let earliestY: string | null = null;
  let hasPartial = false;
  for (const [ver, status] of Object.entries(stats)) {
    const code = status.split(" ")[0];
    if (code === "y") {
      earliestY = ver;
      break;
    }
    if (code === "a") {
      hasPartial = true;
    }
  }
  if (earliestY) return `${earliestY}+`;
  return hasPartial ? "Partial" : "No";
}

async function fetchCaniuseSlug(query: string): Promise<FeatureSupport | null> {
  const slug = query.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  if (!slug || slug.length < 3) return null;
  if (FEATURES.some((f) => f.slug === slug)) return null;
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/Fyrd/caniuse/main/features-json/${encodeURIComponent(slug)}.json`,
    );
    if (!res.ok) return null;
    const raw = (await res.json()) as RawCaniuseFeature;
    const global = Math.round(((raw.usage_perc_y ?? 0) + (raw.usage_perc_a ?? 0)) * 10) / 10;
    return {
      slug,
      title: raw.title || slug,
      category: "Web API",
      description: raw.description || "Can I Use web platform feature.",
      globalSupport: global,
      chrome: minSupportedVersion(raw.stats?.chrome),
      safari: minSupportedVersion(raw.stats?.safari),
      firefox: minSupportedVersion(raw.stats?.firefox),
      edge: minSupportedVersion(raw.stats?.edge),
      keywords: [slug],
    };
  } catch {
    return null;
  }
}

function supportColor(version: string): Color {
  if (version === "No" || version === "Unknown") return Color.Red;
  if (version === "Partial") return Color.Yellow;
  return Color.Green;
}

export default function SearchCanIUse() {
  const [searchText, setSearchText] = useState("");
  const [category, setCategory] = useState("all");
  const trimmed = searchText.trim();

  const { data: liveFeature, isLoading } = usePromise(fetchCaniuseSlug, [trimmed], {
    execute: trimmed.length >= 3,
    failureToastOptions: false,
  });

  const items = useMemo(() => {
    const lower = trimmed.toLowerCase();
    const matched = FEATURES.filter((f) => {
      if (category !== "all" && f.category !== category) return false;
      if (!lower) return true;
      return (
        f.title.toLowerCase().includes(lower) ||
        f.slug.toLowerCase().includes(lower) ||
        f.description.toLowerCase().includes(lower) ||
        f.keywords.some((k) => k.includes(lower))
      );
    });
    if (liveFeature && !matched.some((f) => f.slug === liveFeature.slug)) {
      return [liveFeature, ...matched];
    }
    return matched;
  }, [trimmed, category, liveFeature]);

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={items.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search CSS, JS, or Web API features (e.g. grid, :has, webgpu)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Category" value={category} onChange={setCategory}>
          <List.Dropdown.Item title="All Categories" value="all" />
          <List.Dropdown.Item title="CSS" value="CSS" />
          <List.Dropdown.Item title="JavaScript" value="JavaScript" />
          <List.Dropdown.Item title="HTML" value="HTML" />
          <List.Dropdown.Item title="Web API" value="Web API" />
        </List.Dropdown>
      }
    >
      {items.length > 0 ? (
        <List.Section title="Browser Compatibility" subtitle={`${items.length} features`}>
          {items.map((f) => {
            const url = `https://caniuse.com/${encodeURIComponent(f.slug)}`;
            const summaryText = `${f.title} (${f.globalSupport}% global): Chrome ${f.chrome}, Safari ${f.safari}, Firefox ${f.firefox}, Edge ${f.edge}`;
            const markdown = [
              `# ${f.title}`,
              "",
              f.description,
              "",
              `| Browser | Support |`,
              `| --- | --- |`,
              `| **Chrome** | ${f.chrome} |`,
              `| **Safari** | ${f.safari} |`,
              `| **Firefox** | ${f.firefox} |`,
              `| **Edge** | ${f.edge} |`,
            ].join("\n");

            return (
              <List.Item
                key={f.slug}
                id={f.slug}
                icon={{
                  source: Icon.Globe,
                  tintColor: f.globalSupport >= 90 ? Color.Green : Color.Yellow,
                }}
                title={f.title}
                accessories={[
                  {
                    tag: {
                      value: `${f.globalSupport}%`,
                      color: f.globalSupport >= 90 ? Color.Green : Color.Orange,
                    },
                  },
                ]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label
                          title="Global Support"
                          text={`${f.globalSupport}%`}
                        />
                        <List.Item.Detail.Metadata.TagList title="Browsers">
                          <List.Item.Detail.Metadata.TagList.Item
                            text={`Chrome ${f.chrome}`}
                            color={supportColor(f.chrome)}
                          />
                          <List.Item.Detail.Metadata.TagList.Item
                            text={`Safari ${f.safari}`}
                            color={supportColor(f.safari)}
                          />
                          <List.Item.Detail.Metadata.TagList.Item
                            text={`Firefox ${f.firefox}`}
                            color={supportColor(f.firefox)}
                          />
                          <List.Item.Detail.Metadata.TagList.Item
                            text={`Edge ${f.edge}`}
                            color={supportColor(f.edge)}
                          />
                        </List.Item.Detail.Metadata.TagList>
                        <List.Item.Detail.Metadata.Label title="Category" text={f.category} />
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="Can I Use"
                          text={`caniuse.com/${f.slug}`}
                          target={url}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on caniuse.com" url={url} />
                    <Action.CopyToClipboard
                      title="Copy Compatibility Summary"
                      content={summaryText}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy URL"
                      content={url}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title="No Matching Features"
          description={`No offline or slug match for "${trimmed}". Press Enter to search caniuse.com directly.`}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser
                title={`Search "${trimmed}" on caniuse.com`}
                url={`https://caniuse.com/?search=${encodeURIComponent(trimmed)}`}
              />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
