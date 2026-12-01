import { environment, exec, showHUD } from "@hocus/api";

export default async function PlayPauseCommand() {
  if (environment.platform !== "macos") {
    await showHUD("Apple Music Play/Pause requires macOS");
    return;
  }

  const script = `
if application "Music" is running then
  tell application "Music"
    playpause
    set pState to player state as string
    set tName to ""
    set tArtist to ""
    try
      set tName to name of current track
      set tArtist to artist of current track
    end try
    return pState & "|||" & tName & "|||" & tArtist
  end tell
else
  return "NOT_RUNNING"
end if`;

  try {
    const result = await exec("osascript", ["-e", script], { timeoutMs: 5000 });
    const out = result.stdout.trim();
    if (!out || out === "NOT_RUNNING") {
      await showHUD("Apple Music is not running");
      return;
    }
    const [rawState, track, artist] = out.split("|||");
    const icon = rawState === "playing" ? "▶" : "⏸";
    const label = rawState === "playing" ? "Playing" : "Paused";
    const detail = track ? `: ${track}${artist ? `: ${artist}` : ""}` : "";
    await showHUD(`${icon} Apple Music ${label}${detail}`);
  } catch {
    await showHUD("Could not toggle Apple Music playback");
  }
}
