# Bitwarden

Search your Bitwarden vault locally via the official `bw` CLI and copy credentials safely with concealed clipboard hints.

## Commands
- **Search Bitwarden Vault**: Filter vault items by type or favorite status, copy usernames, concealed passwords, and live TOTP codes, or sync your vault.

## Permissions
- `exec: ["bw"]`: Run the official Bitwarden CLI via strict binary allowlist (no shell).
- `secrets: true`: Securely store your optional `BW_SESSION` key in the OS Keychain.
- `clipboard: true`: Copy usernames, passwords (concealed), and TOTP codes.
