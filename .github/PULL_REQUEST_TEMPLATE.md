## Summary

<!-- Briefly describe what this PR adds or changes (new extension, bug fix, SDK update, or CLI improvement). -->

- **Extension / Package**: `extensions/<slug>` (or `packages/...`)
- **Type**: New extension / Update / Raycast MIT port / SDK / CLI / Docs

## Permissions Justification

<!-- List every declared permission in `hocus.json` and why it is necessary. Leave "None" if no elevated permissions are used. -->

- `network`:
- `exec`:
- `fs_read` / `fs_write`:
- `clipboard` / `secrets` / `ai` / `system`:

## Checklist

- [ ] `npx hocus-ext validate extensions/<slug>` passes with zero errors
- [ ] `npx hocus-ext build extensions/<slug>` succeeds cleanly
- [ ] Minimal permissions declared in `hocus.json` (no unjustified wildcards or shells)
- [ ] Square vector icon included at `assets/icon.svg` (no scripts or external links)
- [ ] MIT `LICENSE` present (and `attribution` populated in `hocus.json` if ported from Raycast or another MIT repo)
- [ ] Zero telemetry, obfuscation, or dynamic `eval`
- [ ] Tested interactively inside Hocus (dark and light Liquid Glass themes)
