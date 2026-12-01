# Contributing to Hocus Extensions

Thank you for contributing to the Hocus extension ecosystem. This repository hosts the official Store registry, the TypeScript SDK (`@hocus/api`, `@hocus/utils`), and the `hocus-ext` CLI.

## Prerequisites

- **Node.js 20+** and **pnpm 9+** (only needed for authoring, validation, and CI bundling, Hocus itself runs extensions without Node.js).
- **Hocus** installed locally to test your extension interactively.

## Repository Layout

```text
hocus-extensions/
├── extensions/          # Published extensions (one directory per slug)
├── packages/
│   ├── api/             # @hocus/api TypeScript definitions
│   ├── utils/           # @hocus/utils TypeScript definitions
│   └── cli/             # hocus-ext CLI (init, validate, build, registry, port)
├── docs/                # API, permissions, porting, and AI creation guides
└── assets/              # Repo branding & screenshots
```

## Creating a New Extension

1. Fork this repository and create a branch (`git checkout -b feat/ext-<slug>`).
2. Install workspace dependencies:
   ```bash
   pnpm install
   ```
3. Scaffold your extension:
   ```bash
   npx hocus-ext init <slug>
   ```
   This creates `extensions/<slug>/` with `hocus.json`, `src/index.tsx`, `assets/icon.svg`, `README.md`, and `LICENSE`.
4. Develop and test locally inside Hocus by symlinking or copying `extensions/<slug>` into your local Hocus extensions directory. Hocus compiles `src/*.tsx` on the fly with its built-in TypeScript compiler.
5. Validate and bundle:
   ```bash
   npx hocus-ext validate extensions/<slug>
   npx hocus-ext build extensions/<slug>
   ```
6. Open a Pull Request and complete the PR checklist.

## Manifest & Permission Rules

Every extension must include a valid `hocus.json` (`schema_version: 1`):

- **`id`**: lowercase alphanumeric slug with hyphens (`^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$`), matching the folder name under `extensions/<id>`.
- **`version`**: valid SemVer (`MAJOR.MINOR.PATCH`).
- **`license`**: `"MIT"` (required for inclusion in the official Store).
- **Least-privilege permissions**:
  - Declare exact hostnames in `permissions.network` (e.g., `["api.github.com"]`). Avoid `"*"` unless the extension genuinely fetches arbitrary user-supplied URLs.
  - Declare only the exact CLI binary names needed in `permissions.exec` (e.g., `["git", "gh"]`). Never request shell interpreters (`sh`, `bash`, `zsh`, `cmd`, `powershell`) unless strictly justified and approved in review.
  - Scope `permissions.fs_read` and `permissions.fs_write` to the narrowest possible path prefixes. Never request `/` or `~` wholesale.
  - Set `clipboard`, `secrets`, `ai`, and `system` to `false` unless used.

See [docs/PERMISSIONS.md](docs/PERMISSIONS.md) for the full sandbox specification.

## Icon Guidelines

- Provide a crisp vector SVG at `assets/icon.svg` (recommended `viewBox="0 0 64 64"` or `0 0 512 512`, square aspect ratio).
- Keep SVG files clean and self-contained: no `<script>` tags, no external `href` URLs, no embedded raster blobs over 100 KB.
- Icons must remain legible on both dark and light Liquid Glass surfaces at `20×20` px and `48×48` px.

## Porting MIT Raycast Extensions

You may port MIT-licensed extensions from the Raycast ecosystem using `hocus-ext port`:

```bash
npx hocus-ext port /path/to/raycast-extension extensions/<slug>
```

**Strict attribution rules for ports:**
1. Verify the source extension's license is **MIT** (or a compatible permissive license). Never copy proprietary or non-MIT code.
2. Preserve the original copyright holder(s) in `extensions/<slug>/LICENSE`.
3. Populate the `attribution` block in `hocus.json`:
   ```json
   "attribution": {
     "original_author": "Author Name",
     "original_repo": "https://github.com/owner/repo",
     "original_license": "MIT"
   }
   ```
4. Replace Node-only shell calls (`child_process.exec`) with sandboxed `exec(binary, args)` and remove unused dependencies.

See [docs/PORTING_FROM_RAYCAST.md](docs/PORTING_FROM_RAYCAST.md) for details.

## Pull Request Checklist

Before requesting review, confirm:

- [ ] `npx hocus-ext validate extensions/<slug>` passes with zero errors.
- [ ] `npx hocus-ext build extensions/<slug>` succeeds and produces a clean bundle.
- [ ] `pnpm build:sdk` passes if you touched `packages/api` or `packages/utils`.
- [ ] Permissions are minimal and explained in the PR description.
- [ ] `assets/icon.svg` is clean, square, and free of scripts or external URLs.
- [ ] `LICENSE` is MIT (and `attribution` is set for any ported work).
- [ ] Tested interactively inside Hocus (both dark and light themes).

Review criteria are documented transparently in [REVIEW_GUIDELINES.md](REVIEW_GUIDELINES.md).
