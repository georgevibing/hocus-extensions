import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Detail, Form, Icon, useNavigation } from "@hocus/api";

export interface RegexMatchResult {
  index: number;
  value: string;
  groups: string[];
  namedGroups: Record<string, string>;
}

export interface RegexEvalResult {
  valid: boolean;
  error?: string;
  matches: RegexMatchResult[];
  truncated: boolean;
}

const VALID_FLAGS = new Set(["d", "g", "i", "m", "s", "u", "v", "y"]);
const MAX_MATCHES = 200;

export function evaluateRegex(
  pattern: string,
  rawFlags: string,
  sampleText: string,
): RegexEvalResult {
  if (!pattern) {
    return { valid: true, matches: [], truncated: false };
  }

  const dedupedFlags = Array.from(new Set(rawFlags.trim().split(""))).join("");
  for (const ch of dedupedFlags) {
    if (!VALID_FLAGS.has(ch)) {
      return {
        valid: false,
        error: `Unsupported regex flag "${ch}" (allowed: g, i, m, s, u, y, d, v)`,
        matches: [],
        truncated: false,
      };
    }
  }

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, dedupedFlags);
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : String(err),
      matches: [],
      truncated: false,
    };
  }

  const matches: RegexMatchResult[] = [];
  let truncated = false;

  if (regex.global || regex.sticky) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(sampleText)) !== null) {
      matches.push({
        index: m.index,
        value: m[0],
        groups: m.slice(1).map((g) => (g === undefined ? "" : g)),
        namedGroups: m.groups ? { ...m.groups } : {},
      });
      if (m[0].length === 0) {
        regex.lastIndex += 1;
      }
      if (matches.length >= MAX_MATCHES) {
        truncated = true;
        break;
      }
    }
  } else {
    const m = regex.exec(sampleText);
    if (m) {
      matches.push({
        index: m.index,
        value: m[0],
        groups: m.slice(1).map((g) => (g === undefined ? "" : g)),
        namedGroups: m.groups ? { ...m.groups } : {},
      });
    }
  }

  return { valid: true, matches, truncated };
}

function MatchReportDetail({
  pattern,
  flags,
  sampleText,
  result,
}: {
  pattern: string;
  flags: string;
  sampleText: string;
  result: RegexEvalResult;
}) {
  const literal = `/${pattern}/${flags}`;
  const rows = result.matches
    .map((m, idx) => {
      const escapedVal = m.value.replace(/`/g, "\\`").replace(/\n/g, "\\n");
      const groupStr =
        m.groups.length > 0
          ? m.groups.map((g, gi) => `$${gi + 1}=\`${g.replace(/`/g, "\\`")}\``).join(", ")
          : ", ";
      return `| ${idx + 1} | ${m.index} | \`${escapedVal}\` | ${groupStr} |`;
    })
    .join("\n");

  const markdown = [
    `# Regex Match Report`,
    "",
    `Pattern: \`${literal}\``,
    "",
    result.matches.length > 0
      ? `Found **${result.matches.length}** match${result.matches.length === 1 ? "" : "es"}${result.truncated ? ` (capped at ${MAX_MATCHES})` : ""}.`
      : "No matches found in the provided sample text.",
    "",
    ...(result.matches.length > 0
      ? [
          "| # | Index | Match | Capture Groups |",
          "| --- | --- | --- | --- |",
          rows,
        ]
      : []),
    "",
    "## Sample Input",
    "```text",
    sampleText,
    "```",
  ].join("\n");

  return (
    <Detail
      navigationTitle={`Matches (${result.matches.length})`}
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Pattern" text={literal} />
          <Detail.Metadata.Label
            title="Matches"
            text={{
              value: String(result.matches.length),
              color: result.matches.length > 0 ? Color.Green : Color.Orange,
            }}
          />
          <Detail.Metadata.Label title="Flags" text={flags || "(none)"} />
          <Detail.Metadata.Label title="Input Length" text={`${sampleText.length} chars`} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Regex Literal" content={literal} />
          <Action.CopyToClipboard
            title="Copy Matches (One per Line)"
            content={result.matches.map((m) => m.value).join("\n")}
          />
          <Action.CopyToClipboard
            title="Copy Matches JSON"
            content={JSON.stringify(result.matches, null, 2)}
          />
        </ActionPanel>
      }
    />
  );
}

export function RegexTesterView({
  initialPattern = "([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})",
  initialFlags = "g",
  initialSample = "Contact alice@example.com or support@hocus.dev for details.",
}: {
  initialPattern?: string;
  initialFlags?: string;
  initialSample?: string;
}) {
  const { push } = useNavigation();
  const [pattern, setPattern] = useState(initialPattern);
  const [flags, setFlags] = useState(initialFlags);
  const [sampleText, setSampleText] = useState(initialSample);

  const evalResult = useMemo(
    () => evaluateRegex(pattern, flags, sampleText),
    [pattern, flags, sampleText],
  );

  const summaryText = !pattern
    ? "Enter a regular expression pattern above to see live matches."
    : !evalResult.valid
      ? `Invalid regex: ${evalResult.error}`
      : evalResult.matches.length === 0
        ? "0 matches found."
        : `${evalResult.matches.length} match${evalResult.matches.length === 1 ? "" : "es"}: ${evalResult.matches
            .slice(0, 6)
            .map((m) => `"${m.value}"`)
            .join(", ")}${evalResult.matches.length > 6 ? " ..." : ""}`;

  return (
    <Form
      navigationTitle="Regex Tester"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Inspect Full Match Report"
            icon={Icon.MagnifyingGlass}
            onSubmit={() => {
              if (evalResult.valid) {
                push(
                  <MatchReportDetail
                    pattern={pattern}
                    flags={flags}
                    sampleText={sampleText}
                    result={evalResult}
                  />,
                );
              }
            }}
          />
          <Action.CopyToClipboard
            title="Copy Regex Pattern"
            content={pattern}
            shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
          />
          <Action.CopyToClipboard
            title="Copy JS Regex Literal"
            content={`/${pattern}/${flags}`}
          />
          {evalResult.valid && evalResult.matches.length > 0 ? (
            <Action.CopyToClipboard
              title="Copy Matched Values"
              content={evalResult.matches.map((m) => m.value).join("\n")}
            />
          ) : null}
        </ActionPanel>
      }
    >
      <Form.TextField
        id="pattern"
        title="Pattern"
        placeholder="e.g. \\b\\d{4}-\\d{2}-\\d{2}\\b"
        value={pattern}
        error={evalResult.valid ? undefined : evalResult.error}
        onChange={setPattern}
      />
      <Form.TextField
        id="flags"
        title="Flags"
        placeholder="gimsu"
        value={flags}
        onChange={setFlags}
        info="Common flags: g (global), i (ignore case), m (multiline), s (dotAll), u (unicode)"
      />
      <Form.TextArea
        id="sampleText"
        title="Sample Text"
        placeholder="Paste sample text to test against..."
        value={sampleText}
        onChange={setSampleText}
      />
      <Form.Separator />
      <Form.Description title="Live Matches" text={summaryText} />
    </Form>
  );
}

export default function Command() {
  return <RegexTesterView />;
}
