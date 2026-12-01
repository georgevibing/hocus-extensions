# Git Repositories

Scan configured local workspace directories for Git repositories with active branch badges.

## Commands
- **Search Local Git Repositories**: Scans your configured root directories (default `~/workspace`), detects `.git` folders, displays the active Git branch, and lets you open in Finder, open in Terminal, open the remote URL, or copy the path.

## Permissions
- `fs_read`: Scan common local workspace folders (`~/workspace`, `~/Projects`, `~/Developer`, `~/Code`, `~/src`).
- `exec` (`git`): Read active branch (`rev-parse`) and `origin` remote URL.
- `clipboard` / `system`: Copy paths, reveal in Finder, and open in Terminal or browser.
