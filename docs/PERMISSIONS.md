# Permissions & Capability Sandbox

Hocus runs every extension inside an embedded, isolated sandbox with a strict **deny-by-default** capability model enforced outside the JavaScript runtime.

Unlike Node.js-based launcher extensions(which inherit ambient access to your filesystem, network, environment variables, and shell) a Hocus extension can only access what it explicitly declares in `hocus.json` and what the user permits.

---

## Capability Matrix

Declare permissions under `"permissions"` in `hocus.json`:

```json
{
  "permissions": {
    "network": ["api.github.com"],
    "exec": ["gh", "git"],
    "fs_read": ["~/.config/gh"],
    "fs_write": [],
    "clipboard": true,
    "secrets": true,
    "ai": false,
    "system": true
  }
}
```

| Capability | Type | Default | Enforced Behavior |
| --- | --- | --- | --- |
| `network` | `string[]` | `[]` | Allowlist of hostnames (`"api.github.com"`, `"*.npmjs.org"`, or `"*"` for public web). Every `fetch()` and `useFetch()` URL is verified before connecting. |
| `exec` | `string[]` | `[]` | Strict binary allowlist of bare CLI names (`["git", "brew", "docker"]`). Executed directly with **no shell**. |
| `fs_read` | `string[]` | `[]` | Allowed directory prefixes (`~` expanded) for `fs.readTextFile`, `fs.readDir`, `fs.exists`, `fs.stat`. |
| `fs_write` | `string[]` | `[]` | Allowed directory prefixes for `fs.writeTextFile`, `fs.mkdir`, `fs.remove`. |
| `clipboard` | `boolean` | `false` | Grants `Clipboard.copy`, `Clipboard.paste`, `Clipboard.readText`, `Clipboard.read`, `Clipboard.clear`. |
| `secrets` | `boolean` | `false` | Grants reading `kind: "password"` preferences from the OS Keychain. |
| `ai` | `boolean` | `false` | Grants `AI.ask(...)` through the user's configured Hocus AI provider. |
| `system` | `boolean` | `false` | Grants `open`, `showInFinder`, `getSelectedText`, `getFrontmostApplication`, `getApplications`. |

> **Always available without permissions:** `LocalStorage`, `Cache`, `environment.supportPath` (the extension's isolated data directory), `showToast`, `showHUD`, `confirmAlert`, and declarative UI rendering.

---

## Built-In Host Protections

### 1. SSRF & Loopback Isolation
Wildcard network entries (`"*"`) **never** match loopback or cloud metadata addresses:
- `localhost`
- `127.0.0.0/8`
- `::1`
- `169.254.0.0/16` (link-local / cloud metadata)

If an extension legitimately talks to a local daemon (e.g., Ollama on `localhost`), it must explicitly list `"localhost"` or `"127.0.0.1"` in `permissions.network`, which is highlighted to the user before installation.

### 2. Zero Shell Injection (Strict Binary Allowlist)
`exec("git", ["status", "--porcelain"])` passes arguments directly to the allowlisted executable, never through `/bin/sh -c` or `cmd.exe /c`.
- CI and Store review disallow shell interpreters (`sh`, `bash`, `zsh`, `fish`, `cmd`, `powershell`, `pwsh`) in `permissions.exec`.
- Environment variables passed to child processes are sanitized so secrets from other extensions are never leaked.

### 3. Path Canonicalization & Jail
Before any `fs.*` call executes, Hocus resolves symlinks and normalizes paths to prevent `..` traversal escapes outside `permissions.fs_read`, `permissions.fs_write`, or `environment.supportPath`.

### 4. OS Keychain Secret Storage
Preferences declared with `"kind": "password"` are stored exclusively in the OS Keychain (macOS Keychain / Windows Credential Manager / Linux Secret Service). They are never serialized to plaintext JSON settings files, and Hocus denies reading them unless `permissions.secrets` is `true`.

### 5. Resource Limits & Lifecycle
- **Bounded memory**: Each extension runs inside a bounded memory sandbox.
- **Zero idle footprint**: The isolated sandbox is torn down when the user closes or leaves the command, reclaiming 100% of memory (`0 MB` idle).
- **Per-extension revocation**: Users can revoke any capability (e.g., `network` or `exec`) for an installed extension in **Hocus Settings → Extensions** without uninstalling it.

---

## Designing Least-Privilege Manifests

1. **Prefer `Cache` / `LocalStorage` over `fs_write`**: You almost never need `fs_write` just to save extension state or favorites.
2. **Pin exact API hosts**: Use `["api.linear.app"]` instead of `["*"]`.
3. **Avoid unused flags**: If your command only renders a list with `<Action.CopyToClipboard>`, set `clipboard: true` and leave `system: false`, `secrets: false`, `ai: false`.
4. **Document every capability**: Explain why each permission is requested in your extension's `README.md` and Pull Request description.
