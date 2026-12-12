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

interface SpotifyState {
  running: boolean;
  playerState: "playing" | "paused" | "stopped";
  name: string;
  artist: string;
  album: string;
  trackId: string;
  durationSec: number;
  positionSec: number;
  volume: number;
}

const DEFAULT_STATE: SpotifyState = {
  running: false,
  playerState: "stopped",
  name: "",
  artist: "",
  album: "",
  trackId: "",
  durationSec: 0,
  positionSec: 0,
  volume: 50,
};

const QUICK_LINKS = [
  { id: "home", title: "Spotify Web Home", subtitle: "open.spotify.com", url: "https://open.spotify.com", icon: Icon.House },
  { id: "search", title: "Search Spotify", subtitle: "Find songs, albums & podcasts", url: "https://open.spotify.com/search", icon: Icon.MagnifyingGlass },
  { id: "liked", title: "Liked Songs", subtitle: "Your saved tracks", url: "https://open.spotify.com/collection/tracks", icon: Icon.Heart },
  { id: "library", title: "Your Library", subtitle: "Playlists & albums", url: "https://open.spotify.com/collection/playlists", icon: Icon.Music },
  { id: "podcasts", title: "Podcasts & Shows", subtitle: "Saved episodes", url: "https://open.spotify.com/collection/podcasts", icon: Icon.Microphone },
];

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

function trackIdToWebUrl(trackId: string): string {
  const clean = trackId.replace(/^spotify:track:/, "").trim();
  return clean ? `https://open.spotify.com/track/${encodeURIComponent(clean)}` : "https://open.spotify.com";
}

async function fetchSpotifyState(): Promise<SpotifyState> {
  if (environment.platform !== "macos") {
    return DEFAULT_STATE;
  }

  const script = `
if application "Spotify" is running then
  tell application "Spotify"
    set pState to player state as string
    set vol to sound volume
    if pState is not "stopped" then
      set tName to name of current track
      set tArtist to artist of current track
      set tAlbum to album of current track
      set tId to id of current track
      set tDur to (duration of current track) / 1000
      set tPos to player position
      return "RUNNING|||" & pState & "|||" & tName & "|||" & tArtist & "|||" & tAlbum & "|||" & tId & "|||" & tDur & "|||" & tPos & "|||" & vol
    else
      return "RUNNING|||stopped|||||||||||||||0|||0|||" & vol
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
    const playerState: SpotifyState["playerState"] =
      rawState === "playing" ? "playing" : rawState === "paused" ? "paused" : "stopped";
    return {
      running: true,
      playerState,
      name: parts[2] || "",
      artist: parts[3] || "",
      album: parts[4] || "",
      trackId: parts[5] || "",
      durationSec: Number.parseFloat(parts[6] || "0") || 0,
      positionSec: Number.parseFloat(parts[7] || "0") || 0,
      volume: Number.parseInt(parts[8] || "50", 10) || 0,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function SpotifyControls() {
  const [state, setState] = useState<SpotifyState>(DEFAULT_STATE);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
    }
    const next = await fetchSpotifyState();
    setState(next);
    if (!silent) {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(false);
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

  const runSpotifyCommand = useCallback(
    async (appleScriptBody: string, successMessage: string) => {
      if (environment.platform !== "macos") {
        await showToast({ style: Toast.Style.Failure, title: "macOS Required", message: "Desktop controls require macOS." });
        return;
      }
      try {
        await exec("osascript", ["-e", `tell application "Spotify" to ${appleScriptBody}`], { timeoutMs: 5000 });
        await showToast({ style: Toast.Style.Success, title: successMessage });
        // Spotify takes a moment to report a new track or state: read now and once more.
        await refresh(true);
        setTimeout(() => void refresh(true), 600);
      } catch (error) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Spotify Action Failed",
          message: error instanceof Error ? error.message : "Make sure Spotify is installed.",
        });
      }
    },
    [refresh],
  );

  const trackUrl = trackIdToWebUrl(state.trackId);
  const trackSummary = state.name ? `${state.name}${state.artist ? `: ${state.artist}` : ""}` : "";
  const progressText =
    state.durationSec > 0 ? `${formatTime(state.positionSec)} / ${formatTime(state.durationSec)}` : undefined;

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Control Spotify or jump to Spotify Web...">
      <List.Section title="Now Playing">
        {state.running && state.name ? (
          <List.Item
            id="now-playing"
            icon={{
              source: state.playerState === "playing" ? Icon.Play : Icon.Pause,
              tintColor: state.playerState === "playing" ? Color.Green : Color.Yellow,
            }}
            title={state.name}
            subtitle={[state.artist, state.album].filter(Boolean).join(" • ")}
            accessories={[
              ...(progressText ? [{ text: progressText }] : []),
              {
                tag: {
                  value: state.playerState === "playing" ? "Playing" : "Paused",
                  color: state.playerState === "playing" ? Color.Green : Color.Yellow,
                },
              },
            ]}
            actions={
              <ActionPanel>
                <Action
                  title={state.playerState === "playing" ? "Pause" : "Play"}
                  icon={state.playerState === "playing" ? Icon.Pause : Icon.Play}
                  onAction={() => runSpotifyCommand("playpause", state.playerState === "playing" ? "Paused" : "Playing")}
                />
                <Action
                  title="Next Track"
                  icon={Icon.ArrowRight}
                  shortcut={{ modifiers: ["cmd"], key: "arrowRight" }}
                  onAction={() => runSpotifyCommand("next track", "Skipped to Next Track")}
                />
                <Action
                  title="Previous Track"
                  icon={Icon.ArrowLeft}
                  shortcut={{ modifiers: ["cmd"], key: "arrowLeft" }}
                  onAction={() => runSpotifyCommand("previous track", "Previous Track")}
                />
                <ActionPanel.Section title="Share & Copy">
                  <Action.CopyToClipboard
                    title="Copy Track & Artist"
                    content={trackSummary}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Spotify Track URL"
                    content={trackUrl}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action.OpenInBrowser title="Open Track in Spotify Web" url={trackUrl} />
                </ActionPanel.Section>
                <Action
                  title="Refresh Now Playing"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={() => void refresh(false)}
                />
              </ActionPanel>
            }
          />
        ) : (
          <List.Item
            id="not-running"
            icon={{ source: Icon.Music, tintColor: Color.SecondaryText }}
            title={state.running ? "Spotify is Idle" : "Spotify is Not Running"}
            subtitle={
              environment.platform === "macos"
                ? "Start playing a track or launch the Spotify app"
                : "Desktop playback control is available on macOS"
            }
            actions={
              <ActionPanel>
                <Action
                  title="Launch Spotify"
                  icon={Icon.Play}
                  onAction={() => runSpotifyCommand("activate", "Launched Spotify")}
                />
                <Action.OpenInBrowser title="Open Spotify Web" url="https://open.spotify.com" />
                <Action title="Refresh Status" icon={Icon.ArrowClockwise} onAction={() => void refresh(false)} />
              </ActionPanel>
            }
          />
        )}
      </List.Section>

      <List.Section title="Playback Controls">
        <List.Item
          id="cmd-playpause"
          icon={{ source: state.playerState === "playing" ? Icon.Pause : Icon.Play, tintColor: Color.Green }}
          title={state.playerState === "playing" ? "Pause Playback" : "Play / Resume"}
          subtitle="Toggle play/pause in Spotify"
          keywords={["play", "pause", "toggle", "resume"]}
          actions={
            <ActionPanel>
              <Action
                title="Toggle Play/Pause"
                icon={Icon.Play}
                onAction={() => runSpotifyCommand("playpause", "Toggled Playback")}
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="cmd-next"
          icon={Icon.ArrowRight}
          title="Next Track"
          subtitle="Skip forward to the next song"
          keywords={["skip", "forward", "next"]}
          actions={
            <ActionPanel>
              <Action
                title="Next Track"
                icon={Icon.ArrowRight}
                onAction={() => runSpotifyCommand("next track", "Next Track")}
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="cmd-prev"
          icon={Icon.ArrowLeft}
          title="Previous Track"
          subtitle="Go back to the previous song"
          keywords={["back", "previous", "rewind"]}
          actions={
            <ActionPanel>
              <Action
                title="Previous Track"
                icon={Icon.ArrowLeft}
                onAction={() => runSpotifyCommand("previous track", "Previous Track")}
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="cmd-vol-up"
          icon={Icon.Speaker}
          title="Volume Up (+15%)"
          subtitle={state.running ? `Current volume: ${state.volume}%` : "Increase Spotify volume"}
          keywords={["volume", "louder", "sound", "up"]}
          actions={
            <ActionPanel>
              <Action
                title="Increase Volume"
                icon={Icon.Speaker}
                onAction={() =>
                  runSpotifyCommand(
                    `set sound volume to ${Math.min(100, state.volume + 15)}`,
                    `Volume set to ${Math.min(100, state.volume + 15)}%`,
                  )
                }
              />
            </ActionPanel>
          }
        />
        <List.Item
          id="cmd-vol-down"
          icon={Icon.Speaker}
          title="Volume Down (-15%)"
          subtitle={state.running ? `Current volume: ${state.volume}%` : "Decrease Spotify volume"}
          keywords={["volume", "quieter", "sound", "down"]}
          actions={
            <ActionPanel>
              <Action
                title="Decrease Volume"
                icon={Icon.Speaker}
                onAction={() =>
                  runSpotifyCommand(
                    `set sound volume to ${Math.max(0, state.volume - 15)}`,
                    `Volume set to ${Math.max(0, state.volume - 15)}%`,
                  )
                }
              />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Spotify Web Quick Links">
        {QUICK_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={`link-${link.id}`}
            icon={{ source: link.icon, tintColor: Color.Green }}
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
