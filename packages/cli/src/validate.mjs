/**
 * Extension manifest, icon, permissions, path-safety, and static security validator.
 */

import fs from "node:fs";
import path from "node:path";

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$/;
export const SEMVER_REGEX = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
export const COMMAND_NAME_REGEX = /^[a-z0-9][a-z0-9-_]{0,63}$/;
export const VALID_MODES = new Set(["view", "no-view", "menu-bar"]);
export const VALID_PREF_KINDS = new Set(["textfield", "password", "checkbox", "dropdown"]);
export const VALID_PLATFORMS = new Set(["macos", "windows", "linux"]);
export const DISALLOWED_SHELLS = new Set([
  "sh",
  "bash",
  "zsh",
  "fish",
  "dash",
  "ksh",
  "csh",
  "tcsh",
  "cmd",
  "cmd.exe",
  "powershell",
  "pwsh",
]);

/**
 * Verify a relative path stays strictly inside `rootDir` with no traversal.
 */
export function isSafeRelativePath(rootDir, relPath) {
  if (typeof relPath !== "string" || relPath.trim() === "") return false;
  if (path.isAbsolute(relPath)) return false;
  if (relPath.includes("\0")) return false;
  const normalized = path.posix.normalize(relPath.replace(/\\/g, "/"));
  if (normalized.startsWith("..") || normalized === ".") return false;
  const resolved = path.resolve(rootDir, relPath);
  const rootResolved = path.resolve(rootDir);
  return resolved === rootResolved || resolved.startsWith(rootResolved + path.sep);
}

/**
 * Recursively list source files in `dir`.
 */
function walkFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, result);
    } else if (entry.isFile()) {
      result.push(full);
    }
  }
  return result;
}

/**
 * Check if a hostname matches a declared `permissions.network` pattern.
 */
export function hostMatchesAllowlist(host, allowlist) {
  if (!Array.isArray(allowlist) || allowlist.length === 0) return false;
  const lowerHost = host.toLowerCase();
  for (const rule of allowlist) {
    const r = String(rule).toLowerCase().trim();
    if (r === "*") {
      // Wildcard never covers loopback/metadata hosts
      if (
        lowerHost === "localhost" ||
        lowerHost === "::1" ||
        lowerHost.startsWith("127.") ||
        lowerHost.startsWith("169.254.")
      ) {
        continue;
      }
      return true;
    }
    if (r.startsWith("*.")) {
      const suffix = r.slice(1); // ".example.com"
      if (lowerHost.endsWith(suffix) && lowerHost.length > suffix.length) return true;
    } else if (r === lowerHost) {
      return true;
    }
  }
  return false;
}

/**
 * Validate an extension directory. Returns `{ ok, errors, warnings, manifest }`.
 */
export function validateExtension(extDir, options = {}) {
  const { strict = false } = options;
  const errors = [];
  const warnings = [];
  const absDir = path.resolve(extDir);

  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    return {
      ok: false,
      errors: [`Extension directory not found: ${absDir}`],
      warnings,
      manifest: null,
    };
  }

  const manifestPath = path.join(absDir, "hocus.json");
  if (!fs.existsSync(manifestPath)) {
    return {
      ok: false,
      errors: [`Missing hocus.json in ${absDir}`],
      warnings,
      manifest: null,
    };
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid JSON in hocus.json: ${err.message}`],
      warnings,
      manifest: null,
    };
  }

  // 1. Schema version & core required fields
  if (manifest.schema_version !== 1) {
    errors.push(`"schema_version" must be 1 (got ${JSON.stringify(manifest.schema_version)})`);
  }

  if (typeof manifest.id !== "string" || !SLUG_REGEX.test(manifest.id)) {
    errors.push(
      `"id" must be a lowercase slug matching ${SLUG_REGEX} (2–64 chars, got ${JSON.stringify(manifest.id)})`,
    );
  } else {
    const dirName = path.basename(absDir);
    // If inside an `extensions/` parent folder, enforce folder name == id
    if (path.basename(path.dirname(absDir)) === "extensions" && dirName !== manifest.id) {
      errors.push(`Extension folder name "${dirName}" must match manifest id "${manifest.id}"`);
    }
  }

  for (const field of ["name", "description", "author"]) {
    if (typeof manifest[field] !== "string" || manifest[field].trim().length < 2) {
      errors.push(`"${field}" must be a non-empty string (at least 2 characters)`);
    }
  }

  if (typeof manifest.version !== "string" || !SEMVER_REGEX.test(manifest.version)) {
    errors.push(`"version" must be valid SemVer (got ${JSON.stringify(manifest.version)})`);
  }

  // 2. License check
  if (manifest.license !== "MIT") {
    errors.push(`"license" must be "MIT" for the official Hocus Store (got ${JSON.stringify(manifest.license)})`);
  }
  const licensePath = path.join(absDir, "LICENSE");
  if (!fs.existsSync(licensePath)) {
    errors.push("Missing LICENSE file in extension root");
  } else {
    const licenseText = fs.readFileSync(licensePath, "utf8");
    if (!licenseText.includes("Permission is hereby granted, free of charge")) {
      errors.push("LICENSE file does not appear to contain the standard MIT License text");
    }
  }

  // 3. Attribution validation (if present)
  if (manifest.attribution !== undefined && manifest.attribution !== null) {
    if (typeof manifest.attribution !== "object") {
      errors.push(`"attribution" must be an object when provided`);
    } else {
      for (const k of ["original_author", "original_repo", "original_license"]) {
        if (typeof manifest.attribution[k] !== "string" || manifest.attribution[k].trim() === "") {
          errors.push(`"attribution.${k}" must be a non-empty string`);
        }
      }
    }
  }

  // 4. Icon validation
  if (typeof manifest.icon !== "string" || !isSafeRelativePath(absDir, manifest.icon)) {
    errors.push(`"icon" must be a safe relative path inside the extension folder`);
  } else {
    const iconFull = path.join(absDir, manifest.icon);
    if (!fs.existsSync(iconFull)) {
      errors.push(`Icon file not found: ${manifest.icon}`);
    } else {
      const iconStat = fs.statSync(iconFull);
      const ext = path.extname(iconFull).toLowerCase();
      if (ext !== ".svg" && ext !== ".png") {
        errors.push(`Icon must be .svg (preferred) or .png (got ${ext})`);
      }
      if (iconStat.size > 100 * 1024) {
        errors.push(`Icon file exceeds 100 KB limit (${iconStat.size} bytes)`);
      }
      if (ext === ".svg") {
        const svgContent = fs.readFileSync(iconFull, "utf8");
        if (!/<svg[\s>]/i.test(svgContent) || !/<\/svg>/i.test(svgContent)) {
          errors.push(`Icon SVG "${manifest.icon}" is missing valid <svg>...</svg> tags`);
        }
        if (/<script[\s>]/i.test(svgContent) || /<foreignObject[\s>]/i.test(svgContent)) {
          errors.push(`Icon SVG "${manifest.icon}" must not contain <script> or <foreignObject>`);
        }
        if (/\bon[a-z]+\s*=/i.test(svgContent)) {
          errors.push(`Icon SVG "${manifest.icon}" must not contain inline event handlers (on*=)`);
        }
        if (/(?:xlink:)?href\s*=\s*["']https?:\/\//i.test(svgContent)) {
          errors.push(`Icon SVG "${manifest.icon}" must not reference external URLs`);
        }
      }
    }
  }

  // 5. Platforms, categories, keywords
  if (manifest.platforms !== undefined) {
    if (!Array.isArray(manifest.platforms)) {
      errors.push(`"platforms" must be an array`);
    } else {
      for (const p of manifest.platforms) {
        if (!VALID_PLATFORMS.has(p)) {
          errors.push(`Invalid platform "${p}" (allowed: macos, windows, linux)`);
        }
      }
    }
  }

  // 6. Permissions sanity
  const perms = manifest.permissions ?? {};
  if (typeof perms !== "object" || Array.isArray(perms)) {
    errors.push(`"permissions" must be an object`);
  } else {
    if (perms.network !== undefined) {
      if (!Array.isArray(perms.network) || !perms.network.every((x) => typeof x === "string")) {
        errors.push(`"permissions.network" must be an array of host strings`);
      } else {
        for (const host of perms.network) {
          if (host.includes("://") || host.includes("/")) {
            errors.push(`"permissions.network" entry "${host}" must be a hostname only (no protocol or path)`);
          }
          if (host === "*") {
            warnings.push(`"permissions.network" includes wildcard "*": justify clearly in PR review`);
          }
        }
      }
    }

    if (perms.exec !== undefined) {
      if (!Array.isArray(perms.exec) || !perms.exec.every((x) => typeof x === "string")) {
        errors.push(`"permissions.exec" must be an array of binary names`);
      } else {
        for (const bin of perms.exec) {
          if (bin.includes("/") || bin.includes("\\") || bin.includes(" ")) {
            errors.push(`"permissions.exec" entry "${bin}" must be a bare binary name without paths or arguments`);
          }
          if (DISALLOWED_SHELLS.has(bin.toLowerCase())) {
            errors.push(`"permissions.exec" disallows shell interpreter "${bin}": list target binaries in the strict binary allowlist instead`);
          }
        }
      }
    }

    for (const fsKey of ["fs_read", "fs_write"]) {
      if (perms[fsKey] !== undefined) {
        if (!Array.isArray(perms[fsKey]) || !perms[fsKey].every((x) => typeof x === "string")) {
          errors.push(`"permissions.${fsKey}" must be an array of directory prefixes`);
        } else {
          for (const prefix of perms[fsKey]) {
            const trimmed = prefix.trim();
            if (trimmed === "/" || trimmed === "~" || trimmed === "~/" || trimmed === "*" || trimmed.includes("..")) {
              errors.push(`"permissions.${fsKey}" prefix "${prefix}" is too broad or unsafe`);
            }
          }
        }
      }
    }

    for (const boolKey of ["clipboard", "secrets", "ai", "system"]) {
      if (perms[boolKey] !== undefined && typeof perms[boolKey] !== "boolean") {
        errors.push(`"permissions.${boolKey}" must be a boolean`);
      }
    }
  }

  // 7. Preferences validation
  if (manifest.preferences !== undefined) {
    if (!Array.isArray(manifest.preferences)) {
      errors.push(`"preferences" must be an array`);
    } else {
      const seenPrefs = new Set();
      let hasPasswordPref = false;
      for (const pref of manifest.preferences) {
        if (!pref || typeof pref !== "object") {
          errors.push(`Each preference entry must be an object`);
          continue;
        }
        if (typeof pref.name !== "string" || !pref.name.trim()) {
          errors.push(`Preference missing valid "name"`);
        } else if (seenPrefs.has(pref.name)) {
          errors.push(`Duplicate preference name "${pref.name}"`);
        } else {
          seenPrefs.add(pref.name);
        }
        if (typeof pref.title !== "string" || !pref.title.trim()) {
          errors.push(`Preference "${pref.name}" missing "title"`);
        }
        if (!VALID_PREF_KINDS.has(pref.kind)) {
          errors.push(`Preference "${pref.name}" has invalid kind "${pref.kind}"`);
        }
        if (pref.kind === "password") {
          hasPasswordPref = true;
        }
        if (pref.kind === "dropdown" && (!Array.isArray(pref.data) || pref.data.length === 0)) {
          errors.push(`Dropdown preference "${pref.name}" must define non-empty "data" options`);
        }
      }
      if (hasPasswordPref && !perms.secrets) {
        errors.push(`Extension declares a "password" preference but "permissions.secrets" is not true`);
      }
    }
  }

  // 8. Commands validation
  if (!Array.isArray(manifest.commands) || manifest.commands.length === 0) {
    errors.push(`"commands" must be a non-empty array`);
  } else {
    const seenCommands = new Set();
    for (const cmd of manifest.commands) {
      if (!cmd || typeof cmd !== "object") {
        errors.push(`Each command entry must be an object`);
        continue;
      }
      if (typeof cmd.name !== "string" || !COMMAND_NAME_REGEX.test(cmd.name)) {
        errors.push(`Command name "${cmd.name}" must match ${COMMAND_NAME_REGEX}`);
      } else if (seenCommands.has(cmd.name)) {
        errors.push(`Duplicate command name "${cmd.name}"`);
      } else {
        seenCommands.add(cmd.name);
      }
      if (typeof cmd.title !== "string" || !cmd.title.trim()) {
        errors.push(`Command "${cmd.name}" missing "title"`);
      }
      if (!VALID_MODES.has(cmd.mode)) {
        errors.push(`Command "${cmd.name}" has invalid mode "${cmd.mode}" (expected view, no-view, or menu-bar)`);
      }
      if (typeof cmd.entry !== "string" || !isSafeRelativePath(absDir, cmd.entry)) {
        errors.push(`Command "${cmd.name}" has unsafe or invalid entry path "${cmd.entry}"`);
      } else {
        const entryFull = path.join(absDir, cmd.entry);
        if (!fs.existsSync(entryFull)) {
          errors.push(`Command "${cmd.name}" entry file not found: ${cmd.entry}`);
        }
      }
    }
  }

  // 9. Static security lints on source files
  const srcFiles = walkFiles(path.join(absDir, "src")).filter((f) =>
    /\.(tsx?|jsx?|mjs|cjs)$/.test(f),
  );

  for (const file of srcFiles) {
    const rel = path.relative(absDir, file);
    const code = fs.readFileSync(file, "utf8");

    if (/\beval\s*\(/.test(code)) {
      errors.push(`Security lint (${rel}): dynamic eval() is disallowed`);
    }
    if (/\bnew\s+Function\s*\(/.test(code)) {
      errors.push(`Security lint (${rel}): dynamic new Function() is disallowed`);
    }
    if (/\bchild_process\b/.test(code)) {
      errors.push(`Security lint (${rel}): Node "child_process" is unavailable in Hocus's embedded sandbox: use exec() from @hocus/api`);
    }

    // Detect obvious fetch/useFetch/axios hardcoded URLs whose host is not in permissions.network
    const fetchUrlRegex = /\b(?:fetch|useFetch)\s*(?:<[^>]+>)?\s*\(\s*["'`](https?:\/\/[^"'`${}\s]+)/g;
    let match;
    while ((match = fetchUrlRegex.exec(code)) !== null) {
      try {
        const parsed = new URL(match[1]);
        if (!hostMatchesAllowlist(parsed.hostname, perms.network ?? [])) {
          const msg = `Security lint (${rel}): request to "${parsed.hostname}" is not declared in permissions.network`;
          if (strict) errors.push(msg);
          else warnings.push(msg);
        }
      } catch {
        // Ignore template/malformed URLs
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    manifest,
  };
}
