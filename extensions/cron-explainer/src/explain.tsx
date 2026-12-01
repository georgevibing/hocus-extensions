import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";

interface CronPreset {
  expression: string;
  label: string;
  category: string;
  keywords: string[];
}

interface ParsedCron {
  valid: boolean;
  normalized: string;
  error?: string;
  summary: string;
  fields?: {
    minute: string;
    hour: string;
    dayOfMonth: string;
    month: string;
    dayOfWeek: string;
  };
  nextRuns: string[];
}

const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const ALIASES: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const CRON_PRESETS: CronPreset[] = [
  { expression: "* * * * *", label: "Every minute", category: "Frequent", keywords: ["minute", "always", "heartbeat"] },
  { expression: "*/2 * * * *", label: "Every 2 minutes", category: "Frequent", keywords: ["2min", "polling"] },
  { expression: "*/5 * * * *", label: "Every 5 minutes", category: "Frequent", keywords: ["5min", "healthcheck", "metrics"] },
  { expression: "*/10 * * * *", label: "Every 10 minutes", category: "Frequent", keywords: ["10min", "sync"] },
  { expression: "*/15 * * * *", label: "Every 15 minutes", category: "Frequent", keywords: ["15min", "quarter-hour"] },
  { expression: "*/30 * * * *", label: "Every 30 minutes", category: "Frequent", keywords: ["half-hour", "30min"] },
  { expression: "0 * * * *", label: "Every hour (at :00)", category: "Hourly", keywords: ["hourly", "top of hour"] },
  { expression: "30 * * * *", label: "Every hour at :30", category: "Hourly", keywords: ["hourly", "half-past"] },
  { expression: "0 */2 * * *", label: "Every 2 hours", category: "Hourly", keywords: ["2h", "bi-hourly"] },
  { expression: "0 */4 * * *", label: "Every 4 hours", category: "Hourly", keywords: ["4h", "backup"] },
  { expression: "0 */6 * * *", label: "Every 6 hours", category: "Hourly", keywords: ["6h", "four times a day"] },
  { expression: "0 */12 * * *", label: "Every 12 hours (midnight & noon)", category: "Hourly", keywords: ["12h", "twice daily"] },
  { expression: "0 0 * * *", label: "Daily at midnight (00:00)", category: "Daily", keywords: ["daily", "midnight", "nightly"] },
  { expression: "0 2 * * *", label: "Daily at 02:00 AM", category: "Daily", keywords: ["daily", "backup", "night"] },
  { expression: "0 6 * * *", label: "Daily at 06:00 AM", category: "Daily", keywords: ["daily", "morning"] },
  { expression: "0 9 * * *", label: "Daily at 09:00 AM", category: "Daily", keywords: ["daily", "morning", "digest"] },
  { expression: "0 12 * * *", label: "Daily at noon (12:00)", category: "Daily", keywords: ["daily", "noon", "midday"] },
  { expression: "0 18 * * *", label: "Daily at 06:00 PM", category: "Daily", keywords: ["daily", "evening", "eod"] },
  { expression: "0 9 * * 1-5", label: "Weekdays at 09:00 AM", category: "Workdays & Weekly", keywords: ["weekday", "standup", "mon-fri"] },
  { expression: "0 17 * * 1-5", label: "Weekdays at 05:00 PM", category: "Workdays & Weekly", keywords: ["weekday", "eod", "mon-fri"] },
  { expression: "*/15 9-17 * * 1-5", label: "Every 15 min during business hours (Mon–Fri)", category: "Workdays & Weekly", keywords: ["business", "office", "weekday"] },
  { expression: "0 8 * * 1", label: "Every Monday at 08:00 AM", category: "Workdays & Weekly", keywords: ["monday", "weekly", "report"] },
  { expression: "0 16 * * 5", label: "Every Friday at 04:00 PM", category: "Workdays & Weekly", keywords: ["friday", "weekly", "summary"] },
  { expression: "0 0 * * 0", label: "Every Sunday at midnight", category: "Workdays & Weekly", keywords: ["sunday", "weekly"] },
  { expression: "0 3 * * 6", label: "Every Saturday at 03:00 AM", category: "Workdays & Weekly", keywords: ["saturday", "weekend", "maintenance"] },
  { expression: "0 0 1 * *", label: "First day of every month at midnight", category: "Monthly & Yearly", keywords: ["monthly", "billing", "invoice"] },
  { expression: "0 0 15 * *", label: "15th of every month at midnight", category: "Monthly & Yearly", keywords: ["monthly", "mid-month"] },
  { expression: "0 0 1 1,4,7,10 *", label: "Quarterly (Jan, Apr, Jul, Oct 1st)", category: "Monthly & Yearly", keywords: ["quarterly", "q1", "q2"] },
  { expression: "0 0 1 1 *", label: "Yearly on Jan 1st at midnight", category: "Monthly & Yearly", keywords: ["yearly", "annual", "new year"] },
];

function replaceNamedTokens(field: string, names: string[], offset: number): string {
  let out = field.toUpperCase();
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    if (!name) continue;
    out = out.replace(new RegExp(`\\b${name.toUpperCase()}\\b`, "g"), String(i + offset));
  }
  return out;
}

function parseCronField(
  raw: string,
  min: number,
  max: number,
  isDow = false,
): { values: Set<number> } | { error: string } {
  const values = new Set<number>();
  const parts = raw.split(",");
  for (const part of parts) {
    const seg = part.trim();
    if (!seg) return { error: `Empty segment in "${raw}"` };

    const [rangePart, stepPart] = seg.split("/");
    if (seg.split("/").length > 2) return { error: `Too many "/" in "${seg}"` };

    const step = stepPart !== undefined ? Number(stepPart) : 1;
    if (!Number.isInteger(step) || step < 1) {
      return { error: `Invalid step "${stepPart}" in "${seg}"` };
    }

    let start = min;
    let end = max;

    if (rangePart === "*") {
      start = min;
      end = max;
    } else if (rangePart.includes("-")) {
      const [aStr, bStr] = rangePart.split("-");
      const a = Number(aStr);
      const b = Number(bStr);
      if (!Number.isInteger(a) || !Number.isInteger(b)) {
        return { error: `Invalid range "${rangePart}"` };
      }
      start = a;
      end = b;
    } else {
      const n = Number(rangePart);
      if (!Number.isInteger(n)) {
        return { error: `Invalid value "${rangePart}"` };
      }
      start = n;
      end = stepPart !== undefined ? max : n;
    }

    const maxAllowed = isDow ? 7 : max;
    if (start < min || end > maxAllowed || start > end) {
      return { error: `Value out of bounds (${min}–${maxAllowed}) in "${seg}"` };
    }

    for (let v = start; v <= end; v += step) {
      values.add(isDow && v === 7 ? 0 : v);
    }
  }

  return { values };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function describeField(raw: string, kind: "minute" | "hour" | "dom" | "month" | "dow"): string {
  if (raw === "*") {
    switch (kind) {
      case "minute": return "Every minute";
      case "hour": return "Every hour";
      case "dom": return "Every day of month";
      case "month": return "Every month";
      case "dow": return "Every day of week";
    }
  }
  if (raw.startsWith("*/")) {
    const n = raw.slice(2);
    const unit =
      kind === "minute" ? "minutes" : kind === "hour" ? "hours" : kind === "dom" ? "days" : kind === "month" ? "months" : "weekdays";
    return `Every ${n} ${unit}`;
  }
  if (kind === "dow") {
    return raw
      .split(",")
      .map((part) =>
        part
          .split("-")
          .map((x) => {
            const num = Number(x);
            return Number.isInteger(num) ? (DAY_NAMES[num % 7] ?? x) : x;
          })
          .join("–"),
      )
      .join(", ");
  }
  if (kind === "month") {
    return raw
      .split(",")
      .map((part) =>
        part
          .split("-")
          .map((x) => {
            const num = Number(x);
            return Number.isInteger(num) ? (MONTH_NAMES[num] ?? x) : x;
          })
          .join("–"),
      )
      .join(", ");
  }
  return raw;
}

function buildHumanSummary(m: string, h: string, dom: string, mon: string, dow: string): string {
  const parts: string[] = [];

  if (m === "*" && h === "*") {
    parts.push("Every minute");
  } else if (m.startsWith("*/") && h === "*") {
    parts.push(`Every ${m.slice(2)} minutes`);
  } else if (m.startsWith("*/") && h !== "*") {
    parts.push(`Every ${m.slice(2)} minutes past hour ${h}`);
  } else if (m === "0" && h === "*") {
    parts.push("Every hour at :00");
  } else if (/^\d+$/.test(m) && h === "*") {
    parts.push(`Every hour at :${pad2(Number(m))}`);
  } else if (m === "0" && h.startsWith("*/")) {
    parts.push(`Every ${h.slice(2)} hours`);
  } else if (/^\d+$/.test(m) && /^\d+$/.test(h)) {
    parts.push(`At ${pad2(Number(h))}:${pad2(Number(m))}`);
  } else {
    parts.push(`At minute ${m} of hour ${h}`);
  }

  if (dom !== "*") {
    parts.push(`on day ${dom} of the month`);
  }
  if (mon !== "*") {
    parts.push(`in ${describeField(mon, "month")}`);
  }
  if (dow !== "*") {
    if (dow === "1-5") parts.push("Monday through Friday");
    else if (dow === "0,6" || dow === "6,0") parts.push("on weekends");
    else parts.push(`on ${describeField(dow, "dow")}`);
  }

  return parts.join(", ");
}

function computeNextRuns(
  mins: Set<number>,
  hours: Set<number>,
  doms: Set<number>,
  months: Set<number>,
  dows: Set<number>,
  domWildcard: boolean,
  dowWildcard: boolean,
  count = 5,
): string[] {
  const results: string[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxIterations = 60 * 24 * 366;
  for (let i = 0; i < maxIterations && results.length < count; i++) {
    const mon = cursor.getMonth() + 1;
    if (!months.has(mon)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    const domMatch = doms.has(cursor.getDate());
    const dowMatch = dows.has(cursor.getDay());
    const dayMatches =
      domWildcard && dowWildcard
        ? true
        : domWildcard
          ? dowMatch
          : dowWildcard
            ? domMatch
            : domMatch || dowMatch;

    if (!dayMatches) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }

    if (!hours.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }

    if (mins.has(cursor.getMinutes())) {
      const y = cursor.getFullYear();
      const mo = pad2(mon);
      const d = pad2(cursor.getDate());
      const hh = pad2(cursor.getHours());
      const mm = pad2(cursor.getMinutes());
      const wd = DAY_NAMES[cursor.getDay()];
      results.push(`${wd}, ${y}-${mo}-${d} ${hh}:${mm}`);
    }

    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  return results;
}

function parseCron(rawInput: string): ParsedCron {
  const trimmed = rawInput.trim();
  const expanded = ALIASES[trimmed.toLowerCase()] ?? trimmed;
  const tokens = expanded.split(/\s+/).filter(Boolean);
  if (tokens.length !== 5) {
    return {
      valid: false,
      normalized: expanded,
      error: `Expected 5 fields (min hour dom month dow), got ${tokens.length}.`,
      summary: "Invalid cron expression",
      nextRuns: [],
    };
  }

  const [mRaw, hRaw, domRaw, monRawOrig, dowRawOrig] = tokens;
  const monRaw = replaceNamedTokens(monRawOrig, MONTH_NAMES, 0);
  const dowRaw = replaceNamedTokens(dowRawOrig, DAY_NAMES, 0);

  const mParsed = parseCronField(mRaw, 0, 59);
  if ("error" in mParsed) return { valid: false, normalized: expanded, error: `Minute: ${mParsed.error}`, summary: "Invalid minute field", nextRuns: [] };

  const hParsed = parseCronField(hRaw, 0, 23);
  if ("error" in hParsed) return { valid: false, normalized: expanded, error: `Hour: ${hParsed.error}`, summary: "Invalid hour field", nextRuns: [] };

  const domParsed = parseCronField(domRaw, 1, 31);
  if ("error" in domParsed) return { valid: false, normalized: expanded, error: `Day of Month: ${domParsed.error}`, summary: "Invalid day-of-month field", nextRuns: [] };

  const monParsed = parseCronField(monRaw, 1, 12);
  if ("error" in monParsed) return { valid: false, normalized: expanded, error: `Month: ${monParsed.error}`, summary: "Invalid month field", nextRuns: [] };

  const dowParsed = parseCronField(dowRaw, 0, 6, true);
  if ("error" in dowParsed) return { valid: false, normalized: expanded, error: `Day of Week: ${dowParsed.error}`, summary: "Invalid day-of-week field", nextRuns: [] };

  const summary = buildHumanSummary(mRaw, hRaw, domRaw, monRaw, dowRaw);
  const nextRuns = computeNextRuns(
    mParsed.values,
    hParsed.values,
    domParsed.values,
    monParsed.values,
    dowParsed.values,
    domRaw === "*",
    dowRaw === "*",
    5,
  );

  return {
    valid: true,
    normalized: expanded,
    summary,
    fields: {
      minute: describeField(mRaw, "minute"),
      hour: describeField(hRaw, "hour"),
      dayOfMonth: describeField(domRaw, "dom"),
      month: describeField(monRaw, "month"),
      dayOfWeek: describeField(dowRaw, "dow"),
    },
    nextRuns,
  };
}

function buildDetailMarkdown(expression: string, parsed: ParsedCron): string {
  if (!parsed.valid) {
    return `# Invalid Cron Expression\n\n\`${expression}\`\n\n**Error:** ${parsed.error}\n\nFormat: \`minute hour day-of-month month day-of-week\` (e.g. \`*/15 9-17 * * 1-5\`).`;
  }

  const runs =
    parsed.nextRuns.length > 0
      ? parsed.nextRuns.map((r, i) => `${i + 1}. \`${r}\``).join("\n")
      : "_No runs within the next 12 months._";

  return [
    `# ${parsed.summary}`,
    "",
    "```cron",
    parsed.normalized,
    "```",
    "",
    "## Field Breakdown",
    `| Field | Value | Meaning |`,
    `| --- | --- | --- |`,
    `| Minute | \`${parsed.normalized.split(" ")[0]}\` | ${parsed.fields?.minute} |`,
    `| Hour | \`${parsed.normalized.split(" ")[1]}\` | ${parsed.fields?.hour} |`,
    `| Day of Month | \`${parsed.normalized.split(" ")[2]}\` | ${parsed.fields?.dayOfMonth} |`,
    `| Month | \`${parsed.normalized.split(" ")[3]}\` | ${parsed.fields?.month} |`,
    `| Day of Week | \`${parsed.normalized.split(" ")[4]}\` | ${parsed.fields?.dayOfWeek} |`,
    "",
    "## Next 5 Scheduled Runs (Local Time)",
    runs,
  ].join("\n");
}

function looksLikeCronInput(input: string): boolean {
  const t = input.trim();
  if (!t) return false;
  if (t.startsWith("@")) return true;
  return t.split(/\s+/).length === 5 && /^[\d*,\-/a-zA-Z\s]+$/.test(t);
}

export default function Command() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();

  const customParsed = useMemo(() => {
    if (!looksLikeCronInput(trimmed)) return null;
    return parseCron(trimmed);
  }, [trimmed]);

  const filteredPresets = useMemo(() => {
    if (!trimmed) return CRON_PRESETS;
    const q = trimmed.toLowerCase();
    return CRON_PRESETS.filter((p) => {
      const hay = `${p.expression} ${p.label} ${p.category} ${p.keywords.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [trimmed]);

  return (
    <List
      isShowingDetail
      filtering={false}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Type any 5-field cron (e.g. */15 9-17 * * 1-5) or search presets..."
    >
      {customParsed ? (
        <List.Section title="Live Cron Explanation">
          <List.Item
            id="custom-cron"
            icon={{
              source: customParsed.valid ? Icon.Clock : Icon.ExclamationMark,
              tintColor: customParsed.valid ? Color.Green : Color.Red,
            }}
            title={customParsed.valid ? customParsed.summary : "Invalid Cron Expression"}
            subtitle={customParsed.normalized}
            detail={
              <List.Item.Detail
                markdown={buildDetailMarkdown(trimmed, customParsed)}
                metadata={
                  customParsed.valid ? (
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="Expression" text={customParsed.normalized} />
                      <List.Item.Detail.Metadata.Label
                        title="Next Run"
                        text={customParsed.nextRuns[0] ?? "None"}
                      />
                    </List.Item.Detail.Metadata>
                  ) : undefined
                }
              />
            }
            actions={
              <ActionPanel>
                <Action.CopyToClipboard
                  title="Copy Cron Expression"
                  content={customParsed.normalized}
                />
                <Action.CopyToClipboard
                  title="Copy Human Explanation"
                  content={customParsed.summary}
                />
                <Action.CopyToClipboard
                  title="Copy Crontab Line"
                  content={`${customParsed.normalized} /path/to/command`}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      <List.Section title="Common Cron Presets" subtitle={`${filteredPresets.length}`}>
        {filteredPresets.map((preset) => {
          const parsed = parseCron(preset.expression);
          return (
            <List.Item
              key={preset.expression}
              id={preset.expression}
              icon={{ source: Icon.Clock, tintColor: Color.Blue }}
              title={preset.label}
              subtitle={preset.expression}
              detail={
                <List.Item.Detail
                  markdown={buildDetailMarkdown(preset.expression, parsed)}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="Category" text={preset.category} />
                      <List.Item.Detail.Metadata.Label title="Expression" text={preset.expression} />
                      <List.Item.Detail.Metadata.Label
                        title="Next Run"
                        text={parsed.nextRuns[0] ?? "N/A"}
                      />
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <Action.CopyToClipboard
                    title="Copy Cron Expression"
                    content={preset.expression}
                  />
                  <Action.CopyToClipboard
                    title="Copy Crontab Line"
                    content={`${preset.expression} /path/to/command`}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Description"
                    content={preset.label}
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
