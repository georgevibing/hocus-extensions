# `hocus-ext` CLI

Lightweight, zero-bloat ESM CLI for authoring, validating, bundling, porting, and publishing Hocus extensions.

## Commands

| Command | Description |
| --- | --- |
| `hocus-ext init <slug>` | Scaffold a new extension (`hocus.json`, `src/index.tsx`, `assets/icon.svg`, `README.md`, `LICENSE`) |
| `hocus-ext validate [dir]` | Validate manifest schema, slug rules, permissions sanity, SVG icon safety, license, and security lints |
| `hocus-ext build [dir]` | Bundle TSX commands to ESM (`dist/*.js`) with host modules external and package `<slug>.hocus-ext` + SHA-256 |
| `hocus-ext registry` | Validate & build all extensions in `extensions/*`, emit `dist-registry/registry.json` + bundles + `index.html`, and update `README.md` |
| `hocus-ext port <raycast-dir> <out-dir>` | Convert an MIT Raycast extension to `hocus.json`, auto-detect permissions, preserve MIT attribution, and rewrite `@raycast/*` imports |

## Examples

```bash
# Scaffold into extensions/my-tool
npx hocus-ext init my-tool

# Validate a single extension or all extensions
npx hocus-ext validate extensions/my-tool
npx hocus-ext validate --all

# Build a .hocus-ext bundle
npx hocus-ext build extensions/my-tool

# Build full GitHub Pages registry and update README directory table
npx hocus-ext registry --update-readme

# Port an MIT Raycast extension
npx hocus-ext port ../raycast-extensions/extensions/brew extensions/homebrew
```
