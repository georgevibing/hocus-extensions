# 1Password

Search your 1Password items via the official `op` CLI, copy credentials securely, or open items in the 1Password app.

## Commands
- **Search 1Password Items**: List vault items with `op item list --format=json`, copy concealed passwords, usernames, and one-time passwords, or jump straight to 1Password.

## Permissions
- `exec: ["op"]`: Execute the official 1Password CLI via strict binary allowlist (no shell).
- `clipboard: true`: Copy passwords (concealed), usernames, OTP codes, and item IDs.
- `system: true`: Open items directly in the desktop app via `onepassword://` deep links.
