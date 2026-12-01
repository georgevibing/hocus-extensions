/**
 * `hocus-ext registry`: Validate & build every extension under `extensions/*`,
 * write `dist-registry/bundles/<slug>.hocus-ext`, `dist-registry/icons/*`,
 * `dist-registry/registry.json` (Hocus RegistryIndex schema), `dist-registry/index.html`,
 * and optionally update the Extension Directory table in `README.md`.
 */

import fs from "node:fs";
import path from "node:path";
import { buildExtension } from "./build.mjs";

export const DEFAULT_BASE_URL = "https://georgevibing.github.io/hocus-extensions";

const TABLE_START = "<!-- EXTENSIONS_TABLE_START -->";
const TABLE_END = "<!-- EXTENSIONS_TABLE_END -->";

function formatPermissionsSummary(perms = {}) {
  const badges = [];
  if (Array.isArray(perms.network) && perms.network.length > 0) {
    badges.push(`network(${perms.network.length})`);
  }
  if (Array.isArray(perms.exec) && perms.exec.length > 0) {
    badges.push(`exec(${perms.exec.join(", ")})`);
  }
  if (Array.isArray(perms.fs_read) && perms.fs_read.length > 0) {
    badges.push("fs_read");
  }
  if (Array.isArray(perms.fs_write) && perms.fs_write.length > 0) {
    badges.push("fs_write");
  }
  if (perms.clipboard) badges.push("clipboard");
  if (perms.secrets) badges.push("secrets");
  if (perms.ai) badges.push("ai");
  if (perms.system) badges.push("system");
  return badges.length > 0 ? badges.map((b) => `\`${b}\``).join(" ") : "`none`";
}

function escapeMd(text) {
  return String(text ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

const FEATURED_EXTENSION_IDS = [
  "github",
  "linear",
  "docker",
  "homebrew",
  "npm",
  "hacker-news",
  "obsidian",
  "port-manager",
  "kaomoji",
  "http-status-codes",
  "spotify",
  "weather",
];

function buildReadmeTable(entries) {
  if (entries.length === 0) {
    return `*0 extensions currently published in this branch. Run \`pnpm build:registry\` after adding extensions under \`extensions/\` to populate this table.*`;
  }

  const byId = new Map(entries.map((e) => [e.id, e]));
  const featured = FEATURED_EXTENSION_IDS.map((id) => byId.get(id)).filter(Boolean);
  for (const ext of entries) {
    if (featured.length >= 12) break;
    if (!featured.includes(ext)) featured.push(ext);
  }

  const lines = [
    `**${entries.length} extension${entries.length === 1 ? "" : "s"}** available in the [**Hocus Store**](${DEFAULT_BASE_URL}/) ([\`registry.json\`](${DEFAULT_BASE_URL}/registry.json)):`,
    "",
  ];

  if (entries.length > 12) {
    lines.push(
      "### Featured Highlights",
      "",
      "| Extension | Description | Permissions | Store |",
      "| --- | --- | --- | --- |",
    );

    for (const ext of featured) {
      lines.push(
        `| [**${escapeMd(ext.name)}**](extensions/${ext.id}) | ${escapeMd(ext.description)} | ${formatPermissionsSummary(ext.permissions)} | [Install](${DEFAULT_BASE_URL}/#${ext.id}) |`,
      );
    }

    lines.push(
      "",
      `<details>`,
      `<summary><strong>Browse all ${entries.length} extensions</strong></summary>`,
      "",
      "| Extension | Description | Commands | Permissions | Version | Store |",
      "| --- | --- | --- | --- | --- | --- |",
    );

    for (const ext of entries) {
      const cmdList = ext.commands.map((c) => `\`${c.title}\``).join(", ");
      lines.push(
        `| [**${escapeMd(ext.name)}**](extensions/${ext.id}) | ${escapeMd(ext.description)} | ${cmdList} | ${formatPermissionsSummary(ext.permissions)} | \`v${ext.version}\` | [Install](${DEFAULT_BASE_URL}/#${ext.id}) |`,
      );
    }

    lines.push("", `</details>`);
  } else {
    lines.push(
      "| Extension | Description | Commands | Permissions | Version | Store |",
      "| --- | --- | --- | --- | --- | --- |",
    );

    for (const ext of entries) {
      const cmdList = ext.commands.map((c) => `\`${c.title}\``).join(", ");
      lines.push(
        `| [**${escapeMd(ext.name)}**](extensions/${ext.id}) | ${escapeMd(ext.description)} | ${cmdList} | ${formatPermissionsSummary(ext.permissions)} | \`v${ext.version}\` | [Install](${DEFAULT_BASE_URL}/#${ext.id}) |`,
      );
    }
  }

  return lines.join("\n");
}

function buildRegistryLandingHtml(registry) {
  const jsonText = JSON.stringify(registry).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Hocus Extensions Store</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #080a10;
      --panel: rgba(255, 255, 255, 0.045);
      --border: rgba(255, 255, 255, 0.12);
      --copper: #f4b38a;
      --copper-deep: #e8875a;
      --text: #f3f4f6;
      --muted: #9ca3af;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
      background:
        radial-gradient(800px 420px at 15% -10%, rgba(232, 135, 90, 0.18), transparent 60%),
        radial-gradient(700px 420px at 85% 0%, rgba(96, 165, 250, 0.12), transparent 60%),
        var(--bg);
      color: var(--text);
      min-height: 100vh;
    }
    main { max-width: 1040px; margin: 0 auto; padding: 48px 24px 72px; }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 32px; }
    h1 { margin: 0; font-size: 32px; letter-spacing: -0.025em; }
    .sub { margin: 8px 0 0; color: var(--muted); font-size: 15px; }
    .links { display: flex; gap: 10px; flex-wrap: wrap; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px;
      border-radius: 10px; border: 1px solid var(--border); background: var(--panel);
      color: var(--text); text-decoration: none; font-size: 13px; font-weight: 500;
    }
    .btn.primary { border-color: rgba(244, 179, 138, 0.45); background: rgba(232, 135, 90, 0.16); color: #fff2e8; }
    .search {
      width: 100%; padding: 12px 16px; border-radius: 12px; border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.04); color: var(--text); font-size: 14px; margin-bottom: 24px;
      outline: none;
    }
    .search:focus { border-color: rgba(244, 179, 138, 0.55); }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    .card {
      border-radius: 16px; border: 1px solid var(--border); background: var(--panel);
      padding: 18px; display: flex; flex-direction: column; gap: 12px;
      backdrop-filter: blur(12px);
    }
    .card:target {
      border-color: rgba(244, 179, 138, 0.7);
      box-shadow: 0 0 0 1px rgba(244, 179, 138, 0.35);
    }
    .card-head { display: flex; align-items: center; gap: 12px; }
    .card-head img { width: 36px; height: 36px; border-radius: 9px; background: rgba(255,255,255,0.06); }
    .card-title { font-weight: 600; font-size: 16px; }
    .card-meta { color: var(--muted); font-size: 12px; font-family: ui-monospace, SFMono-Regular, monospace; }
    .card-desc { color: #d1d5db; font-size: 13.5px; line-height: 1.5; margin: 0; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; }
    .tag {
      font-size: 11px; font-family: ui-monospace, SFMono-Regular, monospace;
      padding: 3px 8px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.1);
      color: #d1d5db; background: rgba(255,255,255,0.03);
    }
    .empty { color: var(--muted); text-align: center; padding: 48px 16px; border: 1px dashed var(--border); border-radius: 16px; }
    footer { margin-top: 48px; color: var(--muted); font-size: 12.5px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
    footer a { color: var(--copper); text-decoration: none; }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <h1>Hocus Extensions Store</h1>
        <p class="sub">Zero Node.js · Sandboxed TypeScript extensions · SHA-256 verified bundles</p>
      </div>
      <div class="links">
        <a class="btn primary" href="https://gethocus.com">Get Hocus</a>
        <a class="btn" href="registry.json">registry.json</a>
        <a class="btn" href="https://github.com/georgevibing/hocus-extensions">GitHub</a>
      </div>
    </header>
    <input id="q" class="search" type="search" placeholder="Filter extensions by name, command, or keyword..." />
    <section id="grid" class="grid"></section>
    <footer>
      <span>Updated ${registry.updated_at} · ${registry.extensions.length} extensions</span>
      <span><a href="https://github.com/georgevibing/hocus-extensions/blob/main/CONTRIBUTING.md">Submit an extension</a></span>
    </footer>
  </main>
  <script>
    const REGISTRY = ${jsonText};
    const grid = document.getElementById("grid");
    const input = document.getElementById("q");
    function render(query) {
      const q = (query || "").trim().toLowerCase();
      const items = REGISTRY.extensions.filter((e) => {
        if (!q) return true;
        const hay = [e.id, e.name, e.description, e.author, ...(e.keywords || []), ...(e.commands || []).map((c) => c.title)].join(" ").toLowerCase();
        return hay.includes(q);
      });
      if (!items.length) {
        grid.innerHTML = '<div class="empty">No extensions match your filter yet.</div>';
        return;
      }
      grid.innerHTML = items.map((e) => {
        const kb = Math.max(1, Math.round((e.size_bytes || 0) / 1024));
        const cmds = (e.commands || []).map((c) => '<span class="tag">' + c.title.replace(/</g, "&lt;") + '</span>').join("");
        return '<article class="card" id="' + e.id.replace(/"/g, "&quot;") + '">' +
          '<div class="card-head">' +
            '<img src="' + e.icon_url + '" alt="" loading="lazy" />' +
            '<div><div class="card-title">' + e.name.replace(/</g, "&lt;") + '</div>' +
            '<div class="card-meta">v' + e.version + ' · @' + e.author + ' · ' + kb + ' KB</div></div>' +
          '</div>' +
          '<p class="card-desc">' + e.description.replace(/</g, "&lt;") + '</p>' +
          '<div class="tags">' + cmds + '</div>' +
        '</article>';
      }).join("");
    }
    input.addEventListener("input", (ev) => render(ev.target.value));
    render("");
  </script>
</body>
</html>
`;
}

export async function buildRegistry(options = {}) {
  const rootDir = path.resolve(options.rootDir || process.cwd());
  const extensionsDir = path.resolve(options.extensionsDir || path.join(rootDir, "extensions"));
  const outDir = path.resolve(options.outDir || path.join(rootDir, "dist-registry"));
  const bundlesDir = path.join(outDir, "bundles");
  const iconsDir = path.join(outDir, "icons");
  const baseUrl = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(bundlesDir, { recursive: true });
  fs.mkdirSync(iconsDir, { recursive: true });

  const dirs = fs.existsSync(extensionsDir)
    ? fs
        .readdirSync(extensionsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && !d.name.startsWith("."))
        .map((d) => path.join(extensionsDir, d.name))
        .filter((dir) => fs.existsSync(path.join(dir, "hocus.json")))
        .sort()
    : [];

  const nowIso = new Date().toISOString();
  const registryExtensions = [];

  for (const extDir of dirs) {
    const slug = path.basename(extDir);
    const outBundle = path.join(bundlesDir, `${slug}.hocus-ext`);
    const built = await buildExtension(extDir, {
      out: outBundle,
      minify: true,
      strict: options.strict ?? false,
    });

    const m = built.manifest;
    const iconSrc = path.join(extDir, m.icon);
    const iconExt = path.extname(iconSrc).toLowerCase() || ".svg";
    const iconFileName = `${m.id}${iconExt}`;
    fs.copyFileSync(iconSrc, path.join(iconsDir, iconFileName));
    const iconSvg = iconExt === ".svg" ? fs.readFileSync(iconSrc, "utf8").trim() : null;
    const bundleUrl = `${baseUrl}/bundles/${m.id}.hocus-ext`;

    registryExtensions.push({
      id: m.id,
      name: m.name,
      version: m.version,
      description: m.description,
      author: m.author,
      license: m.license,
      categories: m.categories ?? [],
      keywords: m.keywords ?? [],
      platforms: m.platforms ?? [],
      icon_svg: iconSvg,
      icon_url: `${baseUrl}/icons/${iconFileName}`,
      download_url: bundleUrl,
      source_url: `https://github.com/georgevibing/hocus-extensions/tree/main/extensions/${m.id}`,
      sha256: built.sha256,
      size_bytes: built.sizeBytes,
      permissions: {
        network: m.permissions?.network ?? [],
        exec: m.permissions?.exec ?? [],
        fs_read: m.permissions?.fs_read ?? [],
        fs_write: m.permissions?.fs_write ?? [],
        clipboard: Boolean(m.permissions?.clipboard),
        secrets: Boolean(m.permissions?.secrets),
        ai: Boolean(m.permissions?.ai),
        system: Boolean(m.permissions?.system),
      },
      commands: m.commands.map((c) => ({
        name: c.name,
        title: c.title,
        subtitle: c.subtitle ?? null,
        description: c.description ?? "",
        mode: c.mode,
        keywords: c.keywords ?? [],
      })),
      attribution: m.attribution ?? null,
      updated_at: nowIso,
    });
  }

  const registryIndex = {
    schema_version: 1,
    updated_at: nowIso,
    base_url: baseUrl,
    extensions: registryExtensions,
  };

  fs.writeFileSync(
    path.join(outDir, "registry.json"),
    JSON.stringify(registryIndex, null, 2) + "\n",
  );
  fs.writeFileSync(path.join(outDir, "index.html"), buildRegistryLandingHtml(registryIndex));

  // Optionally update README.md extension table
  let readmeUpdated = false;
  if (options.updateReadme) {
    const readmePath = path.join(rootDir, "README.md");
    if (fs.existsSync(readmePath)) {
      const content = fs.readFileSync(readmePath, "utf8");
      const startIdx = content.indexOf(TABLE_START);
      const endIdx = content.indexOf(TABLE_END);
      if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        const before = content.slice(0, startIdx + TABLE_START.length);
        const after = content.slice(endIdx);
        const table = buildReadmeTable(registryExtensions);
        fs.writeFileSync(readmePath, `${before}\n${table}\n${after}`);
        readmeUpdated = true;
      }
    }
  }

  return { outDir, registryIndex, readmeUpdated };
}
