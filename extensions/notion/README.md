# Notion

Search Notion pages and databases, jump to workspace views, and create new pages directly from Hocus.

## Commands
- **Search Notion**: Live workspace search via `api.notion.com/v1/search` plus zero-setup quick-jump links.
- **Create Notion Page**: Form to create a new page with content under any shared parent page.

## Permissions
- `network: ["api.notion.com"]`: Query and create Notion pages via the official Notion API.
- `secrets: true`: Securely store your optional Notion integration token in the OS Keychain.
- `clipboard: true`: Copy page URLs, Markdown links, and page IDs.
