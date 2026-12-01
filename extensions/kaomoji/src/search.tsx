import { useEffect, useMemo, useState } from "react";
import { Action, ActionPanel, Grid, LocalStorage } from "@hocus/api";
import { KAOMOJI_CATEGORIES, KAOMOJI_LIST, type KaomojiEntry } from "./kaomoji-data";

const RECENTS_KEY = "kaomoji_recent_ids_v1";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildFaceTile(face: string): { light: string; dark: string } {
  const safe = escapeXml(face);
  const len = face.length;
  const fontSize = len > 20 ? 13 : len > 14 ? 17 : len > 9 ? 21 : 26;
  const lightSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135"><rect width="240" height="135" rx="14" fill="#F4F4F5"/><text x="120" y="76" font-size="${fontSize}" fill="#18181B" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif">${safe}</text></svg>`;
  const darkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135"><rect width="240" height="135" rx="14" fill="#27272A"/><text x="120" y="76" font-size="${fontSize}" fill="#FAFAFA" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif">${safe}</text></svg>`;
  return {
    light: `data:image/svg+xml;utf8,${encodeURIComponent(lightSvg)}`,
    dark: `data:image/svg+xml;utf8,${encodeURIComponent(darkSvg)}`,
  };
}

export default function SearchKaomoji() {
  const [category, setCategory] = useState("all");
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await LocalStorage.getItem<string>(RECENTS_KEY);
        if (stored && active) {
          const parsed = JSON.parse(stored) as string[];
          if (Array.isArray(parsed)) setRecentIds(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const recordUsage = (id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
      void LocalStorage.setItem(RECENTS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const recentEntries = useMemo(() => {
    if (category !== "all" || recentIds.length === 0) return [];
    const byId = new Map(KAOMOJI_LIST.map((k) => [k.id, k]));
    return recentIds.map((id) => byId.get(id)).filter((x): x is KaomojiEntry => Boolean(x));
  }, [category, recentIds]);

  const grouped = useMemo(() => {
    const filtered =
      category === "all" ? KAOMOJI_LIST : KAOMOJI_LIST.filter((k) => k.category === category);
    const map = new Map<string, KaomojiEntry[]>();
    for (const item of filtered) {
      const arr = map.get(item.category) || [];
      arr.push(item);
      map.set(item.category, arr);
    }
    return Array.from(map.entries());
  }, [category]);

  const renderItem = (item: KaomojiEntry, keyPrefix: string) => (
    <Grid.Item
      key={`${keyPrefix}-${item.id}`}
      id={`${keyPrefix}-${item.id}`}
      content={item.face}
      title={item.name}
      subtitle={item.face}
      keywords={[item.face, item.category, ...item.tags]}
      actions={
        <ActionPanel>
          <Action.Paste
            title="Paste Kaomoji"
            content={item.face}
            onPaste={() => recordUsage(item.id)}
          />
          <Action.CopyToClipboard
            title="Copy Kaomoji"
            content={item.face}
            shortcut={{ modifiers: ["cmd"], key: "c" }}
            onCopy={() => recordUsage(item.id)}
          />
        </ActionPanel>
      }
    />
  );

  return (
    <Grid
      columns={4}
      aspectRatio="16/9"
      inset={Grid.Inset.Small}
      searchBarPlaceholder={`Search ${KAOMOJI_LIST.length} kaomoji (shrug, flip, bear, love, happy)...`}
      searchBarAccessory={
        <Grid.Dropdown tooltip="Category" value={category} onChange={setCategory}>
          <Grid.Dropdown.Item title={`All Categories (${KAOMOJI_LIST.length})`} value="all" />
          {KAOMOJI_CATEGORIES.map((cat) => (
            <Grid.Dropdown.Item key={cat} title={cat} value={cat} />
          ))}
        </Grid.Dropdown>
      }
    >
      {recentEntries.length > 0 && (
        <Grid.Section title="Recently Used" subtitle={`${recentEntries.length} recent`}>
          {recentEntries.map((item) => renderItem(item, "recent"))}
        </Grid.Section>
      )}
      {grouped.map(([sectionTitle, entries]) => (
        <Grid.Section key={sectionTitle} title={sectionTitle} subtitle={`${entries.length}`}>
          {entries.map((item) => renderItem(item, "cat"))}
        </Grid.Section>
      ))}
    </Grid>
  );
}
