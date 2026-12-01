# Spotify

Control Spotify playback directly from Hocus on macOS and jump to Spotify Web sections.

## Commands

- **Spotify Controls**: View the currently playing track, toggle playback, skip tracks, adjust volume, copy track links, or open Spotify Web.
- **Toggle Play/Pause**: Instant `no-view` command that toggles playback and shows a HUD status pill.

## Permissions

- `exec: ["osascript"]`: Communicates with the macOS Spotify desktop app via AppleScript.
- `clipboard: true`: Copies track titles, artists, and Spotify track URLs.
