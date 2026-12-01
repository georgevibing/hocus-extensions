# Apple Music

Control Apple Music playback on macOS, inspect the currently playing track, and copy song info.

## Commands

- **Apple Music Controls**: View Now Playing, toggle play/pause, skip tracks, adjust volume, copy track details, and jump to Apple Music Web.
- **Toggle Play/Pause**: Instant `no-view` command that toggles playback with a HUD notification.

## Permissions

- `exec: ["osascript"]`: Communicates with the macOS Music app via AppleScript.
- `clipboard: true`: Copies track titles, artists, and album details.
