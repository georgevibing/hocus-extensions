# Product Hunt

Browse featured Product Hunt launches via GraphQL API v2 alongside curated quick links to Today, Topics, and Leaderboards.

## Commands
- **Featured Products**: Live launch list with upvotes, topics, and detail previews (with optional API token) plus instant quick links.

## Permissions
- `network: ["api.producthunt.com"]`: Query featured launches via `api.producthunt.com/v2/api/graphql`.
- `secrets: true`: Store your optional Product Hunt developer token in the OS Keychain.
- `clipboard: true`: Copy launch and topic URLs.
