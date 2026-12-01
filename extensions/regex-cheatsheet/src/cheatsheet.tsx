import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { RegexTesterView } from "./tester";

interface RegexEntry {
  id: string;
  token: string;
  title: string;
  category:
    | "Ready-to-Use Patterns"
    | "Character Classes"
    | "Quantifiers"
    | "Anchors & Boundaries"
    | "Groups & Lookarounds"
    | "Flags";
  description: string;
  examplePattern: string;
  exampleFlags?: string;
  exampleSample: string;
  keywords: string[];
}

const REGEX_ENTRIES: RegexEntry[] = [
  // Ready-to-Use Patterns
  {
    id: "pat-email",
    token: "^[\\w.%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    title: "Email Address",
    category: "Ready-to-Use Patterns",
    description: "Matches standard email addresses with local part, domain, and TLD.",
    examplePattern: "[\\w.%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}",
    exampleFlags: "g",
    exampleSample: "alice@example.com, dev.team+alerts@hocus.dev, invalid@host",
    keywords: ["email", "mail", "address", "validation"],
  },
  {
    id: "pat-url",
    token: "https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[\\w\\-._~:/?#[\\]@!$&'()*+,;=]*",
    title: "HTTP / HTTPS URL",
    category: "Ready-to-Use Patterns",
    description: "Matches http:// and https:// URLs including paths, queries, and hashes.",
    examplePattern: "https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[\\w\\-._~:/?#[\\]@!$&'()*+,;=]*",
    exampleFlags: "g",
    exampleSample: "Docs at https://docs.hocus.dev/api?v=1#list and http://example.org/test",
    keywords: ["url", "http", "https", "link", "web"],
  },
  {
    id: "pat-uuid",
    token: "\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b",
    title: "UUID (v1–v5)",
    category: "Ready-to-Use Patterns",
    description: "Matches canonical 36-character hyphenated RFC 4122 UUIDs.",
    examplePattern: "\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b",
    exampleFlags: "gi",
    exampleSample: "id=550e8400-e29b-41d4-a716-446655440000 bad=12345",
    keywords: ["uuid", "guid", "rfc4122", "id"],
  },
  {
    id: "pat-semver",
    token: "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-([0-9A-Za-z.-]+))?(?:\\+([0-9A-Za-z.-]+))?$",
    title: "Semantic Version (SemVer 2.0)",
    category: "Ready-to-Use Patterns",
    description: "Validates MAJOR.MINOR.PATCH with optional prerelease and build metadata.",
    examplePattern: "\\b(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?\\b",
    exampleFlags: "g",
    exampleSample: "Releases: 1.0.0, 2.4.1-beta.1+exp.sha, v01.2.3",
    keywords: ["semver", "version", "release", "tag"],
  },
  {
    id: "pat-ipv4",
    token: "\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b",
    title: "IPv4 Address",
    category: "Ready-to-Use Patterns",
    description: "Matches valid dotted-quad IPv4 addresses (0.0.0.0 – 255.255.255.255).",
    examplePattern: "\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b",
    exampleFlags: "g",
    exampleSample: "Hosts: 100.64.0.12, 192.168.1.1, invalid 999.1.2.3",
    keywords: ["ipv4", "ip", "network", "address"],
  },
  {
    id: "pat-iso-date",
    token: "\\b\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])\\b",
    title: "ISO-8601 Date (YYYY-MM-DD)",
    category: "Ready-to-Use Patterns",
    description: "Matches calendar dates in YYYY-MM-DD format with valid month/day ranges.",
    examplePattern: "\\b\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])\\b",
    exampleFlags: "g",
    exampleSample: "Scheduled 2026-12-01 and 2027-02-28 (not 2026-13-45)",
    keywords: ["date", "iso", "iso8601", "calendar", "yyyy-mm-dd"],
  },
  {
    id: "pat-hex-color",
    token: "#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b",
    title: "Hex Color Code",
    category: "Ready-to-Use Patterns",
    description: "Matches 3-, 6-, or 8-digit CSS hexadecimal color codes.",
    examplePattern: "#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b",
    exampleFlags: "g",
    exampleSample: "Palette: #fff, #E8875A, #0f172acc",
    keywords: ["hex", "color", "css", "rgb"],
  },
  {
    id: "pat-slug",
    token: "^[a-z0-9]+(?:-[a-z0-9]+)*$",
    title: "URL Slug (kebab-case)",
    category: "Ready-to-Use Patterns",
    description: "Matches lowercase alphanumeric slugs separated by single hyphens.",
    examplePattern: "\\b[a-z0-9]+(?:-[a-z0-9]+)+\\b",
    exampleFlags: "g",
    exampleSample: "Slugs: aws-console, cron-explainer, Bad_Slug",
    keywords: ["slug", "kebab", "url", "id"],
  },
  {
    id: "pat-jwt",
    token: "\\beyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\b",
    title: "JSON Web Token (JWT)",
    category: "Ready-to-Use Patterns",
    description: "Matches 3-part base64url-encoded JWT tokens starting with eyJ.",
    examplePattern: "\\beyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\b",
    exampleFlags: "g",
    exampleSample: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.abc_123-XYZ",
    keywords: ["jwt", "token", "auth", "bearer"],
  },

  // Character Classes
  {
    id: "cc-dot",
    token: ".",
    title: "Any Character (except newline)",
    category: "Character Classes",
    description: "Matches any single character except line terminators (add `s` flag to include newlines).",
    examplePattern: "h.t",
    exampleFlags: "g",
    exampleSample: "hat hit hot h1t h-t",
    keywords: ["dot", "wildcard", "any", "char"],
  },
  {
    id: "cc-digit",
    token: "\\d / \\D",
    title: "Digit / Non-Digit",
    category: "Character Classes",
    description: "`\\d` matches `[0-9]`; `\\D` matches any non-digit character.",
    examplePattern: "\\d+",
    exampleFlags: "g",
    exampleSample: "Order #4021 shipped 3 items in 24h",
    keywords: ["digit", "number", "0-9"],
  },
  {
    id: "cc-word",
    token: "\\w / \\W",
    title: "Word / Non-Word Character",
    category: "Character Classes",
    description: "`\\w` matches `[A-Za-z0-9_]`; `\\W` matches everything else.",
    examplePattern: "\\w+",
    exampleFlags: "g",
    exampleSample: "hello_world! foo-bar 42",
    keywords: ["word", "alphanumeric", "identifier"],
  },
  {
    id: "cc-space",
    token: "\\s / \\S",
    title: "Whitespace / Non-Whitespace",
    category: "Character Classes",
    description: "`\\s` matches spaces, tabs, and newlines; `\\S` matches non-whitespace.",
    examplePattern: "\\S+",
    exampleFlags: "g",
    exampleSample: "one   two\tthree",
    keywords: ["whitespace", "space", "tab", "newline"],
  },
  {
    id: "cc-set",
    token: "[abc] / [^abc] / [a-z]",
    title: "Character Set & Negated Set",
    category: "Character Classes",
    description: "Matches any single character inside `[...]` or not inside `[^...]`.",
    examplePattern: "[aeiou]+",
    exampleFlags: "gi",
    exampleSample: "Beautiful quick brown fox",
    keywords: ["bracket", "set", "range", "negated"],
  },

  // Quantifiers
  {
    id: "q-star",
    token: "*",
    title: "0 or More (Greedy)",
    category: "Quantifiers",
    description: "Matches the preceding token 0 or more times as greedily as possible.",
    examplePattern: "ab*c",
    exampleFlags: "g",
    exampleSample: "ac abc abbc abbbc",
    keywords: ["star", "zero", "more", "repeat"],
  },
  {
    id: "q-plus",
    token: "+",
    title: "1 or More (Greedy)",
    category: "Quantifiers",
    description: "Matches the preceding token 1 or more times.",
    examplePattern: "\\d+",
    exampleFlags: "g",
    exampleSample: "v1 v23 v456",
    keywords: ["plus", "one", "more"],
  },
  {
    id: "q-opt",
    token: "?",
    title: "Optional (0 or 1) / Lazy Modifier",
    category: "Quantifiers",
    description: "Makes preceding token optional, or turns `*`, `+`, `{m,n}` into lazy (non-greedy).",
    examplePattern: "colou?r",
    exampleFlags: "g",
    exampleSample: "color and colour",
    keywords: ["optional", "question", "lazy", "non-greedy"],
  },
  {
    id: "q-range",
    token: "{n} / {n,} / {n,m}",
    title: "Exact or Bounded Repetition",
    category: "Quantifiers",
    description: "Matches exactly `n`, at least `n`, or between `n` and `m` occurrences.",
    examplePattern: "\\b\\d{3,4}\\b",
    exampleFlags: "g",
    exampleSample: "12 123 1234 12345",
    keywords: ["braces", "count", "repeat", "min", "max"],
  },

  // Anchors & Boundaries
  {
    id: "a-start-end",
    token: "^ / $",
    title: "Start & End of String / Line",
    category: "Anchors & Boundaries",
    description: "Asserts start (`^`) or end (`$`) of input (or each line with `m` flag).",
    examplePattern: "^\\w+",
    exampleFlags: "gm",
    exampleSample: "first line\nsecond line\nthird line",
    keywords: ["caret", "dollar", "start", "end", "line"],
  },
  {
    id: "a-boundary",
    token: "\\b / \\B",
    title: "Word Boundary / Non-Boundary",
    category: "Anchors & Boundaries",
    description: "`\\b` matches the zero-width position between a word and non-word character.",
    examplePattern: "\\bcat\\b",
    exampleFlags: "g",
    exampleSample: "cat scatter catalog cat.",
    keywords: ["boundary", "whole-word"],
  },

  // Groups & Lookarounds
  {
    id: "g-capture",
    token: "(...) / (?<name>...)",
    title: "Capturing & Named Groups",
    category: "Groups & Lookarounds",
    description: "Captures matched sub-expressions for extraction or backreferences (`\\1`, `$1`).",
    examplePattern: "(?<year>\\d{4})-(?<month>\\d{2})",
    exampleFlags: "g",
    exampleSample: "2026-12 and 2027-01",
    keywords: ["group", "capture", "named", "backreference"],
  },
  {
    id: "g-noncap",
    token: "(?:...)",
    title: "Non-Capturing Group",
    category: "Groups & Lookarounds",
    description: "Groups tokens for alternation or quantifiers without creating a capture slot.",
    examplePattern: "(?:http|https):\\/\\/\\S+",
    exampleFlags: "g",
    exampleSample: "http://a.dev https://b.dev ftp://c.dev",
    keywords: ["non-capturing", "group", "alternation"],
  },
  {
    id: "g-lookahead",
    token: "(?=...) / (?!...)",
    title: "Positive & Negative Lookahead",
    category: "Groups & Lookarounds",
    description: "Asserts what must (or must not) immediately follow without consuming characters.",
    examplePattern: "\\d+(?=px)",
    exampleFlags: "g",
    exampleSample: "width: 120px; height: 40rem; gap: 16px;",
    keywords: ["lookahead", "assertion", "positive", "negative"],
  },
  {
    id: "g-lookbehind",
    token: "(?<=...) / (?<!...)",
    title: "Positive & Negative Lookbehind",
    category: "Groups & Lookarounds",
    description: "Asserts what must (or must not) immediately precede the current position.",
    examplePattern: "(?<=\\$)\\d+(?:\\.\\d{2})?",
    exampleFlags: "g",
    exampleSample: "Items: $19.99, €25.00, $42",
    keywords: ["lookbehind", "assertion", "precede"],
  },

  // Flags
  {
    id: "f-flags",
    token: "g  i  m  s  u",
    title: "Common Regex Flags",
    category: "Flags",
    description: "`g` global, `i` case-insensitive, `m` multiline `^`/`$`, `s` dot matches `\\n`, `u` full Unicode.",
    examplePattern: "hocus",
    exampleFlags: "gi",
    exampleSample: "Hocus, hocus, HOCUS!",
    keywords: ["flags", "global", "case-insensitive", "multiline", "dotall", "unicode"],
  },
];

const CATEGORIES = [
  "All",
  "Ready-to-Use Patterns",
  "Character Classes",
  "Quantifiers",
  "Anchors & Boundaries",
  "Groups & Lookarounds",
  "Flags",
];

const CATEGORY_COLOR: Record<RegexEntry["category"], Color> = {
  "Ready-to-Use Patterns": Color.Green,
  "Character Classes": Color.Blue,
  Quantifiers: Color.Orange,
  "Anchors & Boundaries": Color.Purple,
  "Groups & Lookarounds": Color.Magenta,
  Flags: Color.Yellow,
};

export default function Command() {
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    if (category === "All") return REGEX_ENTRIES;
    return REGEX_ENTRIES.filter((item) => item.category === category);
  }, [category]);

  return (
    <List
      isShowingDetail
      searchBarPlaceholder="Search regex tokens or patterns (email, url, uuid, semver, lookahead)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Category" value={category} onChange={setCategory}>
          {CATEGORIES.map((cat) => (
            <List.Dropdown.Item key={cat} title={cat} value={cat} />
          ))}
        </List.Dropdown>
      }
    >
      <List.Section title={category} subtitle={`${filtered.length}`}>
        {filtered.map((entry) => {
          const color = CATEGORY_COLOR[entry.category];
          const markdown = [
            `# ${entry.title}`,
            "",
            "```regex",
            entry.token,
            "```",
            "",
            entry.description,
            "",
            "### Example",
            `- **Pattern:** \`/${entry.examplePattern}/${entry.exampleFlags ?? "g"}\``,
            `- **Sample:** \`${entry.exampleSample}\``,
          ].join("\n");

          return (
            <List.Item
              key={entry.id}
              id={entry.id}
              icon={{ source: Icon.Code, tintColor: color }}
              title={entry.title}
              subtitle={entry.token.length > 28 ? `${entry.token.slice(0, 28)}…` : entry.token}
              keywords={[entry.token, entry.category, entry.description, ...entry.keywords]}
              detail={
                <List.Item.Detail
                  markdown={markdown}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.TagList title="Category">
                        <List.Item.Detail.Metadata.TagList.Item
                          text={entry.category}
                          color={color}
                        />
                      </List.Item.Detail.Metadata.TagList>
                      <List.Item.Detail.Metadata.Label
                        title="Flags"
                        text={entry.exampleFlags ?? "g"}
                      />
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <Action.CopyToClipboard title="Copy Pattern / Token" content={entry.token} />
                  <Action.Push
                    title="Open in Regex Tester"
                    icon={Icon.MagnifyingGlass}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "t" }}
                    target={
                      <RegexTesterView
                        initialPattern={entry.examplePattern}
                        initialFlags={entry.exampleFlags ?? "g"}
                        initialSample={entry.exampleSample}
                      />
                    }
                  />
                  <Action.CopyToClipboard
                    title="Copy JavaScript RegExp"
                    content={`new RegExp(${JSON.stringify(entry.examplePattern)}, ${JSON.stringify(entry.exampleFlags ?? "g")})`}
                  />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}
