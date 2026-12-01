# Porting Extensions from Raycast

Hocus aliases `@raycast/api` and `@raycast/utils` directly to `@hocus/api` and `@hocus/utils` inside the Hocus runtime. Most MIT-licensed Raycast extensions port to Hocus in minutes with minimal code changes.

---

## 1. Automated Conversion with `hocus-ext port`

Run the CLI converter against any **MIT-licensed** Raycast extension directory:

```bash
npx hocus-ext port /path/to/raycast-extension extensions/<slug>
```

What `hocus-ext port` does automatically:
1. Verifies the source extension's license is `MIT`.
2. Converts Raycast's `package.json` (`commands`, `preferences`, `categories`, `keywords`, `platforms`) into `hocus.json` (`schema_version: 1`).
3. Scans `src/**/*.{ts,tsx}` to auto-detect required `permissions` (`network` hosts, `exec` binaries, `clipboard`, `secrets`, `ai`, `system`).
4. Rewrites `@raycast/api` → `@hocus/api` and `@raycast/utils` → `@hocus/utils` imports.
5. Preserves original MIT `LICENSE` copyright notices and populates `hocus.json`'s `attribution` block.
6. Prints any manual follow-up items (e.g., Node `child_process` or `node:fs` calls that need replacing).

After porting, always inspect `hocus.json`, tighten permissions, and run:

```bash
npx hocus-ext validate extensions/<slug> --strict
npx hocus-ext build extensions/<slug>
```

---

## 2. 1:1 API Mapping

### Components & UI

| `@raycast/api` | `@hocus/api` | Notes |
| --- | --- | --- |
| `List`, `List.Section`, `List.Item`, `List.Item.Detail`, `List.Dropdown`, `List.EmptyView` | Identical | Rendered with Hocus's native UI |
| `Grid`, `Grid.Section`, `Grid.Item`, `Grid.Dropdown`, `Grid.EmptyView` | Identical | Supports colors, images, masks, and aspect ratios |
| `Detail`, `Detail.Metadata.*` | Identical | Native Markdown + metadata sidebar |
| `Form`, `Form.TextField`, `Form.PasswordField`, `Form.TextArea`, `Form.Checkbox`, `Form.Dropdown`, `Form.DatePicker`, `Form.TagPicker`, `Form.FilePicker` | Identical | Native keyboard-first controls |
| `ActionPanel`, `ActionPanel.Section`, `ActionPanel.Submenu` | Identical | Opened with `Cmd+K` |
| `Action`, `Action.OpenInBrowser`, `Action.CopyToClipboard`, `Action.Paste`, `Action.Open`, `Action.ShowInFinder`, `Action.Push`, `Action.SubmitForm`, `Action.Trash` | Identical | Keyboard chords work identically |
| `Icon`, `Color`, `Image`, `Keyboard` | Identical | Adapts automatically to Hocus Liquid Glass themes |
| `Toast`, `showToast`, `showHUD`, `confirmAlert`, `Alert` | Identical | Native UI overlays |
| `Clipboard`, `LocalStorage`, `Cache` | Identical | Backed by OS clipboard + namespaced SQLite |
| `environment`, `getPreferenceValues`, `useNavigation` | Identical | Password prefs come from OS Keychain |
| `open`, `showInFinder`, `closeMainWindow`, `popToRoot`, `getSelectedText`, `getFrontmostApplication`, `getApplications`, `openExtensionPreferences` | Identical | Requires `permissions.system: true` where applicable |
| `AI.ask` | Identical | Uses user's configured Hocus AI provider (`permissions.ai: true`) |

### Hooks & Utilities

| `@raycast/utils` | `@hocus/utils` | Notes |
| --- | --- | --- |
| `useFetch` | Identical | Host must be in `permissions.network` |
| `usePromise`, `useCachedPromise`, `useCachedState` | Identical | Backed by Hocus SQLite `Cache` |
| `useForm`, `FormValidation` | Identical | Drop-in compatible |
| `useExec` | Identical | Binary must be in `permissions.exec` (strict binary allowlist, no shell) |
| `getFavicon`, `getAvatarIcon`, `showFailureToast` | Identical | Drop-in compatible |
| `runAppleScript` | Identical | Requires `"osascript"` in `permissions.exec` and `platforms: ["macos"]` |

---

## 3. Replacing Node-Only APIs for Hocus

Because Hocus runs extensions inside an embedded sandbox without Node.js, replace these Node APIs when porting:

| Node.js Pattern | Hocus Sandbox Replacement |
| --- | --- |
| `child_process.exec("gh pr list --json ...")` | `exec("gh", ["pr", "list", "--json", "..."])` from `@hocus/api` + `"exec": ["gh"]` |
| `fs.readFileSync(path, "utf8")` | `await fs.readTextFile(path)` from `@hocus/api` + narrow `permissions.fs_read` |
| `fs.writeFileSync(path, data)` | `await fs.writeTextFile(path, data)` or `LocalStorage` / `Cache` |
| `node-fetch` / `cross-fetch` / `axios` | Built-in standard `fetch(...)` or `useFetch(...)` + `permissions.network` |
| `crypto.randomUUID()` | Built-in Web Crypto `crypto.randomUUID()` |
| `os.homedir()` | Use `~/` prefixes in `fs.*` or `environment.supportPath` |
| Heavy npm packages only used for tiny helpers | Inline small pure-TS helpers or keep pure-ESM zero-Node deps bundled by `esbuild` |

---

## 4. MIT License & Attribution Requirements

When submitting a ported extension to `georgevibing/hocus-extensions`:

1. **MIT Only**: Confirm the upstream extension is licensed under **MIT**.
2. **Preserve Copyright**: Keep the original author's copyright notice in `extensions/<slug>/LICENSE`.
3. **Set `attribution` in `hocus.json`**:
   ```json
   "attribution": {
     "original_author": "Original Author",
     "original_repo": "https://github.com/raycast/extensions/tree/main/extensions/example",
     "original_license": "MIT"
   }
   ```
4. **Upgrade Icon to SVG**: Replace legacy PNG icons with a clean vector `assets/icon.svg` where feasible so it stays sharp on HiDPI displays.
