# Extension Store Review Guidelines

Every extension submitted to `georgevibing/hocus-extensions` is reviewed against these transparent criteria before merging into `main` and publishing to the official Hocus Store.

## 1. Minimal Permissions

- Request only the capabilities your commands actively use.
- **Network**: List specific hostnames (`["api.github.com"]`) rather than `"*"`. Wildcards are only accepted for extensions whose core purpose is fetching arbitrary user-provided URLs (e.g., link metadata previewers or RSS readers).
- **Exec**: List specific CLI binaries (`["gh", "brew", "docker"]`). General-purpose shells (`sh`, `bash`, `zsh`, `pwsh`, `cmd`) and package managers executing arbitrary remote scripts are not accepted.
- **Filesystem**: Scope `fs_read` / `fs_write` to specific tool directories (e.g., `["~/.ssh/config"]`). Use `LocalStorage`, `Cache`, or `environment.supportPath` for extension state instead of requesting filesystem permissions.
- **Secrets**: Always declare tokens/API keys with `"kind": "password"` so Hocus stores them in the OS Keychain. Never instruct users to paste secrets into plaintext `textfield` preferences.

## 2. Clean Visual Icon

- Include a square SVG icon at `assets/icon.svg` (PNG fallback allowed only when vector art is impractical, max 64 KB).
- Icons must look sharp at `20×20` px (command row) and `48×48` px (Store detail), on both dark and light Liquid Glass themes.
- No `<script>`, `foreignObject`, event handlers (`onload`, `onclick`), or external image references inside SVGs.

## 3. Zero Telemetry & Respect for Privacy

- Extensions must **never** collect usage analytics, crash telemetry, user identifiers, or keystrokes.
- Only transmit user input to external services when explicitly required by the extension's stated purpose (e.g., querying an API the user invoked).
- Clearly document any external endpoints in `README.md`.

## 4. Open-Source MIT License & Attribution

- Every extension in the official Store must include a `LICENSE` file using the **MIT License** and set `"license": "MIT"` in `hocus.json`.
- Extensions ported from Raycast or other MIT projects must preserve original copyright notices in `LICENSE` and fill out `attribution` in `hocus.json` (`original_author`, `original_repo`, `original_license`).
- Do not bundle third-party trademarks or icons in violation of their brand terms.

## 5. Quality & Technical Checks

- **Validation**: Passes `npx hocus-ext validate extensions/<slug>` with zero errors.
- **Bundling**: Passes `npx hocus-ext build extensions/<slug>` cleanly; final `.hocus-ext` bundle stays lean (CI enforces a `1 MB` soft limit, `2 MB` hard cap).
- **Security lints**: Zero `eval()`, `new Function()`, obfuscated blobs, or undeclared hardcoded URLs outside `permissions.network`.
- **Error handling**: Gracefully handles missing tokens, offline states, missing CLI binaries, and empty search results with clear `showToast` / `EmptyView` messages instead of crashing.
- **Runtime smoke test**: Loads and renders cleanly in Hocus's embedded sandbox without relying on unavailable Node.js core APIs.

## 6. Maintenance & Delisting

Maintainers may temporarily delist or archive an extension if:
- an upstream API breaks permanently and the extension is unmaintained,
- a security issue is discovered and remains unpatched, or
- the extension violates these guidelines after publication.
