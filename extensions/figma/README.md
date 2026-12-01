# Figma

Browse Figma team projects and files or launch new Design files, FigJam boards, and Community resources.

## Commands

- **Figma Files**: Lists recent files from configured Figma teams via `api.figma.com/v1` and provides instant quick-jumps to New Design, New FigJam, Slides, Drafts, and Figma Community.

## Permissions

- `network: ["api.figma.com", "*.figma.com", "s3-alpha-sig.figma.com"]`: Fetches Figma user/team projects, files, and thumbnails.
- `clipboard: true`: Copies Figma file URLs and keys.
- `secrets: true`: Stores the optional Figma Personal Access Token in the OS Keychain.
