import { useMemo, useState } from "react";
import { Action, ActionPanel, Grid } from "@hocus/api";
import { LUCIDE_CATEGORIES, LUCIDE_ICONS, type LucideIconEntry } from "./icons-data";

function toPascalCase(kebab: string): string {
  return kebab
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join("");
}

function buildSvgMarkup(body: string, strokeColor = "currentColor"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

function buildIconSource(body: string): { light: string; dark: string } {
  const lightSvg = buildSvgMarkup(body, "#18181B");
  const darkSvg = buildSvgMarkup(body, "#F4F4F5");
  return {
    light: `data:image/svg+xml;utf8,${encodeURIComponent(lightSvg)}`,
    dark: `data:image/svg+xml;utf8,${encodeURIComponent(darkSvg)}`,
  };
}

export default function SearchLucideIcons() {
  const [category, setCategory] = useState<string>("all");

  const grouped = useMemo(() => {
    const filtered =
      category === "all" ? LUCIDE_ICONS : LUCIDE_ICONS.filter((icon) => icon.category === category);
    const map = new Map<string, LucideIconEntry[]>();
    for (const icon of filtered) {
      const list = map.get(icon.category) || [];
      list.push(icon);
      map.set(icon.category, list);
    }
    return Array.from(map.entries());
  }, [category]);

  return (
    <Grid
      columns={6}
      inset={Grid.Inset.Large}
      searchBarPlaceholder={`Search ${LUCIDE_ICONS.length} offline Lucide icons...`}
      searchBarAccessory={
        <Grid.Dropdown tooltip="Filter by Category" value={category} onChange={setCategory}>
          <Grid.Dropdown.Item title={`All Categories (${LUCIDE_ICONS.length})`} value="all" />
          {LUCIDE_CATEGORIES.map((cat) => (
            <Grid.Dropdown.Item key={cat} title={cat} value={cat} />
          ))}
        </Grid.Dropdown>
      }
    >
      {grouped.map(([sectionTitle, icons]) => (
        <Grid.Section key={sectionTitle} title={sectionTitle} subtitle={`${icons.length} icons`}>
          {icons.map((icon) => {
            const componentName = toPascalCase(icon.name);
            const jsxTag = `<${componentName} />`;
            const reactImport = `import { ${componentName} } from "lucide-react";`;
            const cdnUrl = `https://unpkg.com/lucide-static@latest/icons/${icon.name}.svg`;
            const rawSvg = buildSvgMarkup(icon.body);
            const docsUrl = `https://lucide.dev/icons/${icon.name}`;

            return (
              <Grid.Item
                key={icon.name}
                id={icon.name}
                content={{ value: buildIconSource(icon.body), tooltip: `${componentName} (${icon.name})` }}
                title={icon.name}
                subtitle={componentName}
                keywords={[componentName, icon.category, ...icon.tags]}
                actions={
                  <ActionPanel>
                    <Action.CopyToClipboard
                      title={`Copy React JSX (${jsxTag})`}
                      content={jsxTag}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title={`Copy Icon Name (${icon.name})`}
                      content={icon.name}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy SVG CDN URL"
                      content={cdnUrl}
                      shortcut={{ modifiers: ["cmd", "opt"], key: "c" }}
                    />
                    <Action.CopyToClipboard title="Copy Inline SVG Markup" content={rawSvg} />
                    <Action.CopyToClipboard title="Copy React Import" content={reactImport} />
                    <Action.Paste title={`Paste ${jsxTag}`} content={jsxTag} />
                    <Action.OpenInBrowser title="Open on lucide.dev" url={docsUrl} />
                  </ActionPanel>
                }
              />
            );
          })}
        </Grid.Section>
      ))}
    </Grid>
  );
}
