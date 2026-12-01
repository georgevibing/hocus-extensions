# GIPHY

Search GIFs in a visual grid and copy direct GIF URLs or Markdown embeds (`![gif](...)`).

## Commands

- **Search GIFs**: Live GIPHY `<Grid>` search and trending feed via `api.giphy.com` when an API key is set, plus instant reaction and trending quick-links out of the box.

## Permissions

- `network: ["api.giphy.com", "*.giphy.com"]`: Queries GIPHY search/trending endpoints and displays GIF previews.
- `clipboard: true`: Copies GIF URLs and Markdown embeds.
- `secrets: true`: Stores the optional GIPHY API key in the OS Keychain.
