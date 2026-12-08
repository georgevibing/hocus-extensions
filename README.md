<p align="center">
  <img src="assets/banner.svg" alt="Hocus Extensions: Fast, native TypeScript extensions for Hocus" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/georgevibing/hocus-extensions/actions/workflows/pr-check.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/georgevibing/hocus-extensions/pr-check.yml?branch=main&style=flat-square&label=CI" alt="CI Status" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/license-MIT-E8875A?style=flat-square" alt="MIT License" />
  </a>
  <a href="https://georgevibing.github.io/hocus-extensions/">
    <img src="https://img.shields.io/badge/store-Browse%20Store-34D399?style=flat-square" alt="Browse Store" />
  </a>
  <a href="packages/api">
    <img src="https://img.shields.io/badge/SDK-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript SDK" />
  </a>
  <a href="CONTRIBUTING.md">
    <img src="https://img.shields.io/badge/PRs-welcome-F4B38A?style=flat-square" alt="PRs Welcome" />
  </a>
</p>

---

Official open-source extension store, TypeScript SDK (`@hocus/api`, `@hocus/utils`), and CLI (`hocus-ext`) for **[Hocus](https://gethocus.com)**. Explore all 60+ extensions in the **[Live Store](https://georgevibing.github.io/hocus-extensions/)**.

Write extensions in familiar TypeScript/JSX. Hocus runs them natively with Liquid Glass, themes, and keyboard navigation, with no Node.js required.

## Live Gallery

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/screenshots/store.png" alt="Hocus Extension Store" width="100%" />
      <br />
      <sub><strong>Extension Store</strong>: 1-click install with transparent permissions</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/screenshots/hacker-news.png" alt="Hacker News Extension" width="100%" />
      <br />
      <sub><strong>Hacker News</strong>: live stories with native Markdown detail</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/screenshots/kaomoji.png" alt="Kaomoji Grid Extension" width="100%" />
      <br />
      <sub><strong>Kaomoji Grid</strong>: instant multi-column visual picker</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/screenshots/http-status.png" alt="HTTP Status Codes Extension" width="100%" />
      <br />
      <sub><strong>HTTP Status Codes</strong>: offline reference with split preview</sub>
    </td>
  </tr>
</table>

## Why Hocus Extensions

- **No Node.js required:** 1-click installs from the built-in Store with zero local runtimes or `node_modules`.
- **Instant & zero idle memory:** extensions start immediately when opened and drop to 0 MB the moment you close them.
- **Permissions you can see and revoke:** every network host, CLI binary, and folder access is declared in `hocus.json` before install and toggleable in Settings.
- **Build with TypeScript or AI:** write standard TSX with `@hocus/api`, port MIT Raycast extensions in minutes, or describe a tool inside Hocus with **Create Extension with AI**.

## Build One in 15 Lines

```tsx
import { Action, ActionPanel, Icon, List } from "@hocus/api";

export default function Command() {
  return (
    <List searchBarPlaceholder="Search snippets...">
      <List.Item
        icon={Icon.Stars}
        title="Hello from Hocus"
        subtitle="Press Enter to copy"
        actions={<ActionPanel><Action.CopyToClipboard content="Hello from Hocus!" /></ActionPanel>}
      />
    </List>
  );
}
```

## Quickstart

```bash
# 1. Scaffold a new extension
npx hocus-ext init my-extension

# 2. Validate manifest, permissions, and icon
npx hocus-ext validate extensions/my-extension

# 3. Bundle TSX into a .hocus-ext archive
npx hocus-ext build extensions/my-extension
```

**No terminal handy?** Open Hocus and run **Create Extension with AI** to generate, review permissions for, and run a custom TSX extension right inside the launcher. See [docs/AI_CREATION.md](docs/AI_CREATION.md).

## Docs & Packages

- **[API Reference](docs/API.md):** `List`, `Grid`, `Detail`, `Form`, `ActionPanel`, hooks, host APIs, and `hocus.json` schema.
- **[Permissions & Sandbox](docs/PERMISSIONS.md):** Capability model, SSRF/loopback isolation, and Keychain secrets.
- **[Porting from Raycast](docs/PORTING_FROM_RAYCAST.md):** 1:1 API mapping, `hocus-ext port`, and MIT attribution guide.
- **[Creating Extensions with AI](docs/AI_CREATION.md):** Prompt patterns and workflow for the built-in AI creator.
- **[Contributing](CONTRIBUTING.md)** & **[Review Guidelines](REVIEW_GUIDELINES.md):** Submitting extensions to the official Store.

| Package | Path | Description |
| --- | --- | --- |
| `@hocus/api` | [`packages/api`](packages/api) | TypeScript definitions for UI components, actions, icons, and sandboxed host APIs |
| `@hocus/utils` | [`packages/utils`](packages/utils) | TypeScript definitions for `useFetch`, `usePromise`, `useCachedPromise`, `useExec`, `useForm`, and helpers |
| `hocus-ext` | [`packages/cli`](packages/cli) | CLI to scaffold, validate, bundle, port, and publish the Store index |

## Extension Directory

<!-- EXTENSIONS_TABLE_START -->
**60 extensions** available in the [**Hocus Store**](https://georgevibing.github.io/hocus-extensions/) ([`registry.json`](https://georgevibing.github.io/hocus-extensions/registry.json)):

### Featured Highlights

| Extension | Description | Permissions | Store |
| --- | --- | --- | --- |
| [**GitHub**](extensions/github) | Search GitHub repositories, issues, and pull requests with live previews and clone actions. | `network(1)` `clipboard` `secrets` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#github) |
| [**Linear**](extensions/linear) | Search Linear issues, filter by status, copy branch names, and file new issues. | `network(1)` `clipboard` `secrets` | [Install](https://georgevibing.github.io/hocus-extensions/#linear) |
| [**Docker**](extensions/docker) | Inspect and control local Docker containers, start Docker Desktop or OrbStack, and view live logs. | `exec(docker)` `clipboard` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#docker) |
| [**Homebrew**](extensions/homebrew) | Search Homebrew formulae and casks, inspect package details, and manage installed formulae. | `network(1)` `exec(brew)` `clipboard` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#homebrew) |
| [**npm Registry**](extensions/npm) | Search npm packages with version, score, install commands, and repository links. | `network(1)` `clipboard` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#npm) |
| [**Hacker News**](extensions/hacker-news) | Zero-setup live Hacker News reader for Front Page, Ask HN, Show HN, and Launch HN stories. | `network(1)` `clipboard` | [Install](https://georgevibing.github.io/hocus-extensions/#hacker-news) |
| [**Obsidian**](extensions/obsidian) | Search local Obsidian vault Markdown notes with live preview and quick-append to your daily note. | `fs_read` `fs_write` `clipboard` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#obsidian) |
| [**Port Manager**](extensions/port-manager) | Inspect listening TCP ports, identify owning processes, open localhost URLs, and kill processes. | `exec(lsof, kill)` `clipboard` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#port-manager) |
| [**Kaomoji**](extensions/kaomoji) | Zero-setup offline browser of 110+ categorized Japanese kaomoji. Press Enter to paste or Cmd+C to copy. | `clipboard` | [Install](https://georgevibing.github.io/hocus-extensions/#kaomoji) |
| [**HTTP Status Codes**](extensions/http-status-codes) | Complete offline HTTP status codes reference (1xx–5xx) with RFC definitions, causes, and header copy actions. | `clipboard` `system` | [Install](https://georgevibing.github.io/hocus-extensions/#http-status-codes) |
| [**Spotify**](extensions/spotify) | Control Spotify playback on macOS, inspect the current track, copy track links, and open Spotify Web. | `exec(osascript)` `clipboard` | [Install](https://georgevibing.github.io/hocus-extensions/#spotify) |
| [**Weather**](extensions/weather) | Zero-setup keyless live weather and 5-day forecast for any city via Open-Meteo with saved favorites. | `network(2)` `clipboard` | [Install](https://georgevibing.github.io/hocus-extensions/#weather) |

<details>
<summary><strong>Browse all 60 extensions</strong></summary>

| Extension | Description | Commands | Permissions | Version | Store |
| --- | --- | --- | --- | --- | --- |
| [**1Password**](extensions/1password) | Search 1Password vault items via the official op CLI, copy credentials securely, or open items in 1Password. | `Search 1Password Items` | `exec(op)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#1password) |
| [**Apple Music**](extensions/apple-music) | Control Apple Music playback on macOS, inspect Now Playing, and copy track details. | `Apple Music Controls`, `Toggle Play/Pause` | `exec(osascript)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#apple-music) |
| [**Apple Reminders**](extensions/apple-reminders) | View incomplete Apple Reminders, mark items complete, and create new reminders on macOS. | `My Apple Reminders`, `Create Apple Reminder` | `exec(osascript)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#apple-reminders) |
| [**AWS Console**](extensions/aws-console) | Instant zero-setup search across 70+ AWS Console services with region-aware deep-links. | `AWS Console Services` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#aws-console) |
| [**Bitwarden**](extensions/bitwarden) | Search your Bitwarden vault via the official bw CLI and securely copy usernames, passwords, and TOTP codes. | `Search Bitwarden Vault` | `exec(bw)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#bitwarden) |
| [**Bundlephobia**](extensions/bundlephobia) | Check minified & gzipped bundle sizes, tree-shakeability, and dependency counts for npm packages. | `Check npm Bundle Size` | `network(2)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#bundlephobia) |
| [**Can I Use**](extensions/caniuse) | Check browser compatibility for modern CSS, JavaScript, and Web API features offline or live. | `Check Browser Compatibility` | `network(1)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#caniuse) |
| [**Chmod Calculator**](extensions/chmod-calculator) | Convert octal and symbolic Unix file permissions, inspect Owner/Group/Other bits, and copy chmod commands. | `Chmod Calculator` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#chmod-calculator) |
| [**Cloudflare**](extensions/cloudflare) | Browse Cloudflare zones and jump directly to DNS, Workers, Pages, and R2 dashboards. | `Cloudflare Zones & Dashboards` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#cloudflare) |
| [**Coffee**](extensions/coffee) | Keep your Mac awake with an instant toggle or timed caffeinate presets. | `Toggle Keep Awake`, `Coffee Presets` | `exec(caffeinate, pkill, pgrep)` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#coffee) |
| [**crates.io**](extensions/crates-io) | Search Rust crates on crates.io, copy Cargo.toml dependencies, and open docs.rs. | `Search Rust Crates` | `network(1)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#crates-io) |
| [**Cron Explainer**](extensions/cron-explainer) | Explain any 5-field cron expression in plain English, preview upcoming run times, and browse 28+ presets. | `Explain Cron Expression` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#cron-explainer) |
| [**Cursor Projects**](extensions/cursor-projects) | Search and open recent Cursor editor folders and workspaces. | `Search Cursor Projects` | `exec(cursor)` `fs_read` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#cursor-projects) |
| [**DNS Lookup**](extensions/dns-lookup) | Live DNS record lookup (A, AAAA, CNAME, MX, TXT, NS, SOA, CAA) via Cloudflare DNS-over-HTTPS. | `DNS Lookup` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#dns-lookup) |
| [**Docker**](extensions/docker) | Inspect and control local Docker containers, start Docker Desktop or OrbStack, and view live logs. | `Manage Docker Containers` | `exec(docker)` `clipboard` `system` | `v1.0.1` | [Install](https://georgevibing.github.io/hocus-extensions/#docker) |
| [**Figma**](extensions/figma) | Search Figma team projects and files, or jump straight to New Design, FigJam, and Figma Community. | `Figma Files` | `network(3)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#figma) |
| [**GIPHY**](extensions/giphy) | Search GIFs in a visual grid, copy GIF URLs or Markdown embeds, and browse trending reactions. | `Search GIFs` | `network(2)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#giphy) |
| [**Git Repositories**](extensions/git-repos) | Scan local workspace folders for Git repositories, show current branches, and open in Finder or Terminal. | `Search Local Git Repositories` | `exec(git)` `fs_read` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#git-repos) |
| [**GitHub**](extensions/github) | Search GitHub repositories, issues, and pull requests with live previews and clone actions. | `Search GitHub Repositories`, `Search GitHub Issues & PRs` | `network(1)` `clipboard` `secrets` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#github) |
| [**GitLab**](extensions/gitlab) | Search GitLab public and personal projects, open merge requests, and copy clone URLs. | `Search GitLab Projects` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#gitlab) |
| [**Gitmoji**](extensions/gitmoji) | Search and copy 74 official Gitmoji commit prefixes by emoji, shortcode, or meaning. | `Search Gitmoji` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#gitmoji) |
| [**Google Drive**](extensions/google-drive) | Zero-setup Google Workspace quick launcher for Docs, Sheets, Slides, Forms, Keep, Meet, Calendar, and optional live Drive search. | `Google Workspace Quick Actions` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#google-drive) |
| [**Hacker News**](extensions/hacker-news) | Zero-setup live Hacker News reader for Front Page, Ask HN, Show HN, and Launch HN stories. | `Hacker News Stories` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#hacker-news) |
| [**Homebrew**](extensions/homebrew) | Search Homebrew formulae and casks, inspect package details, and manage installed formulae. | `Search Homebrew Formulae`, `Installed Homebrew Formulae` | `network(1)` `exec(brew)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#homebrew) |
| [**HTTP Status Codes**](extensions/http-status-codes) | Complete offline HTTP status codes reference (1xx–5xx) with RFC definitions, causes, and header copy actions. | `Search HTTP Status Codes` | `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#http-status-codes) |
| [**Jira**](extensions/jira) | Search Jira Cloud issues via JQL, copy issue keys, and create new Jira tickets. | `Search Jira Issues`, `Create Jira Issue` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#jira) |
| [**Kaomoji**](extensions/kaomoji) | Zero-setup offline browser of 110+ categorized Japanese kaomoji. Press Enter to paste or Cmd+C to copy. | `Search Kaomoji` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#kaomoji) |
| [**Linear**](extensions/linear) | Search Linear issues, filter by status, copy branch names, and file new issues. | `Search Linear Issues`, `Create Linear Issue` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#linear) |
| [**Lucide Icons**](extensions/lucide-icons) | Zero-setup offline browser of 125+ Lucide icons. Copy icon names, React JSX components, SVG markup, or CDN URLs. | `Search Lucide Icons` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#lucide-icons) |
| [**MDN Web Docs**](extensions/mdn-docs) | Search MDN Web Docs for HTML, CSS, JavaScript, and Web API references with detail previews. | `Search MDN Web Docs` | `network(1)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#mdn-docs) |
| [**Notion**](extensions/notion) | Search Notion pages and databases, jump to workspace views, and create new pages. | `Search Notion`, `Create Notion Page` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#notion) |
| [**npm Registry**](extensions/npm) | Search npm packages with version, score, install commands, and repository links. | `Search npm Packages` | `network(1)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#npm) |
| [**Obsidian**](extensions/obsidian) | Search local Obsidian vault Markdown notes with live preview and quick-append to your daily note. | `Search Obsidian Notes`, `Append to Daily Note` | `fs_read` `fs_write` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#obsidian) |
| [**Port Manager**](extensions/port-manager) | Inspect listening TCP ports, identify owning processes, open localhost URLs, and kill processes. | `Inspect Listening Ports` | `exec(lsof, kill)` `clipboard` `system` | `v1.0.1` | [Install](https://georgevibing.github.io/hocus-extensions/#port-manager) |
| [**Product Hunt**](extensions/product-hunt) | Browse today's featured Product Hunt launches via GraphQL API v2 and curated quick links. | `Featured Products` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#product-hunt) |
| [**Public Holidays**](extensions/public-holidays) | Zero-setup keyless upcoming public holidays for 45+ countries with day countdowns via Nager.Date. | `Public Holidays` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#public-holidays) |
| [**PyPI**](extensions/pypi) | Search Python packages on PyPI, inspect metadata, and copy pip or uv install commands. | `Search Python Packages` | `network(1)` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#pypi) |
| [**Raindrop.io**](extensions/raindrop) | Search your Raindrop.io bookmarks with collection and tag badges, previews, and Markdown link copy. | `Search Raindrop Bookmarks` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#raindrop) |
| [**Readwise**](extensions/readwise) | Search your Readwise highlights and notes with Markdown previews and instant citation copy. | `Search Readwise Highlights` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#readwise) |
| [**Reddit**](extensions/reddit) | Zero-setup Reddit reader for browsing hot posts across developer, design, and tech subreddits. | `Browse Reddit` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#reddit) |
| [**Regex Cheatsheet & Tester**](extensions/regex-cheatsheet) | Categorized regular expression token cheatsheet, ready-to-use patterns, and an interactive regex tester. | `Regex Cheatsheet`, `Regex Tester` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#regex-cheatsheet) |
| [**RSS Reader**](extensions/rss-reader) | Zero-setup RSS and Atom feed reader with curated tech feeds and custom subscriptions persisted locally. | `Read RSS Feeds`, `Add RSS Feed` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#rss-reader) |
| [**Slack**](extensions/slack) | Set Slack status presets, create custom statuses, and quickly open workspace views. | `Set Slack Status` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#slack) |
| [**Speedtest**](extensions/speedtest) | Measure download speed, upload speed, and latency using macOS networkQuality with Cloudflare fallback. | `Run Speedtest` | `network(1)` `exec(networkQuality)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#speedtest) |
| [**Spotify**](extensions/spotify) | Control Spotify playback on macOS, inspect the current track, copy track links, and open Spotify Web. | `Spotify Controls`, `Toggle Play/Pause` | `exec(osascript)` `clipboard` | `v1.0.1` | [Install](https://georgevibing.github.io/hocus-extensions/#spotify) |
| [**Stripe Dashboard**](extensions/stripe-dashboard) | Quick-jump Stripe Dashboard Test/Live pages and search live Stripe customers. | `Stripe Dashboard & Customers` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#stripe-dashboard) |
| [**Supabase**](extensions/supabase) | Browse Supabase projects and jump straight to Table Editor, SQL, Auth, Storage, and Logs. | `Supabase Projects` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#supabase) |
| [**Tailscale**](extensions/tailscale) | List Tailscale tailnet devices, check online status, and copy IPs, MagicDNS names, or SSH commands. | `Tailscale Devices` | `exec(tailscale)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#tailscale) |
| [**Thesaurus**](extensions/thesaurus) | Keyless synonyms, antonyms, sounds-like words, and rhymes lookup powered by Datamuse. | `Thesaurus Lookup` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#thesaurus) |
| [**Todoist**](extensions/todoist) | View, filter, complete, and quickly add Todoist tasks with priority badges and natural-language due dates. | `Todoist Tasks`, `Quick Add Todoist Task` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#todoist) |
| [**Unsplash**](extensions/unsplash) | Browse high-resolution Unsplash photography in a visual grid and copy URLs or attribution. | `Search Unsplash Photos` | `network(2)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#unsplash) |
| [**Urban Dictionary**](extensions/urban-dictionary) | Zero-setup slang lookup on Urban Dictionary with full definitions, example usage, and vote counts. | `Define Slang` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#urban-dictionary) |
| [**Vercel**](extensions/vercel) | Browse Vercel deployments and projects, copy preview URLs, and inspect build logs. | `Vercel Deployments` | `network(1)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#vercel) |
| [**VS Code Projects**](extensions/vscode-projects) | Search and open recent Visual Studio Code folders and workspaces. | `Search VS Code Projects` | `exec(code)` `fs_read` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#vscode-projects) |
| [**Weather**](extensions/weather) | Zero-setup keyless live weather and 5-day forecast for any city via Open-Meteo with saved favorites. | `Weather Forecast` | `network(2)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#weather) |
| [**WHOIS Lookup**](extensions/whois-lookup) | Live RDAP / WHOIS domain registration, registrar, nameservers, and expiry lookup. | `WHOIS / RDAP Lookup` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#whois-lookup) |
| [**Wikipedia**](extensions/wikipedia) | Zero-setup Wikipedia search with instant article summaries, metadata previews, and citation copy. | `Search Wikipedia` | `network(1)` `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#wikipedia) |
| [**World Clock**](extensions/world-clock) | Live world clock across 38+ global cities with pinned favorites, relative offsets, and instant time copying. | `World Clock` | `clipboard` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#world-clock) |
| [**YouTube**](extensions/youtube) | Search YouTube videos, copy watch or embed links, and jump to Subscriptions, Watch Later, and YouTube Music. | `Search YouTube` | `network(2)` `clipboard` `secrets` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#youtube) |
| [**Zed Projects**](extensions/zed-projects) | Search, bookmark, and open recent Zed editor projects and workspaces. | `Search Zed Projects` | `exec(zed)` `fs_read` `clipboard` `system` | `v1.0.0` | [Install](https://georgevibing.github.io/hocus-extensions/#zed-projects) |

</details>
<!-- EXTENSIONS_TABLE_END -->

## License

MIT © 2026 [georgevibing](https://github.com/georgevibing) and contributors. See [LICENSE](LICENSE).
