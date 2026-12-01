import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Detail,
  Icon,
  List,
  Toast,
  exec,
  showToast,
} from "@hocus/api";
import { showFailureToast, useCachedPromise, usePromise } from "@hocus/utils";

interface BrewFormula {
  name: string;
  desc: string;
  homepage: string;
  version: string;
  license?: string;
}

interface RawFormula {
  name: string;
  desc?: string;
  homepage?: string;
  versions?: { stable?: string };
  license?: string;
}

const STARTER_FORMULAE: BrewFormula[] = [
  {
    name: "ripgrep",
    desc: "Search tool like grep and The Silver Searcher",
    homepage: "https://github.com/BurntSushi/ripgrep",
    version: "14.1.1",
    license: "MIT",
  },
  {
    name: "fd",
    desc: "Simple, fast and user-friendly alternative to find",
    homepage: "https://github.com/sharkdp/fd",
    version: "10.2.0",
    license: "MIT",
  },
  {
    name: "jq",
    desc: "Lightweight and flexible command-line JSON processor",
    homepage: "https://jqlang.github.io/jq/",
    version: "1.7.1",
    license: "MIT",
  },
  {
    name: "fzf",
    desc: "Command-line fuzzy finder written in Go",
    homepage: "https://github.com/junegunn/fzf",
    version: "0.60.3",
    license: "MIT",
  },
  {
    name: "bat",
    desc: "Clone of cat(1) with syntax highlighting and Git integration",
    homepage: "https://github.com/sharkdp/bat",
    version: "0.25.0",
    license: "MIT",
  },
  {
    name: "gh",
    desc: "GitHub command-line tool",
    homepage: "https://cli.github.com/",
    version: "2.69.0",
    license: "MIT",
  },
  {
    name: "git",
    desc: "Distributed revision control system",
    homepage: "https://git-scm.com",
    version: "2.49.0",
    license: "GPL-2.0-only",
  },
  {
    name: "node",
    desc: "Open-source, cross-platform JavaScript runtime environment",
    homepage: "https://nodejs.org/",
    version: "23.11.0",
    license: "MIT",
  },
];

interface BrewAnalyticsResponse {
  items?: Array<{
    formula: string;
    count: string;
  }>;
}

async function fetchFormulaIndex(): Promise<BrewFormula[]> {
  try {
    const res = await fetch("https://formulae.brew.sh/api/analytics/install/30d.json");
    if (!res.ok) return STARTER_FORMULAE;
    const raw = (await res.json()) as BrewAnalyticsResponse;
    const starterMap = new Map(STARTER_FORMULAE.map((f) => [f.name.toLowerCase(), f]));
    const out: BrewFormula[] = [];
    const seen = new Set<string>();
    for (const item of (raw.items ?? []).slice(0, 1500)) {
      const name = (item.formula || "").trim().split(/\s+/)[0];
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const starter = starterMap.get(name.toLowerCase());
      if (starter) {
        out.push(starter);
      } else {
        out.push({
          name,
          desc: `${item.count} installs in the last 30 days on Homebrew.`,
          homepage: `https://formulae.brew.sh/formula/${encodeURIComponent(name)}`,
          version: "stable",
        });
      }
    }
    for (const starter of STARTER_FORMULAE) {
      if (!seen.has(starter.name.toLowerCase())) {
        out.unshift(starter);
      }
    }
    return out.length > 0 ? out : STARTER_FORMULAE;
  } catch {
    return STARTER_FORMULAE;
  }
}

async function fetchExactFormula(query: string): Promise<BrewFormula | null> {
  const slug = query.trim().toLowerCase();
  if (!slug || slug.length < 2 || !/^[a-z0-9@._+-]+$/.test(slug)) return null;
  try {
    const res = await fetch(`https://formulae.brew.sh/api/formula/${encodeURIComponent(slug)}.json`);
    if (!res.ok) return null;
    const f = (await res.json()) as RawFormula;
    if (!f || !f.name) return null;
    return {
      name: f.name,
      desc: f.desc || "No description provided.",
      homepage: f.homepage || `https://formulae.brew.sh/formula/${encodeURIComponent(f.name)}`,
      version: f.versions?.stable || "latest",
      license: f.license,
    };
  } catch {
    return null;
  }
}

function BrewInfoView({ name }: { name: string }) {
  const { data, isLoading, error } = usePromise(
    async (pkg: string) => {
      const res = await exec("brew", ["info", pkg], { timeoutMs: 15000 });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || "Failed to run brew info");
      }
      return res.stdout;
    },
    [name],
    { failureToastOptions: false },
  );

  const markdown = error
    ? `# ${name}\n\nUnable to run \`brew info ${name}\`:\n\n\`\`\`\n${error.message}\n\`\`\``
    : `# brew info ${name}\n\n\`\`\`\n${data || "Loading..."}\n\`\`\``;

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={`brew info ${name}`}
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action.OpenInBrowser
            title="Open on formulae.brew.sh"
            url={`https://formulae.brew.sh/formula/${encodeURIComponent(name)}`}
          />
          <Action.CopyToClipboard title="Copy Install Command" content={`brew install ${name}`} />
        </ActionPanel>
      }
    />
  );
}

export default function SearchHomebrew() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();
  const { data: formulae, isLoading: isIndexLoading } = useCachedPromise(fetchFormulaIndex, [], {
    initialData: STARTER_FORMULAE,
    keepPreviousData: true,
    failureToastOptions: false,
  });
  const { data: exactFormula, isLoading: isLookupLoading } = usePromise(
    fetchExactFormula,
    [trimmed],
    {
      execute: trimmed.length >= 2,
      failureToastOptions: false,
    },
  );
  const isLoading = isIndexLoading || isLookupLoading;

  const filtered = useMemo(() => {
    const q = trimmed.toLowerCase();
    const source = formulae ?? STARTER_FORMULAE;
    if (!q) return source.slice(0, 40);
    const exact: BrewFormula[] = exactFormula ? [exactFormula] : [];
    const prefix: BrewFormula[] = [];
    const rest: BrewFormula[] = [];
    for (const item of source) {
      const n = item.name.toLowerCase();
      if (exactFormula && n === exactFormula.name.toLowerCase()) continue;
      if (n === q) exact.push(item);
      else if (n.startsWith(q)) prefix.push(item);
      else if (n.includes(q) || item.desc.toLowerCase().includes(q)) rest.push(item);
      if (exact.length + prefix.length + rest.length >= 60) break;
    }
    return [...exact, ...prefix, ...rest].slice(0, 40);
  }, [formulae, trimmed, exactFormula]);

  async function installFormula(name: string) {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Installing ${name}...` });
    try {
      const res = await exec("brew", ["install", name], { timeoutMs: 120000 });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || `brew install exited with ${res.exitCode}`);
      }
      toast.style = Toast.Style.Success;
      toast.title = `Installed ${name}`;
    } catch (err) {
      await showFailureToast(err, { title: `Failed to install ${name}` });
    }
  }

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={filtered.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search Homebrew formulae (e.g. ripgrep, jq, ffmpeg)..."
    >
      {filtered.length > 0 ? (
        <List.Section
          title={searchText.trim() ? `Matches for "${searchText.trim()}"` : "Homebrew Formulae"}
          subtitle={`${formulae.length.toLocaleString()} indexed`}
        >
          {filtered.map((item) => {
            const formulaUrl = `https://formulae.brew.sh/formula/${encodeURIComponent(item.name)}`;
            const markdown = [
              `# ${item.name}`,
              "",
              item.desc,
              "",
              "### Install",
              "```bash",
              `brew install ${item.name}`,
              "```",
            ].join("\n");

            return (
              <List.Item
                key={item.name}
                id={item.name}
                icon={{ source: Icon.Terminal, tintColor: Color.Orange }}
                title={item.name}
                accessories={[{ tag: item.version }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Version" text={item.version} />
                        {item.license && (
                          <List.Item.Detail.Metadata.Label title="License" text={item.license} />
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="Formula"
                          text="formulae.brew.sh"
                          target={formulaUrl}
                        />
                        <List.Item.Detail.Metadata.Link
                          title="Homepage"
                          text={item.homepage}
                          target={item.homepage}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action
                      title="Install Formula"
                      icon={Icon.Download}
                      onAction={() => installFormula(item.name)}
                    />
                    <Action.Push
                      title="Show brew info"
                      icon={Icon.Info}
                      target={<BrewInfoView name={item.name} />}
                      shortcut={{ modifiers: ["cmd"], key: "i" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Install Command"
                      content={`brew install ${item.name}`}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.OpenInBrowser title="Open Formula Page" url={formulaUrl} />
                    <Action.OpenInBrowser title="Open Homepage" url={item.homepage} />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title="No Formulae Found"
          description={`No Homebrew formula matched "${searchText.trim()}".`}
        />
      )}
    </List>
  );
}
