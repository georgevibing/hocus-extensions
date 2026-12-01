import { LocalStorage } from "@hocus/api";

export interface FeedSubscription {
  id: string;
  title: string;
  url: string;
  category?: string;
}

export interface FeedArticle {
  id: string;
  title: string;
  link: string;
  summary: string;
  publishedAt: number;
  publishedLabel: string;
  feedTitle: string;
  feedId: string;
}

export const STORAGE_KEY = "rss-reader-subscriptions-v1";

export const DEFAULT_FEEDS: FeedSubscription[] = [
  { id: "rust-blog", title: "Rust Blog", url: "https://blog.rust-lang.org/feed.xml", category: "Systems" },
  { id: "lobsters", title: "Lobsters", url: "https://lobste.rs/rss", category: "Tech" },
  { id: "hacker-news", title: "Hacker News", url: "https://hnrss.org/frontpage", category: "Tech" },
  { id: "css-tricks", title: "CSS-Tricks", url: "https://css-tricks.com/feed/", category: "Web" },
];

export async function loadSubscriptions(): Promise<FeedSubscription[]> {
  try {
    const raw = await LocalStorage.getItem<string>(STORAGE_KEY);
    if (!raw) {
      await LocalStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_FEEDS));
      return DEFAULT_FEEDS;
    }
    const parsed = JSON.parse(raw) as FeedSubscription[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fall back to curated defaults
  }
  return DEFAULT_FEEDS;
}

export async function saveSubscriptions(feeds: FeedSubscription[]): Promise<void> {
  await LocalStorage.setItem(STORAGE_KEY, JSON.stringify(feeds));
}

function decodeEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

function stripHtml(html: string): string {
  return decodeEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = re.exec(block);
  return match ? match[1].trim() : "";
}

function extractAtomLink(block: string): string {
  const alt = /<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i.exec(block);
  if (alt?.[1]) return decodeEntities(alt[1]);
  const anyHref = /<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i.exec(block);
  if (anyHref?.[1]) return decodeEntities(anyHref[1]);
  return decodeEntities(extractTag(block, "link"));
}

export function parseFeedXml(xml: string, feed: FeedSubscription): FeedArticle[] {
  const articles: FeedArticle[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const entryMatches = itemMatches.length === 0 ? (xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []) : [];
  const blocks = itemMatches.length > 0 ? itemMatches : entryMatches;

  for (let i = 0; i < Math.min(blocks.length, 25); i++) {
    const block = blocks[i];
    const title = stripHtml(extractTag(block, "title")) || "Untitled Article";
    const link =
      itemMatches.length > 0
        ? decodeEntities(extractTag(block, "link") || extractTag(block, "guid")).trim()
        : extractAtomLink(block).trim();
    const rawDesc =
      extractTag(block, "content:encoded") ||
      extractTag(block, "content") ||
      extractTag(block, "description") ||
      extractTag(block, "summary");
    const summary = stripHtml(rawDesc).slice(0, 2500);
    const rawDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated") ||
      extractTag(block, "dc:date");
    const parsedTime = rawDate ? Date.parse(decodeEntities(rawDate)) : NaN;
    const publishedAt = Number.isNaN(parsedTime) ? 0 : parsedTime;
    const publishedLabel = publishedAt > 0 ? new Date(publishedAt).toLocaleDateString() : "";

    articles.push({
      id: `${feed.id}-${i}-${link || title}`,
      title,
      link: link || feed.url,
      summary,
      publishedAt,
      publishedLabel,
      feedTitle: feed.title,
      feedId: feed.id,
    });
  }

  return articles;
}
