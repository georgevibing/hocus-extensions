import { useEffect, useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List, LocalStorage, Toast, showToast } from "@hocus/api";

interface CityZone {
  id: string;
  city: string;
  country: string;
  region: "Americas" | "Europe" | "Asia" | "Oceania" | "Africa & ME" | "UTC";
  timeZone: string;
  keywords: string[];
}

const PINNED_KEY = "world_clock_pinned_v1";
const DEFAULT_PINNED = ["new-york", "london", "tokyo", "utc"];

const CITIES: CityZone[] = [
  { id: "utc", city: "UTC", country: "Coordinated Universal Time", region: "UTC", timeZone: "UTC", keywords: ["gmt", "zulu", "universal"] },
  { id: "san-francisco", city: "San Francisco", country: "United States", region: "Americas", timeZone: "America/Los_Angeles", keywords: ["pst", "pdt", "california", "bay area"] },
  { id: "los-angeles", city: "Los Angeles", country: "United States", region: "Americas", timeZone: "America/Los_Angeles", keywords: ["la", "pst", "pdt"] },
  { id: "vancouver", city: "Vancouver", country: "Canada", region: "Americas", timeZone: "America/Vancouver", keywords: ["bc", "pacific"] },
  { id: "denver", city: "Denver", country: "United States", region: "Americas", timeZone: "America/Denver", keywords: ["mst", "mdt", "mountain"] },
  { id: "chicago", city: "Chicago", country: "United States", region: "Americas", timeZone: "America/Chicago", keywords: ["cst", "cdt", "central"] },
  { id: "mexico-city", city: "Mexico City", country: "Mexico", region: "Americas", timeZone: "America/Mexico_City", keywords: ["cdmx", "mexico"] },
  { id: "new-york", city: "New York", country: "United States", region: "Americas", timeZone: "America/New_York", keywords: ["nyc", "est", "edt", "eastern"] },
  { id: "toronto", city: "Toronto", country: "Canada", region: "Americas", timeZone: "America/Toronto", keywords: ["ontario", "eastern"] },
  { id: "bogota", city: "Bogotá", country: "Colombia", region: "Americas", timeZone: "America/Bogota", keywords: ["colombia", "cot"] },
  { id: "santiago", city: "Santiago", country: "Chile", region: "Americas", timeZone: "America/Santiago", keywords: ["chile"] },
  { id: "sao-paulo", city: "São Paulo", country: "Brazil", region: "Americas", timeZone: "America/Sao_Paulo", keywords: ["brazil", "brt"] },
  { id: "buenos-aires", city: "Buenos Aires", country: "Argentina", region: "Americas", timeZone: "America/Argentina/Buenos_Aires", keywords: ["argentina", "art"] },
  { id: "honolulu", city: "Honolulu", country: "United States", region: "Oceania", timeZone: "Pacific/Honolulu", keywords: ["hawaii", "hst"] },
  { id: "reykjavik", city: "Reykjavik", country: "Iceland", region: "Europe", timeZone: "Atlantic/Reykjavik", keywords: ["iceland", "gmt"] },
  { id: "london", city: "London", country: "United Kingdom", region: "Europe", timeZone: "Europe/London", keywords: ["uk", "gmt", "bst", "britain"] },
  { id: "dublin", city: "Dublin", country: "Ireland", region: "Europe", timeZone: "Europe/Dublin", keywords: ["ireland", "ist"] },
  { id: "lisbon", city: "Lisbon", country: "Portugal", region: "Europe", timeZone: "Europe/Lisbon", keywords: ["portugal", "wet"] },
  { id: "paris", city: "Paris", country: "France", region: "Europe", timeZone: "Europe/Paris", keywords: ["france", "cet", "cest"] },
  { id: "berlin", city: "Berlin", country: "Germany", region: "Europe", timeZone: "Europe/Berlin", keywords: ["germany", "cet", "cest"] },
  { id: "amsterdam", city: "Amsterdam", country: "Netherlands", region: "Europe", timeZone: "Europe/Amsterdam", keywords: ["netherlands", "holland", "cet"] },
  { id: "madrid", city: "Madrid", country: "Spain", region: "Europe", timeZone: "Europe/Madrid", keywords: ["spain", "cet"] },
  { id: "zurich", city: "Zurich", country: "Switzerland", region: "Europe", timeZone: "Europe/Zurich", keywords: ["switzerland", "cet"] },
  { id: "stockholm", city: "Stockholm", country: "Sweden", region: "Europe", timeZone: "Europe/Stockholm", keywords: ["sweden", "cet"] },
  { id: "warsaw", city: "Warsaw", country: "Poland", region: "Europe", timeZone: "Europe/Warsaw", keywords: ["poland", "cet"] },
  { id: "athens", city: "Athens", country: "Greece", region: "Europe", timeZone: "Europe/Athens", keywords: ["greece", "eet"] },
  { id: "istanbul", city: "Istanbul", country: "Turkey", region: "Europe", timeZone: "Europe/Istanbul", keywords: ["turkey", "trt"] },
  { id: "cairo", city: "Cairo", country: "Egypt", region: "Africa & ME", timeZone: "Africa/Cairo", keywords: ["egypt", "eet"] },
  { id: "lagos", city: "Lagos", country: "Nigeria", region: "Africa & ME", timeZone: "Africa/Lagos", keywords: ["nigeria", "wat"] },
  { id: "johannesburg", city: "Johannesburg", country: "South Africa", region: "Africa & ME", timeZone: "Africa/Johannesburg", keywords: ["south africa", "sast"] },
  { id: "riyadh", city: "Riyadh", country: "Saudi Arabia", region: "Africa & ME", timeZone: "Asia/Riyadh", keywords: ["saudi", "ast"] },
  { id: "dubai", city: "Dubai", country: "UAE", region: "Africa & ME", timeZone: "Asia/Dubai", keywords: ["uae", "gst"] },
  { id: "mumbai", city: "Mumbai", country: "India", region: "Asia", timeZone: "Asia/Kolkata", keywords: ["india", "ist", "bengaluru", "delhi"] },
  { id: "bangkok", city: "Bangkok", country: "Thailand", region: "Asia", timeZone: "Asia/Bangkok", keywords: ["thailand", "ict"] },
  { id: "singapore", city: "Singapore", country: "Singapore", region: "Asia", timeZone: "Asia/Singapore", keywords: ["sgt", "sg"] },
  { id: "hong-kong", city: "Hong Kong", country: "Hong Kong", region: "Asia", timeZone: "Asia/Hong_Kong", keywords: ["hkt", "hk"] },
  { id: "shanghai", city: "Shanghai", country: "China", region: "Asia", timeZone: "Asia/Shanghai", keywords: ["beijing", "china", "cst"] },
  { id: "taipei", city: "Taipei", country: "Taiwan", region: "Asia", timeZone: "Asia/Taipei", keywords: ["taiwan"] },
  { id: "seoul", city: "Seoul", country: "South Korea", region: "Asia", timeZone: "Asia/Seoul", keywords: ["korea", "kst"] },
  { id: "tokyo", city: "Tokyo", country: "Japan", region: "Asia", timeZone: "Asia/Tokyo", keywords: ["japan", "jst"] },
  { id: "sydney", city: "Sydney", country: "Australia", region: "Oceania", timeZone: "Australia/Sydney", keywords: ["australia", "aest", "aedt"] },
  { id: "melbourne", city: "Melbourne", country: "Australia", region: "Oceania", timeZone: "Australia/Melbourne", keywords: ["australia", "aest"] },
  { id: "auckland", city: "Auckland", country: "New Zealand", region: "Oceania", timeZone: "Pacific/Auckland", keywords: ["new zealand", "nzst", "nzdt"] },
];

function getZoneOffsetMinutes(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
    return Math.round((asUtc - date.getTime()) / 60000);
  } catch {
    return 0;
  }
}

function formatRelativeOffset(diffMinutes: number): string {
  if (diffMinutes === 0) return "Local time";
  const sign = diffMinutes > 0 ? "+" : "-";
  const abs = Math.abs(diffMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  return mins === 0 ? `${sign}${hours}h` : `${sign}${hours}h ${mins}m`;
}

function formatClockInfo(date: Date, timeZone: string, localOffsetMin: number, localDateKey: string) {
  try {
    const time24 = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);

    const time12 = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date);

    const dateLabel = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(date);

    const dateKey = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);

    const hourNum = Number(time24.slice(0, 2));
    const isDaytime = hourNum >= 6 && hourNum < 19;
    const zoneOffsetMin = getZoneOffsetMinutes(date, timeZone);
    const relOffset = formatRelativeOffset(zoneOffsetMin - localOffsetMin);

    let dayRel = "Today";
    if (dateKey > localDateKey) dayRel = "Tomorrow";
    else if (dateKey < localDateKey) dayRel = "Yesterday";

    const sign = zoneOffsetMin >= 0 ? "+" : "-";
    const absOff = Math.abs(zoneOffsetMin);
    const offH = String(Math.floor(absOff / 60)).padStart(2, "0");
    const offM = String(absOff % 60).padStart(2, "0");
    const iso = `${dateKey}T${time24}${zoneOffsetMin === 0 ? "Z" : `${sign}${offH}:${offM}`}`;

    return { time24, time12, dateLabel, isDaytime, relOffset, dayRel, iso };
  } catch {
    return {
      time24: date.toISOString().slice(11, 19),
      time12: date.toUTCString().slice(17, 25),
      dateLabel: date.toDateString(),
      isDaytime: true,
      relOffset: "UTC",
      dayRel: "Today",
      iso: date.toISOString(),
    };
  }
}

export default function WorldClock() {
  const [now, setNow] = useState<Date>(() => new Date());
  const [pinnedIds, setPinnedIds] = useState<string[]>(DEFAULT_PINNED);
  const [region, setRegion] = useState<string>("all");

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await LocalStorage.getItem<string>(PINNED_KEY);
        if (stored && active) {
          const parsed = JSON.parse(stored) as string[];
          if (Array.isArray(parsed)) setPinnedIds(parsed);
        }
      } catch {
        // Keep defaults
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const togglePin = async (city: CityZone) => {
    const isPinned = pinnedIds.includes(city.id);
    const next = isPinned ? pinnedIds.filter((id) => id !== city.id) : [city.id, ...pinnedIds];
    setPinnedIds(next);
    try {
      await LocalStorage.setItem(PINNED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
    await showToast({
      style: Toast.Style.Success,
      title: isPinned ? `Unpinned ${city.city}` : `Pinned ${city.city}`,
    });
  };

  const localOffsetMin = -now.getTimezoneOffset();
  const localDateKey = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
    } catch {
      return now.toISOString().slice(0, 10);
    }
  }, [now]);

  const filteredCities = useMemo(
    () => (region === "all" ? CITIES : CITIES.filter((c) => c.region === region)),
    [region],
  );

  const pinnedCities = filteredCities.filter((c) => pinnedIds.includes(c.id));
  const otherCities = filteredCities.filter((c) => !pinnedIds.includes(c.id));

  const renderCity = (city: CityZone, pinned: boolean) => {
    const info = formatClockInfo(now, city.timeZone, localOffsetMin, localDateKey);
    const summary = `${city.city}: ${info.time24} (${info.dateLabel})`;
    return (
      <List.Item
        key={city.id}
        id={city.id}
        icon={{
          source: info.isDaytime ? Icon.Sun : Icon.Moon,
          tintColor: info.isDaytime ? Color.Yellow : Color.Blue,
        }}
        title={city.city}
        subtitle={`${city.country} · ${info.dateLabel}`}
        keywords={[city.country, city.region, city.timeZone, ...city.keywords]}
        accessories={[
          { text: `${info.dayRel}, ${info.relOffset}` },
          {
            tag: {
              value: info.time24,
              color: info.isDaytime ? Color.Orange : Color.Blue,
            },
          },
        ]}
        actions={
          <ActionPanel>
            <Action.CopyToClipboard
              title={`Copy 24h Time (${info.time24})`}
              content={info.time24}
              shortcut={{ modifiers: ["cmd"], key: "c" }}
            />
            <Action.CopyToClipboard
              title={`Copy 12h Time (${info.time12})`}
              content={info.time12}
              shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
            />
            <Action.CopyToClipboard
              title="Copy ISO 8601 Timestamp"
              content={info.iso}
              shortcut={{ modifiers: ["cmd", "opt"], key: "c" }}
            />
            <Action.CopyToClipboard title="Copy City & Time Summary" content={summary} />
            <Action
              title={pinned ? "Unpin City" : "Pin City to Top"}
              icon={Icon.Pin}
              shortcut={{ modifiers: ["cmd", "shift"], key: "p" }}
              onAction={() => togglePin(city)}
            />
          </ActionPanel>
        }
      />
    );
  };

  return (
    <List
      searchBarPlaceholder="Search 40+ global cities or time zones (e.g., Tokyo, CET, PST)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by Region" value={region} onChange={setRegion}>
          <List.Dropdown.Item title="All Regions" value="all" />
          <List.Dropdown.Item title="Americas" value="Americas" />
          <List.Dropdown.Item title="Europe" value="Europe" />
          <List.Dropdown.Item title="Asia" value="Asia" />
          <List.Dropdown.Item title="Oceania" value="Oceania" />
          <List.Dropdown.Item title="Africa & Middle East" value="Africa & ME" />
          <List.Dropdown.Item title="UTC" value="UTC" />
        </List.Dropdown>
      }
    >
      {pinnedCities.length > 0 && (
        <List.Section title="Pinned Cities" subtitle={`${pinnedCities.length} pinned`}>
          {pinnedCities.map((c) => renderCity(c, true))}
        </List.Section>
      )}
      <List.Section title="World Cities" subtitle={`${otherCities.length} cities`}>
        {otherCities.map((c) => renderCity(c, false))}
      </List.Section>
    </List>
  );
}
