import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { useFetch } from "@hocus/utils";

interface NpmPackage {
  name: string;
  version: string;
  description?: string;
  keywords?: string[];
  date?: string;
  license?: string;
  publisher?: { username?: string };
  links: {
    npm: string;
    homepage?: string;
    repository?: string;
  };
}

interface NpmObject {
  package: NpmPackage;
  score: {
    final: number;
    detail: {
      quality: number;
      popularity: number;
      maintenance: number;
    };
  };
  downloads?: {
    monthly?: number;
    weekly?: number;
  };
}

interface NpmSearchResponse {
  total: number;
  objects: NpmObject[];
}

const STARTER_PACKAGES: NpmObject[] = [
  {
    package: {
      name: "react",
      version: "19.1.0",
      description: "React is a JavaScript library for building user interfaces.",
      keywords: ["react", "ui", "frontend"],
      license: "MIT",
      links: {
        npm: "https://www.npmjs.com/package/react",
        homepage: "https://react.dev/",
        repository: "https://github.com/facebook/react",
      },
    },
    score: { final: 0.96, detail: { quality: 0.98, popularity: 0.99, maintenance: 0.95 } },
  },
  {
    package: {
      name: "typescript",
      version: "5.8.3",
      description: "TypeScript is a language for application scale JavaScript development.",
      keywords: ["typescript", "compiler", "types"],
      license: "Apache-2.0",
      links: {
        npm: "https://www.npmjs.com/package/typescript",
        homepage: "https://www.typescriptlang.org/",
        repository: "https://github.com/microsoft/TypeScript",
      },
    },
    score: { final: 0.95, detail: { quality: 0.97, popularity: 0.98, maintenance: 0.94 } },
  },
  {
    package: {
      name: "vite",
      version: "6.3.0",
      description: "Native-ESM powered web dev build tool.",
      keywords: ["vite", "bundler", "esm"],
      license: "MIT",
      links: {
        npm: "https://www.npmjs.com/package/vite",
        homepage: "https://vite.dev",
        repository: "https://github.com/vitejs/vite",
      },
    },
    score: { final: 0.94, detail: { quality: 0.96, popularity: 0.93, maintenance: 0.96 } },
  },
  {
    package: {
      name: "zod",
      version: "3.24.2",
      description: "TypeScript-first schema declaration and validation library.",
      keywords: ["validation", "schema", "typescript"],
      license: "MIT",
      links: {
        npm: "https://www.npmjs.com/package/zod",
        homepage: "https://zod.dev",
        repository: "https://github.com/colinhacks/zod",
      },
    },
    score: { final: 0.93, detail: { quality: 0.95, popularity: 0.92, maintenance: 0.94 } },
  },
  {
    package: {
      name: "esbuild",
      version: "0.25.2",
      description: "An extremely fast bundler for the web.",
      keywords: ["bundler", "compiler", "minifier"],
      license: "MIT",
      links: {
        npm: "https://www.npmjs.com/package/esbuild",
        homepage: "https://esbuild.github.io/",
        repository: "https://github.com/evanw/esbuild",
      },
    },
    score: { final: 0.92, detail: { quality: 0.95, popularity: 0.91, maintenance: 0.93 } },
  },
  {
    package: {
      name: "vitest",
      version: "3.1.2",
      description: "Next generation testing framework powered by Vite.",
      keywords: ["test", "vite", "jest"],
      license: "MIT",
      links: {
        npm: "https://www.npmjs.com/package/vitest",
        homepage: "https://vitest.dev",
        repository: "https://github.com/vitest-dev/vitest",
      },
    },
    score: { final: 0.91, detail: { quality: 0.94, popularity: 0.89, maintenance: 0.95 } },
  },
];

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export default function SearchNpmPackages() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();

  const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(trimmed || "react")}&size=25`;
  const { data, isLoading, error } = useFetch<NpmSearchResponse>(url, {
    execute: trimmed.length > 0,
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const items = trimmed.length > 0 ? (data?.objects ?? []) : STARTER_PACKAGES;

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={items.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search npm packages (e.g. zod, tailwindcss, hono)..."
    >
      {items.length > 0 ? (
        <List.Section
          title={trimmed ? `Packages matching "${trimmed}"` : "Popular npm Packages"}
          subtitle={trimmed && data ? `${data.total.toLocaleString()} total` : "Type to search registry.npmjs.org"}
        >
          {items.map((obj) => {
            const pkg = obj.package;
            const markdown = [
              `# ${pkg.name}`,
              "",
              pkg.description || "_No description provided._",
              "",
              "### Install",
              "```bash",
              `npm install ${pkg.name}`,
              `pnpm add ${pkg.name}`,
              "```",
            ].join("\n");

            return (
              <List.Item
                key={pkg.name}
                id={pkg.name}
                icon={{ source: Icon.Box, tintColor: Color.Red }}
                title={pkg.name}
                accessories={[{ tag: `v${pkg.version}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Version" text={`v${pkg.version}`} />
                        {pkg.license && (
                          <List.Item.Detail.Metadata.Label title="License" text={pkg.license} />
                        )}
                        {obj.downloads?.weekly !== undefined && (
                          <List.Item.Detail.Metadata.Label
                            title="Weekly Downloads"
                            text={obj.downloads.weekly.toLocaleString()}
                          />
                        )}
                        <List.Item.Detail.Metadata.Label
                          title="Score"
                          text={`${pct(obj.score.final)} (Q ${pct(obj.score.detail.quality)} · P ${pct(obj.score.detail.popularity)} · M ${pct(obj.score.detail.maintenance)})`}
                        />
                        {pkg.publisher?.username && (
                          <List.Item.Detail.Metadata.Label
                            title="Publisher"
                            text={pkg.publisher.username}
                          />
                        )}
                        {pkg.keywords && pkg.keywords.length > 0 && (
                          <List.Item.Detail.Metadata.TagList title="Keywords">
                            {pkg.keywords.slice(0, 5).map((kw) => (
                              <List.Item.Detail.Metadata.TagList.Item
                                key={kw}
                                text={kw}
                                color={Color.SecondaryText}
                              />
                            ))}
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="npm"
                          text="npmjs.com"
                          target={pkg.links.npm}
                        />
                        {pkg.links.repository && (
                          <List.Item.Detail.Metadata.Link
                            title="Repository"
                            text="Source Code"
                            target={pkg.links.repository}
                          />
                        )}
                        {pkg.links.homepage && (
                          <List.Item.Detail.Metadata.Link
                            title="Homepage"
                            text="Docs / Website"
                            target={pkg.links.homepage}
                          />
                        )}
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on npmjs.com" url={pkg.links.npm} />
                    <Action.CopyToClipboard
                      title="Copy npm install Command"
                      content={`npm install ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy pnpm add Command"
                      content={`pnpm add ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy bun add Command"
                      content={`bun add ${pkg.name}`}
                    />
                    {pkg.links.repository && (
                      <Action.OpenInBrowser
                        title="Open Repository"
                        url={pkg.links.repository}
                        shortcut={{ modifiers: ["cmd"], key: "r" }}
                      />
                    )}
                    {pkg.links.homepage && (
                      <Action.OpenInBrowser title="Open Homepage" url={pkg.links.homepage} />
                    )}
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={error ? Icon.ExclamationMark : Icon.MagnifyingGlass}
          title={error ? "Unable to Reach npm Registry" : "No Packages Found"}
          description={error ? error.message : `No npm packages matched "${trimmed}".`}
        />
      )}
    </List>
  );
}
