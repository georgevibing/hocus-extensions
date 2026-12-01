/**
 * `hocus-ext port <raycast-ext-dir> <out-dir>`: Convert an MIT-licensed Raycast
 * extension into a Hocus extension with `hocus.json`, auto-detected permissions,
 * preserved MIT attribution, and clean `@hocus/*` imports.
 */

import fs from "node:fs";
import path from "node:path";
import { DISALLOWED_SHELLS, SLUG_REGEX } from "./validate.mjs";

function walkSourceFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSourceFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function mapPreferenceKind(raycastType) {
  switch (raycastType) {
    case "password":
      return "password";
    case "checkbox":
      return "checkbox";
    case "dropdown":
      return "dropdown";
    default:
      return "textfield";
  }
}

function detectPermissionsFromCode(allCode, preferences) {
  const network = new Set();
  const execBins = new Set();
  const fsRead = new Set();
  const fsWrite = new Set();
  let clipboard = false;
  let secrets = preferences.some((p) => p.kind === "password");
  let ai = false;
  let system = false;
  const notes = [];

  // Detect hostnames from fetch/useFetch/axios/URL calls
  const urlRegex = /https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(?::\d+)?(?:\/|["'`\s?])/g;
  let match;
  while ((match = urlRegex.exec(allCode)) !== null) {
    const host = match[1].toLowerCase();
    // Skip doc/example/schema/github repo metadata URLs that aren't obviously APIs only when in fetch?
    // Include hosts referenced near network calls; filter out localhost/example noise
    if (host !== "example.com" && host !== "w3.org" && host !== "www.w3.org") {
      network.add(host);
    }
  }

  // Detect useExec("bin", ...) or exec("bin", ...) or execFile("bin", ...)
  const execRegex = /\b(?:useExec|exec|execFile|execFileSync|spawn|spawnSync)\s*\(\s*["'`]([a-zA-Z0-9._-]+)["'`]/g;
  while ((match = execRegex.exec(allCode)) !== null) {
    const bin = path.basename(match[1]);
    if (DISALLOWED_SHELLS.has(bin.toLowerCase())) {
      notes.push(`Detected shell call "${bin}": replace with allowlisted exec(binary, args)`);
    } else {
      execBins.add(bin);
    }
  }

  if (/\brunAppleScript\s*\(/.test(allCode)) {
    execBins.add("osascript");
  }

  if (/\bClipboard\b|\bCopyToClipboard\b|\bAction\.Paste\b/.test(allCode)) {
    clipboard = true;
  }

  if (/\bAI\.ask\b|\benvironment\.canAccess\s*\(\s*AI\s*\)/.test(allCode)) {
    ai = true;
  }

  if (
    /\b(?:open|showInFinder|getSelectedText|getFrontmostApplication|getApplications|Action\.OpenInBrowser|Action\.Open|Action\.ShowInFinder)\b/.test(
      allCode,
    )
  ) {
    system = true;
  }

  if (/\bnode:fs\b|from\s+["']fs["']|\breadFileSync\b|\breadFile\b/.test(allCode)) {
    notes.push("Detected Node `fs` usage: replace with `@hocus/api` `fs.*` and declare narrow `fs_read`/`fs_write` prefixes.");
  }

  if (/\bchild_process\b/.test(allCode)) {
    notes.push("Detected `child_process` import: replace with `exec(binary, args)` from `@hocus/api` or `useExec` from `@hocus/utils`.");
  }

  return {
    permissions: {
      network: [...network].sort(),
      exec: [...execBins].sort(),
      fs_read: [...fsRead],
      fs_write: [...fsWrite],
      clipboard,
      secrets,
      ai,
      system,
    },
    notes,
  };
}

function rewriteImports(code) {
  return code
    .replace(/(from\s+["'])@raycast\/api(["'])/g, "$1@hocus/api$2")
    .replace(/(from\s+["'])@raycast\/utils(["'])/g, "$1@hocus/utils$2")
    .replace(/(import\s*\(\s*["'])@raycast\/api(["']\s*\))/g, "$1@hocus/api$2")
    .replace(/(import\s*\(\s*["'])@raycast\/utils(["']\s*\))/g, "$1@hocus/utils$2");
}

function sanitizeSlug(raw) {
  const cleaned = String(raw || "ported-extension")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return SLUG_REGEX.test(cleaned) ? cleaned : "ported-extension";
}

function generateFallbackSvg(name) {
  const ch = (name.trim()[0] || "H").toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect x="2" y="2" width="60" height="60" rx="14" fill="#141722" stroke="#F4B38A" stroke-opacity="0.4" stroke-width="1.5" />
  <text x="32" y="40" text-anchor="middle" fill="#F7D2C0" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="24" font-weight="700">${ch}</text>
</svg>
`;
}

export function portRaycastExtension(raycastDir, outDir, options = {}) {
  const srcRoot = path.resolve(raycastDir);
  const dstRoot = path.resolve(outDir);

  const pkgPath = path.join(srcRoot, "package.json");
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`No Raycast package.json found at ${pkgPath}`);
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const originalLicense = pkg.license || "MIT";
  if (originalLicense.toUpperCase() !== "MIT" && !options.allowNonMit) {
    throw new Error(
      `Source extension license is "${originalLicense}". Only MIT-licensed extensions may be ported to the official Hocus Store.`,
    );
  }

  fs.mkdirSync(path.join(dstRoot, "src"), { recursive: true });
  fs.mkdirSync(path.join(dstRoot, "assets"), { recursive: true });

  // Copy & rewrite src files
  const srcDir = path.join(srcRoot, "src");
  const sourceFiles = walkSourceFiles(srcDir);
  let combinedCode = "";

  for (const file of sourceFiles) {
    const rel = path.relative(srcDir, file);
    const dst = path.join(dstRoot, "src", rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });

    if (/\.(tsx?|jsx?|mjs|cjs)$/.test(file)) {
      const original = fs.readFileSync(file, "utf8");
      const rewritten = rewriteImports(original);
      combinedCode += "\n" + rewritten;
      fs.writeFileSync(dst, rewritten);
    } else {
      fs.copyFileSync(file, dst);
    }
  }

  // Copy assets (prefer SVG icon if present)
  let iconRel = "assets/icon.svg";
  const srcAssets = path.join(srcRoot, "assets");
  if (fs.existsSync(srcAssets)) {
    for (const file of walkSourceFiles(srcAssets)) {
      const rel = path.relative(srcAssets, file);
      const dst = path.join(dstRoot, "assets", rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(file, dst);
    }
  }

  if (pkg.icon && fs.existsSync(path.join(srcRoot, "assets", pkg.icon))) {
    const ext = path.extname(pkg.icon).toLowerCase();
    if (ext === ".svg" || ext === ".png") {
      iconRel = `assets/${pkg.icon}`;
    }
  }
  if (!fs.existsSync(path.join(dstRoot, iconRel))) {
    iconRel = "assets/icon.svg";
    fs.writeFileSync(path.join(dstRoot, iconRel), generateFallbackSvg(pkg.title || pkg.name || "H"));
  }

  // Map preferences
  const preferences = (pkg.preferences || []).map((p) => {
    const mapped = {
      name: p.name,
      title: p.title || p.name,
      description: p.description || "",
      kind: mapPreferenceKind(p.type),
      required: Boolean(p.required),
    };
    if (p.placeholder) mapped.placeholder = p.placeholder;
    if (p.default !== undefined) mapped.default = p.default;
    if (p.type === "dropdown" && Array.isArray(p.data)) {
      mapped.data = p.data.map((d) => ({ title: d.title, value: d.value }));
    }
    return mapped;
  });

  // Map commands
  const commands = (pkg.commands || []).map((cmd) => {
    // Resolve matching entry file under src/
    const candidates = [
      `src/${cmd.name}.tsx`,
      `src/${cmd.name}.ts`,
      `src/${cmd.name}.jsx`,
      `src/${cmd.name}.js`,
      `src/${cmd.name}/index.tsx`,
      `src/${cmd.name}/index.ts`,
    ];
    const resolvedEntry =
      candidates.find((c) => fs.existsSync(path.join(dstRoot, c))) || `src/${cmd.name}.tsx`;

    return {
      name: cmd.name,
      title: cmd.title || cmd.name,
      subtitle: cmd.subtitle || pkg.title || pkg.name,
      description: cmd.description || "",
      mode: cmd.mode === "no-view" || cmd.mode === "menu-bar" ? cmd.mode : "view",
      entry: resolvedEntry,
      keywords: cmd.keywords || [],
    };
  });

  const { permissions, notes } = detectPermissionsFromCode(combinedCode, preferences);

  const originalAuthor =
    typeof pkg.author === "string" ? pkg.author : pkg.author?.name || "Unknown Author";
  const originalRepo =
    options.repo ||
    (typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url) ||
    `https://github.com/raycast/extensions/tree/main/extensions/${pkg.name || path.basename(srcRoot)}`;

  const slug = sanitizeSlug(options.id || path.basename(dstRoot) || pkg.name);
  const manifest = {
    schema_version: 1,
    id: slug,
    name: pkg.title || pkg.name || slug,
    version: "1.0.0",
    description: pkg.description || `Ported ${pkg.title || slug} extension for Hocus.`,
    author: options.author || originalAuthor,
    license: "MIT",
    icon: iconRel,
    categories: Array.isArray(pkg.categories) ? pkg.categories : ["Developer Tools"],
    keywords: Array.isArray(pkg.keywords) ? pkg.keywords : [],
    platforms: Array.isArray(pkg.platforms)
      ? pkg.platforms.map((p) => p.toLowerCase())
      : [],
    permissions,
    preferences,
    commands,
    attribution: {
      original_author: originalAuthor,
      original_repo: originalRepo,
      original_license: "MIT",
    },
  };

  fs.writeFileSync(path.join(dstRoot, "hocus.json"), JSON.stringify(manifest, null, 2) + "\n");

  // Preserve original MIT LICENSE if present, otherwise synthesize with original author attribution
  const srcLicense = ["LICENSE", "LICENSE.md", "LICENSE.txt"]
    .map((f) => path.join(srcRoot, f))
    .find((p) => fs.existsSync(p));

  if (srcLicense) {
    fs.copyFileSync(srcLicense, path.join(dstRoot, "LICENSE"));
  } else {
    const year = new Date().getUTCFullYear();
    fs.writeFileSync(
      path.join(dstRoot, "LICENSE"),
      `MIT License

Copyright (c) ${year} ${originalAuthor} (original Raycast extension)
Copyright (c) ${year} Hocus Extensions contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,
    );
  }

  // Copy README or create concise one with attribution
  const srcReadme = path.join(srcRoot, "README.md");
  if (fs.existsSync(srcReadme)) {
    fs.copyFileSync(srcReadme, path.join(dstRoot, "README.md"));
  } else {
    fs.writeFileSync(
      path.join(dstRoot, "README.md"),
      `# ${manifest.name}\n\n${manifest.description}\n\n## Attribution\n\nPorted from [${originalAuthor}](${originalRepo}) under the MIT License.\n`,
    );
  }

  return { outDir: dstRoot, manifest, notes };
}
