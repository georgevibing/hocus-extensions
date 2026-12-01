import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { useFetch } from "@hocus/utils";

interface CrateItem {
  id: string;
  name: string;
  description: string | null;
  max_version: string;
  max_stable_version?: string | null;
  downloads: number;
  recent_downloads?: number | null;
  documentation?: string | null;
  repository?: string | null;
  homepage?: string | null;
}

interface CratesResponse {
  crates: CrateItem[];
  meta: {
    total: number;
  };
}

const STARTER_CRATES: CrateItem[] = [
  {
    id: "serde",
    name: "serde",
    description: "A generic serialization/deserialization framework.",
    max_version: "1.0.219",
    downloads: 460000000,
    recent_downloads: 42000000,
    documentation: "https://docs.rs/serde",
    repository: "https://github.com/serde-rs/serde",
  },
  {
    id: "tokio",
    name: "tokio",
    description: "An event-driven, non-blocking I/O platform for writing asynchronous applications.",
    max_version: "1.44.2",
    downloads: 340000000,
    recent_downloads: 35000000,
    documentation: "https://docs.rs/tokio",
    repository: "https://github.com/tokio-rs/tokio",
  },
  {
    id: "clap",
    name: "clap",
    description: "A simple to use, efficient, and full-featured Command Line Argument Parser.",
    max_version: "4.5.37",
    downloads: 290000000,
    recent_downloads: 26000000,
    documentation: "https://docs.rs/clap",
    repository: "https://github.com/clap-rs/clap",
  },
  {
    id: "reqwest",
    name: "reqwest",
    description: "Higher level HTTP client library for Rust.",
    max_version: "0.12.15",
    downloads: 175000000,
    recent_downloads: 18000000,
    documentation: "https://docs.rs/reqwest",
    repository: "https://github.com/seanmonstar/reqwest",
  },
  {
    id: "anyhow",
    name: "anyhow",
    description: "Flexible concrete Error type built on std::error::Error.",
    max_version: "1.0.98",
    downloads: 240000000,
    recent_downloads: 24000000,
    documentation: "https://docs.rs/anyhow",
    repository: "https://github.com/dtolnay/anyhow",
  },
  {
    id: "axum",
    name: "axum",
    description: "Web framework that focuses on ergonomics and modularity.",
    max_version: "0.8.3",
    downloads: 85000000,
    recent_downloads: 11000000,
    documentation: "https://docs.rs/axum",
    repository: "https://github.com/tokio-rs/axum",
  },
];

function formatDownloads(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export default function SearchCrates() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();

  const url = `https://crates.io/api/v1/crates?q=${encodeURIComponent(trimmed || "serde")}&per_page=25`;
  const { data, isLoading, error } = useFetch<CratesResponse>(url, {
    headers: {
      "User-Agent": "hocus-crates-io-extension/1.0.0",
    },
    execute: trimmed.length > 0,
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const crates = trimmed.length > 0 ? (data?.crates ?? []) : STARTER_CRATES;

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={crates.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search crates.io (e.g. serde, tokio, reqwest)..."
    >
      {crates.length > 0 ? (
        <List.Section
          title={trimmed ? `Crates matching "${trimmed}"` : "Popular Rust Crates"}
          subtitle={trimmed && data ? `${data.meta.total.toLocaleString()} matches` : "Type to search crates.io"}
        >
          {crates.map((crate) => {
            const version = crate.max_stable_version || crate.max_version;
            const cargoToml = `${crate.name} = "${version}"`;
            const cratesUrl = `https://crates.io/crates/${crate.name}`;
            const docsUrl = crate.documentation || `https://docs.rs/${crate.name}`;

            const markdown = [
              `# ${crate.name}`,
              "",
              crate.description || "_No description provided._",
              "",
              "### Cargo.toml",
              "```toml",
              cargoToml,
              "```",
              "",
              "### CLI",
              "```bash",
              `cargo add ${crate.name}`,
              "```",
            ].join("\n");

            return (
              <List.Item
                key={crate.id}
                id={crate.id}
                icon={{ source: Icon.Box, tintColor: Color.Orange }}
                title={crate.name}
                accessories={[{ tag: `v${version}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Latest Version" text={`v${version}`} />
                        <List.Item.Detail.Metadata.Label
                          title="Total Downloads"
                          text={formatDownloads(crate.downloads)}
                        />
                        {crate.recent_downloads != null && (
                          <List.Item.Detail.Metadata.Label
                            title="Recent Downloads"
                            text={formatDownloads(crate.recent_downloads)}
                          />
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="Registry"
                          text="crates.io"
                          target={cratesUrl}
                        />
                        <List.Item.Detail.Metadata.Link
                          title="Documentation"
                          text="docs.rs"
                          target={docsUrl}
                        />
                        {crate.repository && (
                          <List.Item.Detail.Metadata.Link
                            title="Repository"
                            text="Source Code"
                            target={crate.repository}
                          />
                        )}
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.CopyToClipboard
                      title="Copy Cargo.toml Dependency"
                      content={cargoToml}
                    />
                    <Action.OpenInBrowser title="Open on crates.io" url={cratesUrl} />
                    <Action.OpenInBrowser
                      title="Open docs.rs"
                      url={docsUrl}
                      shortcut={{ modifiers: ["cmd"], key: "d" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy cargo add Command"
                      content={`cargo add ${crate.name}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    {crate.repository && (
                      <Action.OpenInBrowser
                        title="Open Repository"
                        url={crate.repository}
                        shortcut={{ modifiers: ["cmd"], key: "r" }}
                      />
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
          title={error ? "Unable to Reach crates.io" : "No Crates Found"}
          description={error ? error.message : `No Rust crates matched "${trimmed}".`}
        />
      )}
    </List>
  );
}
