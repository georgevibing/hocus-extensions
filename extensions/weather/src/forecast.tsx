import { useCallback, useEffect, useRef, useState } from "react";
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
  units?: "celsius" | "fahrenheit";
}

interface SavedCity {
  id: string;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

interface ForecastData {
  currentTemp: number;
  apparentTemp: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
  daily: Array<{
    date: string;
    weatherCode: number;
    maxTemp: number;
    minTemp: number;
    precipProb: number;
    sunrise: string;
    sunset: string;
  }>;
}

const STORAGE_KEY = "weather_favorite_cities_v1";

const DEFAULT_CITIES: SavedCity[] = [
  { id: "new-york", name: "New York", country: "United States", admin1: "New York", latitude: 40.7128, longitude: -74.006 },
  { id: "london", name: "London", country: "United Kingdom", admin1: "England", latitude: 51.5074, longitude: -0.1278 },
  { id: "tokyo", name: "Tokyo", country: "Japan", admin1: "Tokyo", latitude: 35.6762, longitude: 139.6503 },
  { id: "san-francisco", name: "San Francisco", country: "United States", admin1: "California", latitude: 37.7749, longitude: -122.4194 },
];

function describeWmoCode(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: "Clear Sky", emoji: "☀️" };
  if (code === 1) return { label: "Mainly Clear", emoji: "🌤️" };
  if (code === 2) return { label: "Partly Cloudy", emoji: "⛅" };
  if (code === 3) return { label: "Overcast", emoji: "☁️" };
  if (code === 45 || code === 48) return { label: "Foggy", emoji: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", emoji: "🌦️" };
  if (code >= 61 && code <= 67) return { label: "Rain", emoji: "🌧️" };
  if (code >= 71 && code <= 77) return { label: "Snow", emoji: "❄️" };
  if (code >= 80 && code <= 82) return { label: "Rain Showers", emoji: "🌧️" };
  if (code >= 85 && code <= 86) return { label: "Snow Showers", emoji: "🌨️" };
  if (code >= 95) return { label: "Thunderstorm", emoji: "⛈️" };
  return { label: "Variable", emoji: "🌡️" };
}

function formatDayName(isoDate: string, idx: number): string {
  if (idx === 0) return "Today";
  if (idx === 1) return "Tomorrow";
  try {
    return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  } catch {
    return isoDate;
  }
}

export default function WeatherForecast() {
  const prefs = getPreferenceValues<Preferences>();
  const [unit, setUnit] = useState<"celsius" | "fahrenheit">(
    prefs.units === "fahrenheit" ? "fahrenheit" : "celsius",
  );
  const [favorites, setFavorites] = useState<SavedCity[]>(DEFAULT_CITIES);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<SavedCity[]>([]);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_CITIES[0].id);
  const [forecasts, setForecasts] = useState<Record<string, ForecastData>>({});
  const forecastsRef = useRef<Record<string, ForecastData>>({});
  forecastsRef.current = forecasts;
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isLoadingForecast, setIsLoadingForecast] = useState(false);
  const isLoading = isGeocoding || isLoadingForecast;

  const unitSymbol = unit === "fahrenheit" ? "°F" : "°C";
  const windUnit = unit === "fahrenheit" ? "mph" : "km/h";

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await LocalStorage.getItem<string>(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as SavedCity[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setFavorites(parsed);
            setSelectedId(parsed[0].id);
          }
        }
      } catch {
        // Keep defaults
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistFavorites = useCallback(async (next: SavedCity[]) => {
    setFavorites(next);
    try {
      await LocalStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const fetchCityForecast = useCallback(
    async (city: SavedCity, targetUnit: "celsius" | "fahrenheit", force = false) => {
      const cacheKey = `${city.id}:${targetUnit}`;
      if (!force && forecastsRef.current[cacheKey]) return;

      setIsLoadingForecast(true);
      try {
        const windParam = targetUnit === "fahrenheit" ? "mph" : "kmh";
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset` +
          `&timezone=auto&forecast_days=5&temperature_unit=${targetUnit}&wind_speed_unit=${windParam}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Weather API HTTP ${res.status}`);
        const json = (await res.json()) as {
          current?: {
            temperature_2m?: number;
            apparent_temperature?: number;
            relative_humidity_2m?: number;
            wind_speed_10m?: number;
            weather_code?: number;
            is_day?: number;
          };
          daily?: {
            time?: string[];
            weather_code?: number[];
            temperature_2m_max?: number[];
            temperature_2m_min?: number[];
            precipitation_probability_max?: number[];
            sunrise?: string[];
            sunset?: string[];
          };
        };

        const times = json.daily?.time || [];
        const data: ForecastData = {
          currentTemp: Math.round(json.current?.temperature_2m ?? 0),
          apparentTemp: Math.round(json.current?.apparent_temperature ?? 0),
          humidity: Math.round(json.current?.relative_humidity_2m ?? 0),
          windSpeed: Math.round(json.current?.wind_speed_10m ?? 0),
          weatherCode: json.current?.weather_code ?? 0,
          isDay: (json.current?.is_day ?? 1) === 1,
          daily: times.map((date, i) => ({
            date,
            weatherCode: json.daily?.weather_code?.[i] ?? 0,
            maxTemp: Math.round(json.daily?.temperature_2m_max?.[i] ?? 0),
            minTemp: Math.round(json.daily?.temperature_2m_min?.[i] ?? 0),
            precipProb: Math.round(json.daily?.precipitation_probability_max?.[i] ?? 0),
            sunrise: (json.daily?.sunrise?.[i] || "").slice(11, 16),
            sunset: (json.daily?.sunset?.[i] || "").slice(11, 16),
          })),
        };
        setForecasts((prev) => ({ ...prev, [cacheKey]: data }));
      } catch (err) {
        await showToast({
          style: Toast.Style.Failure,
          title: `Failed to fetch weather for ${city.name}`,
          message: err instanceof Error ? err.message : "Check your internet connection.",
        });
      } finally {
        setIsLoadingForecast(false);
      }
    },
    [],
  );

  // Geocode city search
  useEffect(() => {
    const q = searchText.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsGeocoding(false);
      return;
    }

    let cancelled = false;
    setIsGeocoding(true);
    const timer = setTimeout(async () => {
      try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          q,
        )}&count=8&language=en&format=json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Geocoding HTTP ${res.status}`);
        const json = (await res.json()) as {
          results?: Array<{
            id: number;
            name: string;
            country?: string;
            admin1?: string;
            latitude: number;
            longitude: number;
          }>;
        };
        if (!cancelled) {
          const mapped: SavedCity[] = (json.results || []).map((r) => ({
            id: `geo-${r.id}`,
            name: r.name,
            country: r.country || "",
            admin1: r.admin1,
            latitude: r.latitude,
            longitude: r.longitude,
          }));
          setSearchResults(mapped);
          if (mapped.length > 0) {
            setSelectedId(mapped[0].id);
          }
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setIsGeocoding(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchText]);

  const allVisibleCities = [...searchResults, ...favorites];
  const selectedCity = allVisibleCities.find((c) => c.id === selectedId) || allVisibleCities[0];

  useEffect(() => {
    if (selectedCity) {
      void fetchCityForecast(selectedCity, unit);
    }
  }, [selectedCity?.id, unit, fetchCityForecast]);

  const isFavorite = (city: SavedCity) =>
    favorites.some((f) => f.id === city.id || (f.name === city.name && f.country === city.country));

  const toggleFavorite = async (city: SavedCity) => {
    if (isFavorite(city)) {
      const next = favorites.filter((f) => !(f.id === city.id || (f.name === city.name && f.country === city.country)));
      await persistFavorites(next.length > 0 ? next : DEFAULT_CITIES);
      await showToast({ style: Toast.Style.Success, title: `Removed ${city.name} from favorites` });
    } else {
      await persistFavorites([city, ...favorites]);
      await showToast({ style: Toast.Style.Success, title: `Saved ${city.name} to favorites` });
    }
  };

  const renderCityItem = (city: SavedCity) => {
    const forecast = forecasts[`${city.id}:${unit}`];
    const cond = forecast ? describeWmoCode(forecast.weatherCode) : null;
    const region = [city.admin1, city.country].filter(Boolean).join(", ");

    let markdown = `# ${city.name}\n\n_${region || "Loading forecast..."}_\n\nFetching live Open-Meteo forecast...`;
    if (forecast && cond) {
      const rows = forecast.daily
        .map((day, idx) => {
          const dCond = describeWmoCode(day.weatherCode);
          return `| ${formatDayName(day.date, idx)} | ${dCond.emoji} ${dCond.label} | **${day.maxTemp}${unitSymbol}** / ${day.minTemp}${unitSymbol} | ${day.precipProb}% |`;
        })
        .join("\n");
      markdown = [
        `# ${cond.emoji} ${city.name}: ${forecast.currentTemp}${unitSymbol}`,
        `**${cond.label}** · Feels like ${forecast.apparentTemp}${unitSymbol}`,
        "",
        "### 5-Day Forecast",
        "| Day | Condition | High / Low | Rain |",
        "| --- | --- | --- | --- |",
        rows,
      ].join("\n");
    }

    const copySummary = forecast && cond
      ? `${city.name}: ${forecast.currentTemp}${unitSymbol} (${cond.label}), feels like ${forecast.apparentTemp}${unitSymbol}, humidity ${forecast.humidity}%, wind ${forecast.windSpeed} ${windUnit}`
      : `${city.name} (${region})`;

    const today = forecast?.daily[0];
    const fav = isFavorite(city);

    return (
      <List.Item
        key={city.id}
        id={city.id}
        icon={
          forecast
            ? { source: forecast.isDay ? Icon.Sun : Icon.Moon, tintColor: forecast.isDay ? Color.Yellow : Color.Blue }
            : Icon.Cloud
        }
        title={city.name}
        subtitle={region}
        accessories={forecast ? [{ tag: `${forecast.currentTemp}${unitSymbol}` }] : []}
        detail={
          <List.Item.Detail
            isLoading={!forecast && isLoading}
            markdown={markdown}
            metadata={
              forecast && cond ? (
                <List.Item.Detail.Metadata>
                  <List.Item.Detail.Metadata.Label title="Condition" text={`${cond.emoji} ${cond.label}`} />
                  <List.Item.Detail.Metadata.Label title="Temperature" text={`${forecast.currentTemp}${unitSymbol}`} />
                  <List.Item.Detail.Metadata.Label title="Feels Like" text={`${forecast.apparentTemp}${unitSymbol}`} />
                  <List.Item.Detail.Metadata.Label title="Humidity" text={`${forecast.humidity}%`} />
                  <List.Item.Detail.Metadata.Label title="Wind" text={`${forecast.windSpeed} ${windUnit}`} />
                  <List.Item.Detail.Metadata.Separator />
                  {today?.sunrise && <List.Item.Detail.Metadata.Label title="Sunrise" text={today.sunrise} />}
                  {today?.sunset && <List.Item.Detail.Metadata.Label title="Sunset" text={today.sunset} />}
                  <List.Item.Detail.Metadata.Label
                    title="Coordinates"
                    text={`${city.latitude.toFixed(2)}, ${city.longitude.toFixed(2)}`}
                  />
                </List.Item.Detail.Metadata>
              ) : undefined
            }
          />
        }
        actions={
          <ActionPanel>
            <Action.CopyToClipboard
              title="Copy Weather Summary"
              content={copySummary}
              shortcut={{ modifiers: ["cmd"], key: "c" }}
            />
            <Action
              title={fav ? "Remove from Favorites" : "Save to Favorites"}
              icon={fav ? Icon.StarDisabled : Icon.Star}
              shortcut={{ modifiers: ["cmd"], key: "s" }}
              onAction={() => toggleFavorite(city)}
            />
            <Action
              title={`Switch to ${unit === "celsius" ? "Fahrenheit (°F)" : "Celsius (°C)"}`}
              icon={Icon.Switch}
              shortcut={{ modifiers: ["cmd"], key: "u" }}
              onAction={() => setUnit((u) => (u === "celsius" ? "fahrenheit" : "celsius"))}
            />
            <Action
              title="Refresh Forecast"
              icon={Icon.ArrowClockwise}
              shortcut={{ modifiers: ["cmd"], key: "r" }}
              onAction={() => fetchCityForecast(city, unit, true)}
            />
          </ActionPanel>
        }
      />
    );
  };

  return (
    <List
      isShowingDetail
      isLoading={isLoading}
      filtering={false}
      throttle
      onSearchTextChange={setSearchText}
      onSelectionChange={(id) => {
        if (id) setSelectedId(id);
      }}
      searchBarPlaceholder="Search any city worldwide (e.g., Paris, Seoul, Austin)..."
      searchBarAccessory={
        <List.Dropdown
          tooltip="Temperature Units"
          value={unit}
          onChange={(v) => setUnit(v === "fahrenheit" ? "fahrenheit" : "celsius")}
        >
          <List.Dropdown.Item title="Celsius (°C)" value="celsius" />
          <List.Dropdown.Item title="Fahrenheit (°F)" value="fahrenheit" />
        </List.Dropdown>
      }
    >
      {searchResults.length > 0 && (
        <List.Section title="Search Results" subtitle={`${searchResults.length} cities`}>
          {searchResults.map(renderCityItem)}
        </List.Section>
      )}
      <List.Section title="Favorite Cities" subtitle={`${favorites.length} saved`}>
        {favorites.map(renderCityItem)}
      </List.Section>
    </List>
  );
}
