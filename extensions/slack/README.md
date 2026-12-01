# Slack

Update your Slack status with one-click presets or a custom message and jump directly to your workspace.

## Commands
- **Set Slack Status**: Quick presets (In a meeting, Focus mode, Commuting, Out sick, Clear status), custom status form, and workspace links.

## Permissions
- `network: ["slack.com"]`: Update profile status via `slack.com/api/users.profile.set`.
- `secrets: true`: Store your optional Slack User OAuth token (`xoxp-...`) in the OS Keychain.
- `clipboard: true`: Copy status text and workspace links.
