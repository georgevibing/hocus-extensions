#!/usr/bin/env node
/**
 * hocus-ext: Official CLI for Hocus extensions.
 */

import fs from "node:fs";
import path from "node:path";
import { initExtension } from "../src/init.mjs";
import { validateExtension } from "../src/validate.mjs";
import { buildExtension } from "../src/build.mjs";
import { buildRegistry } from "../src/registry.mjs";
import { portRaycastExtension } from "../src/port.mjs";

const USAGE = `hocus-ext: Hocus Extensions CLI

Usage:
  hocus-ext init <slug> [--dir <path>] [--name <title>] [--author <name>] [--force]
  hocus-ext validate [dir] [--all] [--strict]
  hocus-ext build [dir] [--out <file>] [--minify] [--strict]
  hocus-ext registry [--extensions-dir <dir>] [--out-dir <dir>] [--base-url <url>] [--update-readme]
  hocus-ext port <raycast-ext-dir> <out-dir> [--id <slug>] [--author <name>] [--repo <url>]
`;

const BOOLEAN_FLAGS = new Set([
  "all",
  "strict",
  "minify",
  "force",
  "help",
  "update-readme",
]);

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const raw = arg.slice(2);
      const eq = raw.indexOf("=");
      if (eq !== -1) {
        flags[raw.slice(0, eq)] = raw.slice(eq + 1);
      } else if (BOOLEAN_FLAGS.has(raw)) {
        flags[raw] = true;
      } else {
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          flags[raw] = next;
          i++;
        } else {
          flags[raw] = true;
        }
      }
    } else if (arg === "-h") {
      flags.help = true;
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

function listExtensionDirs(rootDir) {
  const extRoot = path.resolve(rootDir, "extensions");
  if (!fs.existsSync(extRoot)) return [];
  return fs
    .readdirSync(extRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("."))
    .map((d) => path.join(extRoot, d.name))
    .filter((dir) => fs.existsSync(path.join(dir, "hocus.json")))
    .sort();
}

async function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const [command, ...rest] = positionals;

  if (!command || flags.help) {
    console.log(USAGE);
    process.exit(command ? 0 : 1);
  }

  switch (command) {
    case "init": {
      const slug = rest[0];
      const { targetDir, manifest } = initExtension(slug, {
        dir: flags.dir,
        name: flags.name,
        author: flags.author,
        force: Boolean(flags.force),
      });
      console.log(`✓ Scaffolded "${manifest.name}" (${manifest.id}) at ${targetDir}`);
      break;
    }

    case "validate": {
      const strict = Boolean(flags.strict);
      if (flags.all) {
        const dirs = listExtensionDirs(process.cwd());
        if (dirs.length === 0) {
          console.log("✓ No extensions found under extensions/ (0 validated)");
          return;
        }
        let failures = 0;
        for (const dir of dirs) {
          const res = validateExtension(dir, { strict });
          const label = path.relative(process.cwd(), dir) || dir;
          if (!res.ok) {
            failures++;
            console.error(`✗ ${label}`);
            for (const e of res.errors) console.error(`    error: ${e}`);
          } else {
            console.log(`✓ ${label}`);
          }
          for (const w of res.warnings) console.warn(`    warn:  ${w}`);
        }
        if (failures > 0) process.exit(1);
      } else {
        const dir = rest[0] || process.cwd();
        const res = validateExtension(dir, { strict });
        for (const w of res.warnings) console.warn(`  warn:  ${w}`);
        if (!res.ok) {
          console.error(`✗ Validation failed for ${dir}:`);
          for (const e of res.errors) console.error(`  error: ${e}`);
          process.exit(1);
        }
        console.log(`✓ Valid extension: ${res.manifest.name} (${res.manifest.id}@${res.manifest.version})`);
      }
      break;
    }

    case "build": {
      const dir = rest[0] || process.cwd();
      const result = await buildExtension(dir, {
        out: flags.out,
        minify: Boolean(flags.minify),
        strict: Boolean(flags.strict),
      });
      for (const w of result.warnings) console.warn(`  warn:  ${w}`);
      const kb = (result.sizeBytes / 1024).toFixed(1);
      console.log(`✓ Built ${result.bundlePath} (${kb} KB)`);
      console.log(`  sha256: ${result.sha256}`);
      break;
    }

    case "registry": {
      const { outDir, registryIndex, readmeUpdated } = await buildRegistry({
        extensionsDir: flags["extensions-dir"],
        outDir: flags["out-dir"],
        baseUrl: flags["base-url"],
        updateReadme: Boolean(flags["update-readme"]),
        strict: Boolean(flags.strict),
      });
      console.log(
        `✓ Built registry (${registryIndex.extensions.length} extensions) -> ${path.join(outDir, "registry.json")}`,
      );
      if (readmeUpdated) console.log("✓ Updated README.md Extension Directory table");
      break;
    }

    case "port": {
      const [srcDir, outDir] = rest;
      if (!srcDir || !outDir) {
        console.error("Usage: hocus-ext port <raycast-ext-dir> <out-dir>");
        process.exit(1);
      }
      const { manifest, notes } = portRaycastExtension(srcDir, outDir, {
        id: flags.id,
        author: flags.author,
        repo: flags.repo,
      });
      console.log(`✓ Ported "${manifest.name}" (${manifest.id}) -> ${path.resolve(outDir)}`);
      console.log(
        `  detected permissions: network=${JSON.stringify(manifest.permissions.network)}, exec=${JSON.stringify(manifest.permissions.exec)}, clipboard=${manifest.permissions.clipboard}, secrets=${manifest.permissions.secrets}, system=${manifest.permissions.system}`,
      );
      if (notes.length > 0) {
        console.log("  manual follow-up notes:");
        for (const n of notes) console.log(`    - ${n}`);
      }
      break;
    }

    default:
      console.error(`Unknown command: ${command}\n\n${USAGE}`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(`✗ ${err.message}`);
  process.exit(1);
});
