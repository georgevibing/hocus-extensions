/**
 * `hocus-ext init <slug>`: Scaffold a new Hocus extension.
 */

import fs from "node:fs";
import path from "node:path";
import { SLUG_REGEX } from "./validate.mjs";

function toTitleCase(slug) {
  return slug
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function generateDefaultSvg(title) {
  const initial = (title.trim()[0] || "H").toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E2230" />
      <stop offset="100%" stop-color="#0D1018" />
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F7D2C0" />
      <stop offset="100%" stop-color="#E8875A" />
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#bg)" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1.5" />
  <circle cx="32" cy="32" r="18" fill="url(#accent)" fill-opacity="0.16" stroke="url(#accent)" stroke-width="2" />
  <text x="32" y="39" text-anchor="middle" fill="#F7D2C0" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" font-size="22" font-weight="700">${initial}</text>
</svg>
`;
}

function generateMitLicense(author) {
  const year = new Date().getUTCFullYear();
  return `MIT License

Copyright (c) ${year} ${author}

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
`;
}

export function initExtension(slug, options = {}) {
  if (!slug || !SLUG_REGEX.test(slug)) {
    throw new Error(
      `Invalid extension slug "${slug}". Use lowercase letters, digits, and hyphens (2–64 chars), e.g. "github-prs".`,
    );
  }

  const baseDir = options.dir ? path.resolve(options.dir) : path.resolve(process.cwd(), "extensions");
  const targetDir = path.join(baseDir, slug);

  if (fs.existsSync(targetDir) && !options.force) {
    throw new Error(`Directory already exists: ${targetDir}`);
  }

  const name = options.name || toTitleCase(slug);
  const author = options.author || process.env.USER || "your-github-handle";

  fs.mkdirSync(path.join(targetDir, "src"), { recursive: true });
  fs.mkdirSync(path.join(targetDir, "assets"), { recursive: true });

  const manifest = {
    schema_version: 1,
    id: slug,
    name,
    version: "0.1.0",
    description: `Fast ${name} workflows inside Hocus.`,
    author,
    license: "MIT",
    icon: "assets/icon.svg",
    categories: ["Developer Tools"],
    keywords: slug.split("-"),
    platforms: [],
    permissions: {
      network: [],
      exec: [],
      fs_read: [],
      fs_write: [],
      clipboard: true,
      secrets: false,
      ai: false,
      system: false,
    },
    preferences: [],
    commands: [
      {
        name: "index",
        title: name,
        subtitle: name,
        description: `Search and run ${name} actions.`,
        mode: "view",
        entry: "src/index.tsx",
        keywords: slug.split("-"),
      },
    ],
  };

  const indexTsx = `import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List, showToast, Toast } from "@hocus/api";

interface Entry {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
}

const ITEMS: Entry[] = [
  {
    id: "welcome",
    title: "Hello from ${name}",
    subtitle: "Edit src/index.tsx to build your Hocus extension",
    tag: "Hocus",
  },
  {
    id: "docs",
    title: "Read @hocus/api Reference",
    subtitle: "List, Grid, Detail, Form, ActionPanel, and sandboxed host APIs",
    tag: "Docs",
  },
];

export default function Command() {
  const [searchText, setSearchText] = useState("");

  return (
    <List
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search ${name}..."
    >
      <List.Section title="Items" subtitle={\`\${ITEMS.length}\`}>
        {ITEMS.map((item) => (
          <List.Item
            key={item.id}
            id={item.id}
            icon={Icon.Stars}
            title={item.title}
            subtitle={item.subtitle}
            accessories={[{ tag: { value: item.tag, color: Color.Orange } }]}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard title="Copy Title" content={item.title} />
                <Action
                  title="Show Toast"
                  icon={Icon.CheckCircle}
                  onAction={() =>
                    showToast({
                      style: Toast.Style.Success,
                      title: "Action triggered",
                      message: item.title,
                    })
                  }
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.EmptyView
        icon={Icon.MagnifyingGlass}
        title="No matching items"
        description="Try another query."
      />
    </List>
  );
}
`;

  const readme = `# ${name}

Fast ${name} workflows inside [Hocus](https://gethocus.com).

## Commands

- **${name}**: Search and act on items.

## Permissions

- \`clipboard\`: Copy selected values to the OS clipboard.

## Development

\`\`\`bash
npx hocus-ext validate .
npx hocus-ext build .
\`\`\`
`;

  fs.writeFileSync(path.join(targetDir, "hocus.json"), JSON.stringify(manifest, null, 2) + "\n");
  fs.writeFileSync(path.join(targetDir, "src", "index.tsx"), indexTsx);
  fs.writeFileSync(path.join(targetDir, "assets", "icon.svg"), generateDefaultSvg(name));
  fs.writeFileSync(path.join(targetDir, "README.md"), readme);
  fs.writeFileSync(path.join(targetDir, "LICENSE"), generateMitLicense(author));

  return { targetDir, manifest };
}
