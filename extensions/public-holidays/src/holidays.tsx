import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  LocalStorage,
  Toast,
  getPreferenceValues,
  showToast,
} from "@hocus/api";

interface Preferences {
  defaultCountry?: string;
}

interface HolidayEntry {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
  fixed: boolean;
  global: boolean;
  counties: string[] | null;
  types: string[];
}

interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

const COUNTRY_STORAGE_KEY = "public_holidays_country_v1";

const COUNTRIES: CountryOption[] = [
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "BE", name: "Belgium", flag: "🇧🇪" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "AT", name: "Austria", flag: "🇦🇹" },
  { code: "SE", name: "Sweden", flag: "🇸🇪" },
  { code: "NO", name: "Norway", flag: "🇳🇴" },
  { code: "DK", name: "Denmark", flag: "🇩🇰" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "IS", name: "Iceland", flag: "🇮🇸" },
  { code: "IE", name: "Ireland", flag: "🇮🇪" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "PL", name: "Poland", flag: "🇵🇱" },
  { code: "CZ", name: "Czechia", flag: "🇨🇿" },
  { code: "SK", name: "Slovakia", flag: "🇸🇰" },
  { code: "HU", name: "Hungary", flag: "🇭🇺" },
  { code: "RO", name: "Romania", flag: "🇷🇴" },
  { code: "GR", name: "Greece", flag: "🇬🇷" },
  { code: "HR", name: "Croatia", flag: "🇭🇷" },
  { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
  { code: "UA", name: "Ukraine", flag: "🇺🇦" },
  { code: "TR", name: "Turkey", flag: "🇹🇷" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "KR", name: "South Korea", flag: "🇰🇷" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
  { code: "HK", name: "Hong Kong", flag: "🇭🇰" },
  { code: "CN", name: "China", flag: "🇨🇳" },
  { code: "ID", name: "Indonesia", flag: "🇮🇩" },
  { code: "PH", name: "Philippines", flag: "🇵🇭" },
  { code: "VN", name: "Vietnam", flag: "🇻🇳" },
  { code: "BR", name: "Brazil", flag: "🇧🇷" },
  { code: "MX", name: "Mexico", flag: "🇲🇽" },
  { code: "AR", name: "Argentina", flag: "🇦🇷" },
  { code: "CL", name: "Chile", flag: "🇨🇱" },
  { code: "CO", name: "Colombia", flag: "🇨🇴" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦" },
  { code: "MA", name: "Morocco", flag: "🇲🇦" },
];

function getTodayUtcMidnight(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function getDaysUntil(isoDate: string, todayMs: number): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const targetMs = Date.UTC(y, m - 1, d);
  return Math.round((targetMs - todayMs) / 86_400_000);
}

function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  try {
    return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return isoDate;
  }
}

function formatCountdown(days: number): { text: string; color: Color } {
  if (days === 0) return { text: "Today!", color: Color.Green };
  if (days === 1) return { text: "Tomorrow", color: Color.Green };
  if (days > 1 && days <= 14) return { text: `In ${days} days`, color: Color.Orange };
  if (days > 14) return { text: `In ${days} days`, color: Color.Blue };
  if (days === -1) return { text: "Yesterday", color: Color.SecondaryText };
  return { text: `${Math.abs(days)}d ago`, color: Color.SecondaryText };
}

export default function PublicHolidays() {
  const prefs = getPreferenceValues<Preferences>();
  const prefCode = (prefs.defaultCountry || "US").trim().toUpperCase();
  const initialCountry = COUNTRIES.some((c) => c.code === prefCode) ? prefCode : "US";

  const currentYear = new Date().getFullYear();
  const [country, setCountry] = useState(initialCountry);
  const [year, setYear] = useState(currentYear);
  const [holidays, setHolidays] = useState<HolidayEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await LocalStorage.getItem<string>(COUNTRY_STORAGE_KEY);
        if (stored && active && COUNTRIES.some((c) => c.code === stored)) {
          setCountry(stored);
        }
      } catch {
        // Keep initial
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchHolidays = useCallback(async (targetYear: number, targetCountry: string) => {
    setIsLoading(true);
    try {
      const url = `https://date.nager.at/api/v3/PublicHolidays/${targetYear}/${encodeURIComponent(targetCountry)}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Nager.Date API HTTP ${res.status}`);
      }
      const data = (await res.json()) as HolidayEntry[];
      setHolidays(Array.isArray(data) ? data : []);
    } catch (err) {
      setHolidays([]);
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Load Holidays",
        message: err instanceof Error ? err.message : "Check your network connection.",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHolidays(year, country);
  }, [year, country, fetchHolidays]);

  const handleCountryChange = (next: string) => {
    setCountry(next);
    void LocalStorage.setItem(COUNTRY_STORAGE_KEY, next).catch(() => {});
  };

  const todayMs = useMemo(() => getTodayUtcMidnight(), []);
  const countryObj = COUNTRIES.find((c) => c.code === country) || COUNTRIES[0];

  const { upcoming, past } = useMemo(() => {
    const up: HolidayEntry[] = [];
    const old: HolidayEntry[] = [];
    for (const h of holidays) {
      if (getDaysUntil(h.date, todayMs) >= 0) up.push(h);
      else old.push(h);
    }
    return { upcoming: up, past: old };
  }, [holidays, todayMs]);

  const markdownUpcoming = useMemo(
    () =>
      upcoming
        .map((h) => `- **${h.date}**: ${h.name}${h.localName && h.localName !== h.name ? ` (${h.localName})` : ""}`)
        .join("\n"),
    [upcoming],
  );

  const renderHoliday = (h: HolidayEntry, idx: number) => {
    const days = getDaysUntil(h.date, todayMs);
    const countdown = formatCountdown(days);
    const readable = formatReadableDate(h.date);
    const showLocal = h.localName && h.localName !== h.name;
    const summary = `${h.name} (${countryObj.name}): ${readable}`;
    const scopeLabel = h.global ? "National" : h.counties?.length ? `Regional (${h.counties.length})` : "Regional";

    return (
      <List.Item
        key={`${h.date}-${h.name}-${idx}`}
        id={`${h.date}-${idx}`}
        icon={{ source: Icon.Calendar, tintColor: days >= 0 ? Color.Red : Color.SecondaryText }}
        title={h.name}
        subtitle={showLocal ? `${h.localName} · ${readable}` : readable}
        keywords={[h.date, h.localName, readable, scopeLabel, countryObj.name]}
        accessories={[
          { text: scopeLabel },
          { tag: { value: countdown.text, color: countdown.color } },
        ]}
        actions={
          <ActionPanel>
            <Action.CopyToClipboard
              title={`Copy Date (${h.date})`}
              content={h.date}
              shortcut={{ modifiers: ["cmd"], key: "c" }}
            />
            <Action.CopyToClipboard
              title="Copy Holiday Summary"
              content={summary}
              shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
            />
            {markdownUpcoming && (
              <Action.CopyToClipboard title="Copy All Upcoming as Markdown" content={markdownUpcoming} />
            )}
            <Action
              title={year === currentYear ? `View ${currentYear + 1} Holidays` : `View ${currentYear} Holidays`}
              icon={Icon.Calendar}
              shortcut={{ modifiers: ["cmd"], key: "y" }}
              onAction={() => setYear((y) => (y === currentYear ? currentYear + 1 : currentYear))}
            />
            <Action
              title="Refresh"
              icon={Icon.ArrowClockwise}
              shortcut={{ modifiers: ["cmd"], key: "r" }}
              onAction={() => fetchHolidays(year, country)}
            />
          </ActionPanel>
        }
      />
    );
  };

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder={`Search ${year} public holidays in ${countryObj.name}...`}
      searchBarAccessory={
        <List.Dropdown tooltip="Select Country" value={country} onChange={handleCountryChange}>
          {COUNTRIES.map((c) => (
            <List.Dropdown.Item key={c.code} title={`${c.flag} ${c.name} (${c.code})`} value={c.code} />
          ))}
        </List.Dropdown>
      }
    >
      {upcoming.length > 0 && (
        <List.Section
          title={`Upcoming: ${countryObj.flag} ${countryObj.name} (${year})`}
          subtitle={`${upcoming.length} remaining`}
        >
          {upcoming.map(renderHoliday)}
        </List.Section>
      )}
      {past.length > 0 && (
        <List.Section title={`Earlier in ${year}`} subtitle={`${past.length} past`}>
          {past.map(renderHoliday)}
        </List.Section>
      )}
      {!isLoading && holidays.length === 0 && (
        <List.EmptyView
          icon={Icon.Calendar}
          title="No Public Holidays Loaded"
          description={`Unable to fetch ${year} holidays for ${countryObj.name}.`}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={() => fetchHolidays(year, country)} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
