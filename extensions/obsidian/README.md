# Obsidian

Search local Obsidian vault Markdown notes with split preview, open notes via `obsidian://`, and append to today's daily note.

## Commands
- **Search Obsidian Notes**: Scan local Markdown notes, preview contents, open in Obsidian, or copy `[[Wikilink]]`.
- **Append to Daily Note**: Append formatted entries or tasks to `YYYY-MM-DD.md`.

## Permissions
- `fs_read` / `fs_write`: Scoped to `~/Documents`, `~/Obsidian`, and iCloud Obsidian vault directories.
- `system: true`: Launch notes via `obsidian://open` URI and reveal files in Finder.
- `clipboard: true`: Copy wikilinks, file paths, and Markdown content.
