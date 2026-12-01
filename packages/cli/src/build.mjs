/**
 * `hocus-ext build [dir]`: Bundle TSX/TS commands into ES2022 ESM modules
 * (keeping host-injected modules external) and package `<slug>.hocus-ext` + SHA-256.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { validateExtension } from "./validate.mjs";
import { createZipBuffer } from "./zip.mjs";

export const HOST_EXTERNALS = [
  "@hocus/api",
  "@hocus/utils",
  "@raycast/api",
  "@raycast/utils",
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "node:*",
];

export const SOFT_BUNDLE_LIMIT_BYTES = 1024 * 1024; // 1 MB
export const HARD_BUNDLE_LIMIT_BYTES = 2 * 1024 * 1024; // 2 MB

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function loadEsbuild() {
  try {
    return await import("esbuild");
  } catch {
    // Fallback: resolve relative to workspace root or cwd
    const candidates = [
      path.resolve(__dirname, "../../../package.json"),
      path.resolve(process.cwd(), "package.json"),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        try {
          const req = createRequire(candidate);
          return req("esbuild");
        } catch {
          // try next
        }
      }
    }
    return null;
  }
}

function collectFilesRecursive(dir, basePrefix, entries) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const full = path.join(dir, entry.name);
    const rel = path.posix.join(basePrefix, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(full, rel, entries);
    } else if (entry.isFile()) {
      entries.push({ name: rel, data: fs.readFileSync(full) });
    }
  }
}

/**
 * Build an extension directory into `dist/*.js` and `<outPath>.hocus-ext`.
 */
export async function buildExtension(extDir, options = {}) {
  const absDir = path.resolve(extDir || process.cwd());
  const validation = validateExtension(absDir, { strict: options.strict ?? false });
  if (!validation.ok) {
    const err = new Error(`Validation failed for ${absDir}:\n  - ${validation.errors.join("\n  - ")}`);
    err.validation = validation;
    throw err;
  }

  const manifest = validation.manifest;
  const distDir = path.join(absDir, "dist");
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  const esbuild = await loadEsbuild();
  const bundledCommands = [];
  const zipEntries = [];

  for (const cmd of manifest.commands) {
    const entryAbs = path.join(absDir, cmd.entry);
    const outRel = path.posix.join("dist", `${cmd.name}.js`);
    const outAbs = path.join(absDir, outRel);
    const isJsOnly = /\.(mjs|js)$/.test(entryAbs);

    if (esbuild) {
      await esbuild.build({
        entryPoints: [entryAbs],
        outfile: outAbs,
        bundle: true,
        format: "esm",
        target: "es2022",
        platform: "neutral",
        mainFields: ["module", "main"],
        jsx: "automatic",
        external: HOST_EXTERNALS,
        minify: options.minify ?? false,
        sourcemap: false,
        legalComments: "inline",
        logLevel: "silent",
      });
    } else if (isJsOnly) {
      fs.copyFileSync(entryAbs, outAbs);
    } else {
      throw new Error(
        `Cannot bundle TypeScript/TSX entry "${cmd.entry}" without esbuild. Run "pnpm install" in the repository root.`,
      );
    }

    const code = fs.readFileSync(outAbs);
    zipEntries.push({ name: outRel, data: code });
    bundledCommands.push({ ...cmd, entry: outRel });
  }

  // Packaged manifest points commands at pre-bundled `dist/<name>.js`
  const packagedManifest = {
    ...manifest,
    commands: bundledCommands,
  };
  zipEntries.push({
    name: "hocus.json",
    data: Buffer.from(JSON.stringify(packagedManifest, null, 2) + "\n", "utf8"),
  });

  // Include assets/, LICENSE, README.md
  collectFilesRecursive(path.join(absDir, "assets"), "assets", zipEntries);

  for (const docFile of ["LICENSE", "README.md"]) {
    const full = path.join(absDir, docFile);
    if (fs.existsSync(full)) {
      zipEntries.push({ name: docFile, data: fs.readFileSync(full) });
    }
  }

  // Ensure declared icon is always packaged even if outside assets/
  const iconNorm = manifest.icon.replace(/\\/g, "/");
  if (!zipEntries.some((e) => e.name === iconNorm)) {
    zipEntries.push({ name: iconNorm, data: fs.readFileSync(path.join(absDir, manifest.icon)) });
  }

  const zipBuf = createZipBuffer(zipEntries);
  const sha256 = crypto.createHash("sha256").update(zipBuf).digest("hex");
  const sizeBytes = zipBuf.length;

  const warnings = [...validation.warnings];
  if (sizeBytes > HARD_BUNDLE_LIMIT_BYTES) {
    throw new Error(
      `Bundle "${manifest.id}.hocus-ext" is ${(sizeBytes / 1024 / 1024).toFixed(2)} MB, exceeding the 2 MB hard cap`,
    );
  }
  if (sizeBytes > SOFT_BUNDLE_LIMIT_BYTES) {
    warnings.push(
      `Bundle "${manifest.id}.hocus-ext" is ${(sizeBytes / 1024).toFixed(0)} KB (soft limit is 1024 KB)`,
    );
  }

  const outPath = options.out
    ? path.resolve(options.out)
    : path.join(absDir, `${manifest.id}.hocus-ext`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, zipBuf);

  return {
    id: manifest.id,
    manifest,
    packagedManifest,
    bundlePath: outPath,
    sha256,
    sizeBytes,
    warnings,
  };
}
