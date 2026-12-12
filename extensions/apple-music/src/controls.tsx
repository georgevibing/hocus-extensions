import { useCallback, useEffect, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  Toast,
  environment,
  exec,
  showToast,
} from "@hocus/api";

interface MusicState {
  running: boolean;
  playerState: "playing" | "paused" | "stopped";
  name: string;
  artist: string;
  album: string;
  durationSec: number;
  positionSec: number;
  volume: number;
}

const DEFAULT_STATE: MusicState = {
  running: false,
  playerState: "stopped",
  name: "",
  artist: "",
  album: "",
  durationSec: 0,
  positionSec: 0,
  volume: 50,
};

const WEB_LINKS = [
  { id: "home", title: "Apple Music Home", subtitle: "music.apple.com", url: "https://music.apple.com", icon: Icon.House },
  { id: "browse", title: "Browse & Charts", subtitle: "Discover new releases", url: "https://music.apple.com/browse", icon: Icon.Compass },
  { id: "radio", title: "Radio", subtitle: "Live stations & shows", url: "https://music.apple.com/radio", icon: Icon.Megaphone },
  { id: "search", title: "Search Apple Music", subtitle: "Search catalog on the web", url: "https://music.apple.com/search", icon: Icon.MagnifyingGlass },
];

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

async function fetchAppleMusicState(): Promise<MusicState> {
  if (environment.platform !== "macos") {
    return DEFAULT_STATE;
  }

  const script = `
if application "Music" is running then
  tell application "Music"
    set pState to player state as string
    set vol to sound volume
    if pState is not "stopped" then
      set tName to ""
      set tArtist to ""
      set tAlbum to ""
      set tDur to 0
      set tPos to 0
      try
        set tName to name of current track
        set tArtist to artist of current track
        set tAlbum to album of current track
        set tDur to duration of current track
        set tPos to player position
      end try
      return "RUNNING|||" & pState & "|||" & tName & "|||" & tArtist & "|||" & tAlbum & "|||" & tDur & "|||" & tPos & "|||" & vol
    else
      return "RUNNING|||stopped||||||||||||0|||0|||" & vol
    end if
  end tell
else
  return "NOT_RUNNING"
end if`;

  try {
    const res = await exec("osascript", ["-e", script], { timeoutMs: 5000 });
    const out = res.stdout.trim();
    if (!out || out === "NOT_RUNNING") {
      return DEFAULT_STATE;
    }
    const parts = out.split("|||");
    const rawState = (parts[1] || "stopped").toLowerCase();
    const playerState: MusicState["playerState"] =
      rawState === "playing" ? "playing" : rawState === "paused" ? "paused" : "stopped";
    return {
      running: true,
      playerState,
      name: parts[2] || "",
      artist: parts[3] || "",
      album: parts[4] || "",
      durationSec: Number.parseFloat(parts[5] || "0") || 0,
      positionSec: Number.parseFloat(parts[6] || "0") || 0,
      volume: Number.parseInt(parts[7] || "50", 10) || 0,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function AppleMusicControls() {
  const [state, setState] = useState<MusicState>(DEFAULT_STATE);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
    }
    const next = await fetchAppleMusicState();
    setState(next);
    if (!silent) {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Follow the player while the view is on screen: read it every 2 s (whatever its state,
  // so a play, pause, skip or launch done elsewhere shows up) and move the position every second
  // while playing. Hocus pauses intervals while the launcher is hidden and fires them once when
  // it is shown again; the gap since the last tick tells that apart, and the player is read at
  // once then.
  useEffect(() => {
    let ticks = 0;
    let lastTick = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const resumed = now - lastTick > 1500;
      lastTick = now;
      ticks += 1;
      let sync = resumed || ticks % 2 === 0;
      setState((prev) => {
        if (resumed || !prev.running || prev.playerState !== "playing") {
          return prev;
        }
        const nextPos = prev.positionSec + 1;
        if (prev.durationSec > 0 && nextPos >= prev.durationSec) {
          sync = true;
          return { ...prev, positionSec: prev.durationSec };
        }
        return { ...prev, positionSec: nextPos };
      });
      if (sync) {
        void refresh(true);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [refresh]);

  const runMusicCommand = useCallback(
    async (appleScriptBody: string, successTitle: string) => {
      if (environment.platform !== "macos") {
        await showToast({ style: Toast.Style.Failure, title: "macOS Required", message: "Apple Music controls require macOS." });
        return;
      }
      try {
        await exec("osascript", ["-e", `tell application "Music" to ${appleScriptBody}`], { timeoutMs: 5000 });
        await showToast({ style: Toast.Style.Success, title: successTitle });
        // Music takes a moment to report a new track or state: read now and once more.
        await refresh(true);
        setTimeout(() => void refresh(true), 600);
      } catch (error) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Apple Music Action Failed",
          message: error instanceof Error ? error.message : "Could not control Apple Music.",
        });
      }
    },
    [refresh],
  );

  const trackLine = state.name ? `${state.name}${state.artist ? `: ${state.artist}` : ""}` : "";
  const fullTrackDetails = [state.name, state.artist, state.album].filter(Boolean).join(" • ");
  const searchUrl = state.name
    ? `https://music.apple.com/search?term=${encodeURIComponent(`${state.name} ${state.artist}`.trim())}`
    : "https://music.apple.com";
  const progressText =
    state.durationSec > 0 ? `${formatDuration(state.positionSec)} / ${formatDuration(state.durationSec)}` : undefined;

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Control Apple Music playback...">
      <List.Section title="Now Playing">
        {state.running && state.name ? (
          <List.Item
            id="now-playing"
            icon={{
              source: state.playerState === "playing" ? Icon.Play : Icon.Pause,
              tintColor: state.playerState === "playing" ? Color.Red : Color.Yellow,
            }}
            title={state.name}
            subtitle={[state.artist, state.album].filter(Boolean).join(" • ")}
            accessories={[
              ...(progressText ? [{ text: progressText }] : []),
              {
                tag: {
                  value: state.playerState === "playing" ? "Playing" : "Paused",
                  color: state.playerState === "playing" ? Color.Red : Color.Yellow,
                },
              },
            ]}
            actions={
              <ActionPanel>
                <Action
                  title={state.playerState === "playing" ? "Pause" : "Play"}
                  icon={state.playerState === "playing" ? Icon.Pause : Icon.Play}
                  onAction={() => runMusicCommand("playpause", state.playerState === "playing" ? "Paused" : "Playing")}
                />
                <Action
                  title="Next Track"
                  icon={Icon.ArrowRight}
                  shortcut={{ modifiers: ["cmd"], key: "arrowRight" }}
                  onAction={() => runMusicCommand("next track", "Next Track")}
                />
                <Action
                  title="Previous Track"
                  icon={Icon.ArrowLeft}
                  shortcut={{ modifiers: ["cmd"], key: "arrowLeft" }}
                  onAction={() => runMusicCommand("previous track", "Previous Track")}
                />
                <ActionPanel.Section title="Copy & Open">
                  <Action.CopyToClipboard
                    title="Copy Track & Artist"
                    content={trackLine}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Full Track Info"
                    content={fullTrackDetails}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action.OpenInBrowser title="Search Track on Apple Music Web" url={searchUrl} />
                </ActionPanel.Section>
                <Action
                  title="Refresh Now Playing"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={refresh}
                />
              </ActionPanel>
            }
          />
        ) : (
          <List.Item
            id="not-playing"
            icon={{ source: Icon.Music, tintColor: Color.SecondaryText }}
            title={state.running ? "Apple Music is Stopped" : "Apple Music is Not Running"}
            subtitle={
              environment.platform === "macos"
                ? "Launch Apple Music or start playing a track"
                : "Desktop controls are available on macOS"
            }
            actions={
              <ActionPanel>
                <Action
                  title="Launch Apple Music"
                  icon={Icon.Play}
                  onAction={() => runMusicCommand("activate", "Launched Apple Music")}
                />
                <Action.OpenInBrowser title="Open Apple Music Web" url="https://music.apple.com" />
                <Action title="Refresh Status" icon={Icon.ArrowClockwise} onAction={refresh} />
              </ActionPanel>
            }
          />
        )}
      </List.Section>

      <List.Section title="Playback Controls">
        <List.Item
          id="ctrl-playpause"
          icon={{ source: state.playerState === "playing" ? Icon.Pause : Icon.Play, tintColor: Color.Red }}
          title={state.playerState === "playing" ? "Pause Playback" : "Play / Resume"}
          subtitle="Toggle Apple Music playback"
          keywords={["play", "pause", "toggle", "resume"]}
          actions={
            <ActionPanel>
              <Action
                title="Toggle Play/Pause"
                icon={Icon.Play}
                onAction={() => runMusicCommand("playpause", "Toggled Playback")}
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="ctrl-next"
          icon={Icon.ArrowRight}
          title="Next Track"
          subtitle="Skip to the next song"
          keywords={["next", "skip", "forward"]}
          actions={
            <ActionPanel>
              <Action
                title="Next Track"
                icon={Icon.ArrowRight}
                onAction={() => runMusicCommand("next track", "Next Track")}
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="ctrl-prev"
          icon={Icon.ArrowLeft}
          title="Previous Track"
          subtitle="Return to the previous song"
          keywords={["previous", "back", "rewind"]}
          actions={
            <ActionPanel>
              <Action
                title="Previous Track"
                icon={Icon.ArrowLeft}
                onAction={() => runMusicCommand("previous track", "Previous Track")}
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="ctrl-vol-up"
          icon={Icon.Speaker}
          title="Volume Up (+15%)"
          subtitle={state.running ? `Current volume: ${state.volume}%` : "Increase Music volume"}
          keywords={["volume", "up", "louder"]}
          actions={
            <ActionPanel>
              <Action
                title="Increase Volume"
                icon={Icon.Speaker}
                onAction={() =>
                  runMusicCommand(
                    `set sound volume to ${Math.min(100, state.volume + 15)}`,
                    `Volume set to ${Math.min(100, state.volume + 15)}%`,
                  )
                }
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="ctrl-vol-down"
          icon={Icon.Speaker}
          title="Volume Down (-15%)"
          subtitle={state.running ? `Current volume: ${state.volume}%` : "Decrease Music volume"}
          keywords={["volume", "down", "quieter"]}
          actions={
            <ActionPanel>
              <Action
                title="Decrease Volume"
                icon={Icon.Speaker}
                onAction={() =>
                  runMusicCommand(
                    `set sound volume to ${Math.max(0, state.volume - 15)}`,
                    `Volume set to ${Math.max(0, state.volume - 15)}%`,
                  )
                }
              />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Apple Music Web">
        {WEB_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={`web-${link.id}`}
            icon={{ source: link.icon, tintColor: Color.Red }}
            title={link.title}
            subtitle={link.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser url={link.url} />
                <Action.CopyToClipboard title="Copy URL" content={link.url} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
