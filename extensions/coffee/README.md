# Coffee

Prevent your Mac from going to sleep on demand using macOS's built-in `caffeinate` utility.

## Commands

- **Toggle Keep Awake**: Instant `no-view` command that toggles `caffeinate` on or off with HUD feedback.
- **Coffee Presets**: Choose timed presets (30 minutes, 1 hour, 2 hours, Indefinitely) or Allow Sleep.

## Permissions

- `exec: ["caffeinate", "pkill", "pgrep"]`: Checks, starts, and stops `caffeinate` without spawning a shell.
