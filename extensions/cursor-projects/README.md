# Cursor Projects

Search and open recent Cursor editor folders and workspaces directly from Hocus.

## Commands
- **Search Cursor Projects**: Reads Cursor's `storage.json` history, launches folders via `cursor` CLI or system launcher, reveals in Finder, or copies the path.

## Permissions
- `fs_read`: Read Cursor's `globalStorage/storage.json`.
- `exec` (`cursor`): Launch projects using the `cursor` CLI.
- `clipboard` / `system`: Copy paths, show in Finder, and fall back to opening the Cursor app.
