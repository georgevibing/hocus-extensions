# Tailscale

Inspect devices on your Tailscale tailnet and copy IPv4 addresses, MagicDNS hostnames, or ready-to-run SSH commands.

## Commands
- **Tailscale Devices**: Queries `tailscale status --json`, filters by online/exit-node state, and copies IPs or SSH commands.

## Permissions
- `exec`: `tailscale` (invoked directly with `["status", "--json"]`, no shell).
- `clipboard`: Copy IP addresses, MagicDNS hostnames, and SSH commands.
