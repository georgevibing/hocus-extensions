import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { useFetch, usePromise } from "@hocus/utils";

interface NpmSuggestion {
  name: string;
  version: string;
  description: string;
}

interface NpmSearchResponse {
  objects: Array<{
    package: {
      name: string;
      version: string;
      description?: string;
    };
  }>;
}

interface BundlephobiaSize {
  name: string;
  version: string;
  size: number;
  gzip: number;
  dependencyCount: number;
  hasJSModule: boolean | string;
  hasSideEffects: boolean | string[];
  description?: string;
  repository?: string;
}

const STARTER_PACKAGES: NpmSuggestion[] = [
  { name: "react", version: "19.1.0", description: "React library for building user interfaces." },
  { name: "zod", version: "3.24.2", description: "TypeScript-first schema validation with static type inference." },
  { name: "dayjs", version: "1.11.13", description: "2KB immutable date-time library alternative to Moment.js." },
  { name: "date-fns", version: "4.1.0", description: "Modern JavaScript date utility library." },
  { name: "axios", version: "1.8.4", description: "Promise based HTTP client for the browser and node.js." },
  { name: "lodash-es", version: "4.17.21", description: "Lodash exported as ES modules." },
  { name: "zustand", version: "5.0.3", description: "Bear necessities for state management in React." },
  { name: "clsx", version: "2.1.1", description: "A tiny utility for constructing className strings conditionally." },
];

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${bytes} B`;
}

function estimateDownloadMs(gzipBytes: number, kbps: number): string {
  const seconds = (gzipBytes * 8) / (kbps * 1000);
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  return `${seconds.toFixed(2)} s`;
}

async function fetchBundleSize(pkgSpec: string): Promise<BundlephobiaSize | null> {
  if (!pkgSpec) return null;
  try {
    const res = await fetch(
      `https://bundlephobia.com/api/size?package=${encodeURIComponent(pkgSpec)}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return null;
    return (await res.json()) as BundlephobiaSize;
  } catch {
    return null;
  }
}

export default function SearchBundlephobia() {
  const [searchText, setSearchText] = useState("");
  const [selectedSpec, setSelectedSpec] = useState<string>("react@19.1.0");
  const trimmed = searchText.trim();

  const searchUrl = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(trimmed || "react")}&size=15`;
  const { data: searchData, isLoading: isSearching } = useFetch<NpmSearchResponse>(searchUrl, {
    execute: trimmed.length > 0,
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const packages: NpmSuggestion[] =
    trimmed.length > 0
      ? (searchData?.objects ?? []).map((o) => ({
          name: o.package.name,
          version: o.package.version,
          description: o.package.description || "No description provided.",
        }))
      : STARTER_PACKAGES;

  const { data: stats, isLoading: isLoadingStats } = usePromise(
    fetchBundleSize,
    [selectedSpec],
    {
      execute: selectedSpec.length > 0,
      failureToastOptions: false,
    },
  );

  return (
    <List
      isLoading={isSearching || isLoadingStats}
      isShowingDetail={packages.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      onSelectionChange={(id) => {
        if (id) setSelectedSpec(id);
      }}
      searchBarPlaceholder="Check bundle size for an npm package (e.g. zod, dayjs, axios)..."
    >
      {packages.length > 0 ? (
        <List.Section
          title={trimmed ? `npm Packages matching "${trimmed}"` : "Popular Packages"}
          subtitle="Select a package to inspect Bundlephobia stats"
        >
          {packages.map((pkg) => {
            const spec = `${pkg.name}@${pkg.version}`;
            const isSelected = selectedSpec === spec;
            const info = isSelected && stats && stats.name === pkg.name ? stats : null;
            const bundleUrl = `https://bundlephobia.com/package/${encodeURIComponent(spec)}`;
            const npmUrl = `https://www.npmjs.com/package/${encodeURIComponent(pkg.name)}`;

            const treeShakeable = info
              ? Boolean(info.hasJSModule) || info.hasSideEffects === false
              : false;

            const sizeSummary = info
              ? `${info.name}@${info.version}: ${formatBytes(info.size)} minified, ${formatBytes(info.gzip)} gzipped (${info.dependencyCount} deps)`
              : `${pkg.name}@${pkg.version}`;

            const markdown = info
              ? [
                  `# ${info.name} \`v${info.version}\``,
                  "",
                  info.description || pkg.description,
                  "",
                  `| Metric | Value |`,
                  `| --- | --- |`,
                  `| **Minified** | ${formatBytes(info.size)} |`,
                  `| **Minified + Gzipped** | ${formatBytes(info.gzip)} |`,
                  `| **Slow 3G** | ${estimateDownloadMs(info.gzip, 400)} |`,
                  `| **Emerging 4G** | ${estimateDownloadMs(info.gzip, 4000)} |`,
                ].join("\n")
              : [
                  `# ${pkg.name} \`v${pkg.version}\``,
                  "",
                  pkg.description,
                  "",
                  isSelected && isLoadingStats
                    ? "_Fetching bundle metrics from bundlephobia.com..._"
                    : "_Select this package to load live bundle size stats from Bundlephobia._",
                ].join("\n");

            return (
              <List.Item
                key={spec}
                id={spec}
                icon={{ source: Icon.BarChart, tintColor: Color.Purple }}
                title={pkg.name}
                accessories={[{ tag: `v${pkg.version}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label
                          title="Minified"
                          text={info ? formatBytes(info.size) : ", "}
                        />
                        <List.Item.Detail.Metadata.Label
                          title="Minified + Gzip"
                          text={info ? formatBytes(info.gzip) : ", "}
                        />
                        <List.Item.Detail.Metadata.TagList title="Tree-Shakeable">
                          <List.Item.Detail.Metadata.TagList.Item
                            text={info ? (treeShakeable ? "Yes" : "Limited") : "Pending"}
                            color={
                              !info
                                ? Color.SecondaryText
                                : treeShakeable
                                  ? Color.Green
                                  : Color.Orange
                            }
                          />
                        </List.Item.Detail.Metadata.TagList>
                        <List.Item.Detail.Metadata.Label
                          title="Dependencies"
                          text={info ? String(info.dependencyCount) : ", "}
                        />
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="Bundlephobia"
                          text="Open Report"
                          target={bundleUrl}
                        />
                        <List.Item.Detail.Metadata.Link
                          title="npm"
                          text="npmjs.com"
                          target={npmUrl}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on Bundlephobia" url={bundleUrl} />
                    <Action.OpenInBrowser title="Open on npmjs.com" url={npmUrl} />
                    <Action.CopyToClipboard
                      title="Copy Size Summary"
                      content={sizeSummary}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy npm install Command"
                      content={`npm install ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title="No Packages Found"
          description={`No npm packages matched "${trimmed}".`}
        />
      )}
    </List>
  );
}
