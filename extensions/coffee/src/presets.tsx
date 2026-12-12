import { useCallback, useEffect, useState } from "react";
import { Action, ActionPanel, Color, Icon, List, Toast, environment, exec, showToast } from "@hocus/api";

interface PresetItem {
  id: string;
  title: string;
  subtitle: string;
  durationSec?: number;
  icon: Icon;
  color: Color;
  keywords: string[];
}

const PRESETS: PresetItem[] = [
  {
    id: "30m",
    title: "Keep Awake for 30 Minutes",
    subtitle: "Prevents display and idle sleep for 30m",
    durationSec: 1800,
    icon: Icon.Clock,
    color: Color.Orange,
    keywords: ["30", "minutes", "half hour", "short"],
  },
  {
    id: "1h",
    title: "Keep Awake for 1 Hour",
    subtitle: "Prevents display and idle sleep for 1h",
    durationSec: 3600,
    icon: Icon.Clock,
    color: Color.Yellow,
    keywords: ["60", "hour", "1h", "presentation"],
  },
  {
    id: "2h",
    title: "Keep Awake for 2 Hours",
    subtitle: "Prevents display and idle sleep for 2h",
    durationSec: 7200,
    icon: Icon.Alarm,
    color: Color.Green,
    keywords: ["120", "hours", "2h", "movie"],
  },
  {
    id: "indefinite",
    title: "Keep Awake Indefinitely",
    subtitle: "Stay awake until you allow sleep",
    icon: Icon.Sun,
    color: Color.Red,
    keywords: ["forever", "unlimited", "always", "on"],
  },
];

async function checkCaffeinatePids(): Promise<string[]> {
  if (environment.platform !== "macos") return [];
  try {
    const res = await exec("pgrep", ["-x", "caffeinate"], { timeoutMs: 2000 });
    if (res.exitCode !== 0) return [];
    return res.stdout
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  } catch {
    return [];
  }
}

export default function CoffeePresets() {
  const [pids, setPids] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    const current = await checkCaffeinatePids();
    setPids(current);
    if (current.length === 0) setActiveLabel(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // A timed preset ends by itself and another app can start or stop caffeinate: check every 5 s
  // while the view is on screen (Hocus pauses this while hidden and runs it once on show).
  useEffect(() => {
    const id = setInterval(() => {
      void checkCaffeinatePids().then((current) => {
        setPids(current);
        if (current.length === 0) setActiveLabel(null);
      });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const stopCoffee = useCallback(async () => {
    if (environment.platform !== "macos") {
      await showToast({ style: Toast.Style.Failure, title: "macOS Required" });
      return;
    }
    try {
      await exec("pkill", ["-x", "caffeinate"], { timeoutMs: 3000 }).catch(() => {});
      setActiveLabel(null);
      await showToast({ style: Toast.Style.Success, title: "Allowing Sleep", message: "Mac can sleep normally now." });
      await refresh();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Stop Caffeinate",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }, [refresh]);

  const startPreset = useCallback(
    async (preset: PresetItem) => {
      if (environment.platform !== "macos") {
        await showToast({ style: Toast.Style.Failure, title: "macOS Required", message: "caffeinate is macOS-only." });
        return;
      }
      try {
        await exec("pkill", ["-x", "caffeinate"], { timeoutMs: 2000 }).catch(() => {});
        const args = preset.durationSec ? ["-di", "-t", String(preset.durationSec)] : ["-di"];
        // Detached: caffeinate keeps running after this returns (a timed run would be stopped).
        await exec("caffeinate", args, { detached: true });
        setActiveLabel(preset.title);
        await showToast({ style: Toast.Style.Success, title: "Coffee Activated", message: preset.title });
        await refresh();
      } catch (err) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Failed to Start Caffeinate",
          message: err instanceof Error ? err.message : "Unknown error",
        });
      }
    },
    [refresh],
  );

  const isAwake = pids.length > 0;

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Choose a Keep Awake preset or allow sleep...">
      <List.Section title="Status">
        <List.Item
          id="status"
          icon={{
            source: isAwake ? Icon.Sun : Icon.Moon,
            tintColor: isAwake ? Color.Orange : Color.SecondaryText,
          }}
          title={isAwake ? "Coffee is Active: Keeping Mac Awake" : "Mac Sleep Allowed"}
          subtitle={
            environment.platform !== "macos"
              ? "Requires macOS caffeinate"
              : isAwake
                ? activeLabel || `Running caffeinate (${pids.length} process${pids.length === 1 ? "" : "es"})`
                : "Normal macOS energy saver settings active"
          }
          accessories={[
            {
              tag: {
                value: isAwake ? "Awake" : "Normal",
                color: isAwake ? Color.Orange : Color.Green,
              },
            },
          ]}
          actions={
            <ActionPanel>
              {isAwake ? (
                <Action title="Allow Sleep" icon={Icon.Moon} onAction={stopCoffee} />
              ) : (
                <Action title="Keep Awake Indefinitely" icon={Icon.Sun} onAction={() => startPreset(PRESETS[3])} />
              )}
              <Action
                title="Refresh Status"
                icon={Icon.ArrowClockwise}
                shortcut={{ modifiers: ["cmd"], key: "r" }}
                onAction={refresh}
              />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Keep Awake Presets">
        {PRESETS.map((preset) => (
          <List.Item
            key={preset.id}
            id={preset.id}
            icon={{ source: preset.icon, tintColor: preset.color }}
            title={preset.title}
            subtitle={preset.subtitle}
            keywords={preset.keywords}
            actions={
              <ActionPanel>
                <Action title={preset.title} icon={preset.icon} onAction={() => startPreset(preset)} />
                <Action title="Allow Sleep" icon={Icon.Moon} onAction={stopCoffee} />
              </ActionPanel>
            }
          />
        ))}
        <List.Item
          id="allow-sleep"
          icon={{ source: Icon.Moon, tintColor: Color.Blue }}
          title="Allow Sleep"
          subtitle="Stop caffeinate and restore normal macOS sleep behavior"
          keywords={["stop", "off", "sleep", "disable", "cancel"]}
          actions={
            <ActionPanel>
              <Action title="Allow Sleep" icon={Icon.Moon} onAction={stopCoffee} />
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}
