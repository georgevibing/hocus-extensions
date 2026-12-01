# Hocus Extensions API Reference

Hocus extensions are authored in TypeScript/TSX against `@hocus/api` and `@hocus/utils`. At runtime, Hocus compiles local TSX instantly with its built-in TypeScript compiler, executes the bundle inside an isolated sandbox (instant launch, bounded memory sandbox, `0 MB` idle), and renders every component with Hocus's native renderer (inheriting Liquid Glass, themes, keyboard chords, and accessibility).

---

## 1. Manifest (`hocus.json`)

Every extension lives in its own folder with a `hocus.json` manifest at the root:

```json
{
  "schema_version": 1,
  "id": "my-extension",
  "name": "My Extension",
  "version": "1.0.0",
  "description": "Search items and act on them fast.",
  "author": "yourname",
  "license": "MIT",
  "icon": "assets/icon.svg",
  "categories": ["Developer Tools"],
  "keywords": ["search", "dev"],
  "platforms": [],
  "permissions": {
    "network": ["api.example.com"],
    "exec": [],
    "fs_read": [],
    "fs_write": [],
    "clipboard": true,
    "secrets": true,
    "ai": false,
    "system": true
  },
  "preferences": [
    {
      "name": "apiToken",
      "title": "API Token",
      "description": "Personal access token stored in OS Keychain.",
      "kind": "password",
      "required": true,
      "placeholder": "tok_..."
    }
  ],
  "commands": [
    {
      "name": "search",
      "title": "Search Items",
      "subtitle": "My Extension",
      "description": "Search and open items.",
      "mode": "view",
      "entry": "src/index.tsx",
      "keywords": ["items", "lookup"]
    }
  ]
}
```

### Manifest Field Reference

| Field | Required | Description |
| --- | --- | --- |
| `schema_version` | Yes | Must be `1`. |
| `id` | Yes | Lowercase slug (`[a-z0-9-]`, 2–64 chars). Must match directory name under `extensions/<id>`. |
| `name` | Yes | Human-readable extension title. |
| `version` | Yes | Semantic version (`MAJOR.MINOR.PATCH`). |
| `description` | Yes | Concise summary displayed in the Hocus Store. |
| `author` | Yes | GitHub handle or author name. |
| `license` | Yes | `"MIT"` for the official Store. |
| `icon` | Yes | Relative path to a square SVG (preferred) or PNG inside the extension folder. |
| `categories` | No | Store categories (e.g., `["Developer Tools"]`, `["Productivity"]`). |
| `keywords` | No | Extra search terms for root search and Store discovery. |
| `platforms` | No | Empty `[]` for all platforms, or a subset of `["macos", "windows", "linux"]`. |
| `permissions` | No | Explicit sandbox capabilities. See [PERMISSIONS.md](PERMISSIONS.md). |
| `preferences` | No | User settings (`textfield`, `password`, `checkbox`, `dropdown`). `password` requires `permissions.secrets: true`. |
| `commands` | Yes | One or more commands with `name`, `title`, `mode` (`"view" \| "no-view" \| "menu-bar"`), and relative `entry` path. |
| `attribution` | Ports | Required for MIT ports: `{ original_author, original_repo, original_license }`. |

---

## 2. Declarative UI Components (`@hocus/api`)

### `<List>`

Virtualized, fuzzy-searchable list with optional split detail pane and search bar dropdown.

```tsx
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";

export default function Command() {
  return (
    <List
      isLoading={false}
      isShowingDetail={false}
      filtering={true}
      searchBarPlaceholder="Search repositories..."
      onSearchTextChange={(text) => {}}
      searchBarAccessory={
        <List.Dropdown tooltip="Filter" value="all" onChange={(val) => {}}>
          <List.Dropdown.Item title="All" value="all" />
          <List.Dropdown.Item title="Open" value="open" />
        </List.Dropdown>
      }
    >
      <List.Section title="Results" subtitle="1 item">
        <List.Item
          id="hocus"
          icon={Icon.Globe}
          title="hocus"
          subtitle="Fast native launcher"
          keywords={["launcher", "native"]}
          accessories={[
            { text: "★ 1.2k" },
            { tag: { value: "Native", color: Color.Orange } },
          ]}
          detail={
            <List.Item.Detail
              markdown="# Hocus\nFast native launcher with Liquid Glass."
              metadata={
                <List.Item.Detail.Metadata>
                  <List.Item.Detail.Metadata.Label title="Platform" text="macOS" />
                  <List.Item.Detail.Metadata.Separator />
                  <List.Item.Detail.Metadata.Link
                    title="Website"
                    text="gethocus.com"
                    target="https://gethocus.com"
                  />
                </List.Item.Detail.Metadata>
              }
            />
          }
          actions={
            <ActionPanel>
              <Action.OpenInBrowser url="https://gethocus.com" />
              <Action.CopyToClipboard
                title="Copy URL"
                content="https://gethocus.com"
              />
            </ActionPanel>
          }
        />
      </List.Section>
      <List.EmptyView
        icon={Icon.MagnifyingGlass}
        title="Nothing found"
        description="Try another query."
      />
    </List>
  );
}
```

### `<Grid>`

Multi-column visual grid for colors, icons, emojis, and thumbnails.

```tsx
import { Action, ActionPanel, Grid } from "@hocus/api";

export default function ColorGrid() {
  return (
    <Grid columns={5} inset={Grid.Inset.Medium} searchBarPlaceholder="Search colors...">
      <Grid.Section title="Brand">
        <Grid.Item
          id="copper"
          title="Copper"
          subtitle="#E8875A"
          content={{ color: "#E8875A" }}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard content="#E8875A" />
            </ActionPanel>
          }
        />
      </Grid.Section>
    </Grid>
  );
}
```

### `<Detail>`

Rich Markdown document view with an optional structured `<Detail.Metadata>` sidebar.

```tsx
import { Action, ActionPanel, Color, Detail } from "@hocus/api";

export default function PackageDetail() {
  return (
    <Detail
      navigationTitle="Package Info"
      markdown={`# @hocus/api\n\nNative UI components running in **Hocus's embedded sandbox**.`}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Version" text="0.1.0" />
          <Detail.Metadata.TagList title="License">
            <Detail.Metadata.TagList.Item text="MIT" color={Color.Green} />
          </Detail.Metadata.TagList>
          <Detail.Metadata.Link
            title="Docs"
            text="hocus-extensions"
            target="https://github.com/georgevibing/hocus-extensions"
          />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Version" content="0.1.0" />
        </ActionPanel>
      }
    />
  );
}
```

### `<Form>`

Keyboard-first structured input form supporting text fields, password fields, text areas, checkboxes, date pickers, dropdowns, tag pickers, and file pickers.

```tsx
import { Action, ActionPanel, Form } from "@hocus/api";

export default function CreateIssueForm() {
  return (
    <Form
      navigationTitle="Create Issue"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Create Issue"
            onSubmit={(values) => {
              // values.title, values.body, values.priority, values.urgent
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField id="title" title="Title" placeholder="Bug summary" />
      <Form.TextArea id="body" title="Description" placeholder="Steps to reproduce..." />
      <Form.Dropdown id="priority" title="Priority" defaultValue="medium">
        <Form.Dropdown.Item value="high" title="High" />
        <Form.Dropdown.Item value="medium" title="Medium" />
        <Form.Dropdown.Item value="low" title="Low" />
      </Form.Dropdown>
      <Form.Checkbox id="urgent" label="Mark urgent" defaultValue={false} />
      <Form.Separator />
      <Form.Description title="Shortcut" text="Press Cmd+Enter to submit." />
    </Form>
  );
}
```

### `<ActionPanel>` & `<Action>`

- `<Action title="..." icon={Icon.Star} shortcut={{ modifiers: ["cmd"], key: "r" }} style={Action.Style.Destructive} onAction={() => {}} />`
- `<Action.OpenInBrowser title="Open in Browser" url="https://..." />`
- `<Action.CopyToClipboard title="Copy" content="..." concealed={false} />`
- `<Action.Paste title="Paste" content="..." />`
- `<Action.Open title="Open" target="/path/or/url" />`
- `<Action.ShowInFinder path="/path/to/file" />`
- `<Action.Push title="Inspect" target={<Detail markdown="..." />} />`
- `<Action.SubmitForm title="Submit" onSubmit={(values) => {}} />`
- `<Action.Trash paths="/path/to/file" />`
- `<ActionPanel.Section title="Danger Zone">...</ActionPanel.Section>`
- `<ActionPanel.Submenu title="More">...</ActionPanel.Submenu>`

### `no-view` Commands

Commands with `"mode": "no-view"` run an async default export without opening a view, ideal for instant generators, toggles, and clipboard utilities:

```ts
import { Clipboard, showHUD } from "@hocus/api";

export default async function Command() {
  const id = crypto.randomUUID();
  await Clipboard.copy(id);
  await showHUD(`Copied ${id}`);
}
```

---

## 3. Hooks & Utilities (`react` & `@hocus/utils`)

### React Hooks
`useState`, `useEffect`, `useLayoutEffect`, `useMemo`, `useCallback`, `useRef`, `useReducer`, `createContext`, `useContext`.

### Navigation
```ts
import { useNavigation } from "@hocus/api";
const { push, pop } = useNavigation();
```

### `@hocus/utils`

| Utility | Purpose |
| --- | --- |
| `useFetch<T>(url, options)` | HTTP(S) fetch with loading, cancellation, error toasts, `revalidate`, and optimistic `mutate`. |
| `usePromise(fn, args, options)` | Track any async function's `{ isLoading, data, error, revalidate, mutate }`. |
| `useCachedPromise(fn, args, options)` | Like `usePromise`, backed by Hocus's SQLite `Cache` for instant `<2 ms` first render. |
| `useCachedState<T>(key, initial)` | `useState` persisted in SQLite `Cache` across command runs. |
| `useExec(bin, args, options)` | Run an allowlisted CLI binary (strict binary allowlist, no shell) and bind parsed output to state. |
| `useForm({ onSubmit, initialValues, validation })` | Manage `<Form>` bindings (`itemProps`), validation (`FormValidation.Required`), and submit handling. |
| `getFavicon(url, options?)` | Crisp website favicon image descriptor. |
| `getAvatarIcon(text, options?)` | Circular initials avatar icon. |
| `showFailureToast(error, options?)` | Standardized failure toast formatter. |
| `runAppleScript(script, args?, options?)` | macOS AppleScript/JXA execution via allowlisted `osascript`. |

---

## 4. Host APIs (`@hocus/api`)

| API | Description | Required Permission |
| --- | --- | --- |
| `getPreferenceValues<T>()` | Typed preferences from `hocus.json`. Password preferences resolve from OS Keychain. | `secrets: true` for `password` kind |
| `LocalStorage` | Async namespaced SQLite key/value store (`getItem`, `setItem`, `removeItem`, `allItems`, `clear`). | None (always available) |
| `Cache` | Synchronous LRU SQLite cache (`new Cache({ namespace })`). | None (always available) |
| `Clipboard` | `copy`, `paste`, `readText`, `read`, `clear`. | `clipboard: true` |
| `showToast` / `showHUD` / `confirmAlert` | Native status toasts, floating HUD pills, and confirmation dialogs. | None |
| `open`, `showInFinder`, `getSelectedText`, `getFrontmostApplication`, `getApplications` | Host desktop integration. | `system: true` |
| `closeMainWindow`, `popToRoot`, `openExtensionPreferences` | Hocus window navigation helpers. | None |
| `exec(binary, args, options?)` | Strict binary allowlist execution (no shell) returning `{ stdout, stderr, exitCode }`. | `exec: ["<binary>"]` |
| `fs` | `readTextFile`, `writeTextFile`, `readDir`, `exists`, `stat`, `mkdir`, `remove`. | `fs_read` / `fs_write` (always allowed in `environment.supportPath`) |
| `AI.ask(prompt, options?)` | Query the user's configured Hocus AI provider. | `ai: true` |
| `environment` | `{ extensionName, commandName, commandMode, supportPath, assetsPath, appearance, isDevelopment, platform, hocusVersion, launchType }`. | None |

Full TypeScript declarations live in [`packages/api/src/index.d.ts`](../packages/api/src/index.d.ts) and [`packages/utils/src/index.d.ts`](../packages/utils/src/index.d.ts).
