# VS Code Projects

Search and launch recent Visual Studio Code folders and workspaces straight from Hocus.

## Commands
- **Search VS Code Projects**: Reads VS Code's `storage.json` recent entries, opens them via the `code` CLI or system launcher, reveals in Finder, or copies the path.

## Permissions
- `fs_read`: Read VS Code's `globalStorage/storage.json` metadata.
- `exec` (`code`): Launch projects with the `code` CLI.
- `clipboard` / `system`: Copy project paths, reveal in Finder, or open via app fallback.
