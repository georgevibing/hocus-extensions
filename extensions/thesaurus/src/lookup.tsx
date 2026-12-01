import { useEffect, useState } from "react";
import { Action, ActionPanel, Color, Icon, List, Toast, showToast } from "@hocus/api";

type LookupMode = "synonyms" | "antonyms" | "sounds-like" | "rhymes";

interface DatamuseWord {
  word: string;
  score?: number;
  numSyllables?: number;
  tags?: string[];
  defs?: string[];
}

const MODE_META: Record<LookupMode, { label: string; param: string; color: Color; placeholder: string }> = {
  synonyms: { label: "Synonyms", param: "ml", color: Color.Blue, placeholder: "Find synonyms for a word (e.g., fast, eloquent)..." },
  antonyms: { label: "Antonyms", param: "rel_ant", color: Color.Red, placeholder: "Find antonyms for a word (e.g., bright, simple)..." },
  "sounds-like": { label: "Sounds Like", param: "sl", color: Color.Purple, placeholder: "Find similar-sounding words (e.g., phoenix, colonel)..." },
  rhymes: { label: "Rhymes", param: "rel_rhy", color: Color.Green, placeholder: "Find rhymes for a word (e.g., light, dream)..." },
};

const POS_LABELS: Record<string, { label: string; color: Color }> = {
  n: { label: "noun", color: Color.Blue },
  v: { label: "verb", color: Color.Green },
  adj: { label: "adj", color: Color.Orange },
  adv: { label: "adv", color: Color.Purple },
};

const STARTER_WORDS = ["eloquent", "resilient", "ephemeral", "swift", "lucid", "serendipity"];

function formatDef(raw?: string): string {
  if (!raw) return "";
  const parts = raw.split("\t");
  return parts.length > 1 ? parts.slice(1).join(" ").trim() : raw.trim();
}

export default function ThesaurusLookup() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<LookupMode>("synonyms");
  const [words, setWords] = useState<DatamuseWord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setWords([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const param = MODE_META[mode].param;
        const url = `https://api.datamuse.com/words?${param}=${encodeURIComponent(trimmed)}&md=dps&max=40`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Datamuse API HTTP ${res.status}`);
        const data = (await res.json()) as DatamuseWord[];
        if (!cancelled) {
          setWords(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setWords([]);
          await showToast({
            style: Toast.Style.Failure,
            title: "Thesaurus Lookup Failed",
            message: err instanceof Error ? err.message : "Could not reach Datamuse API.",
          });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, mode]);

  const trimmed = query.trim();
  const modeInfo = MODE_META[mode];

  return (
    <List
      isLoading={isLoading}
      filtering={false}
      throttle
      searchText={query}
      onSearchTextChange={setQuery}
      searchBarPlaceholder={modeInfo.placeholder}
      searchBarAccessory={
        <List.Dropdown
          tooltip="Lookup Mode"
          value={mode}
          onChange={(val) => setMode(val as LookupMode)}
        >
          <List.Dropdown.Item title="Synonyms" value="synonyms" />
          <List.Dropdown.Item title="Antonyms" value="antonyms" />
          <List.Dropdown.Item title="Sounds Like" value="sounds-like" />
          <List.Dropdown.Item title="Rhymes" value="rhymes" />
        </List.Dropdown>
      }
    >
      {trimmed.length === 0 ? (
        <List.Section title="Quick Examples" subtitle="Select a word or start typing above">
          {STARTER_WORDS.map((word) => (
            <List.Item
              key={word}
              id={`starter-${word}`}
              icon={{ source: Icon.Text, tintColor: modeInfo.color }}
              title={word}
              subtitle={`Look up ${modeInfo.label.toLowerCase()} for "${word}"`}
              actions={
                <ActionPanel>
                  <Action title={`Look Up "${word}"`} icon={Icon.MagnifyingGlass} onAction={() => setQuery(word)} />
                  <Action.CopyToClipboard title="Copy Word" content={word} />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : words.length > 0 ? (
        <List.Section title={`${modeInfo.label} for "${trimmed}"`} subtitle={`${words.length} matches`}>
          {words.map((item, idx) => {
            const posTags = (item.tags || []).filter((t) => POS_LABELS[t]).slice(0, 2);
            const firstDef = formatDef(item.defs?.[0]);
            const accessories: List.Item.Accessory[] = [];
            if (mode === "rhymes" && item.numSyllables) {
              accessories.push({ text: `${item.numSyllables} syl` });
            }
            for (const tag of posTags) {
              accessories.push({
                tag: { value: POS_LABELS[tag].label, color: POS_LABELS[tag].color },
              });
            }

            return (
              <List.Item
                key={`${item.word}-${idx}`}
                id={`${item.word}-${idx}`}
                icon={{ source: Icon.Text, tintColor: modeInfo.color }}
                title={item.word}
                subtitle={firstDef || undefined}
                accessories={accessories}
                actions={
                  <ActionPanel>
                    <Action.Paste title={`Paste "${item.word}"`} content={item.word} />
                    <Action.CopyToClipboard
                      title={`Copy "${item.word}"`}
                      content={item.word}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action
                      title={`Look Up "${item.word}"`}
                      icon={Icon.MagnifyingGlass}
                      shortcut={{ modifiers: ["cmd"], key: "l" }}
                      onAction={() => setQuery(item.word)}
                    />
                    {firstDef && (
                      <Action.CopyToClipboard
                        title="Copy Word & Definition"
                        content={`${item.word}: ${firstDef}`}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                    )}
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.Book}
          title={isLoading ? `Finding ${modeInfo.label.toLowerCase()}...` : `No ${modeInfo.label} Found`}
          description={`No ${modeInfo.label.toLowerCase()} returned for "${trimmed}". Try another word or switch lookup mode.`}
        />
      )}
    </List>
  );
}
