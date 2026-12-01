# Port Manager

Inspect local listening TCP ports and terminate stubborn background dev servers.

## Commands
- **Inspect Listening Ports**: Lists processes bound to TCP ports via `lsof`, with actions to open `http://localhost:<port>`, copy PID/URL, or kill the process.

## Permissions
- `exec` (`lsof`, `kill`): Query listening sockets and terminate selected processes after confirmation.
- `clipboard` / `system`: Copy port/PID/URL and open localhost URLs in your browser.
