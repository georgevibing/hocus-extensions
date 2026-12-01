import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface PyPiPackage {
  name: string;
  version: string;
  summary: string;
  author?: string;
  license?: string;
  requires_python?: string;
  project_url: string;
  docs_url?: string;
  home_page?: string;
  category?: string;
}

interface PyPiJsonResponse {
  info: {
    name: string;
    version: string;
    summary?: string;
    author?: string;
    license?: string;
    requires_python?: string;
    project_url?: string;
    package_url?: string;
    docs_url?: string;
    home_page?: string;
    project_urls?: Record<string, string>;
  };
}

const CURATED_PACKAGES: PyPiPackage[] = [
  {
    name: "requests",
    version: "2.32.3",
    summary: "Python HTTP for Humans.",
    license: "Apache-2.0",
    requires_python: ">=3.8",
    project_url: "https://pypi.org/project/requests/",
    docs_url: "https://requests.readthedocs.io",
    category: "HTTP",
  },
  {
    name: "fastapi",
    version: "0.115.12",
    summary: "FastAPI framework, high performance, easy to learn, fast to code, ready for production.",
    license: "MIT",
    requires_python: ">=3.8",
    project_url: "https://pypi.org/project/fastapi/",
    docs_url: "https://fastapi.tiangolo.com",
    category: "Web",
  },
  {
    name: "pydantic",
    version: "2.11.3",
    summary: "Data validation using Python type hints.",
    license: "MIT",
    requires_python: ">=3.9",
    project_url: "https://pypi.org/project/pydantic/",
    docs_url: "https://docs.pydantic.dev",
    category: "Validation",
  },
  {
    name: "httpx",
    version: "0.28.1",
    summary: "The next generation HTTP client with async and HTTP/2 support.",
    license: "BSD-3-Clause",
    requires_python: ">=3.8",
    project_url: "https://pypi.org/project/httpx/",
    docs_url: "https://www.python-httpx.org",
    category: "HTTP",
  },
  {
    name: "numpy",
    version: "2.2.4",
    summary: "Fundamental package for array computing in Python.",
    license: "BSD-3-Clause",
    requires_python: ">=3.10",
    project_url: "https://pypi.org/project/numpy/",
    docs_url: "https://numpy.org/doc/",
    category: "Data Science",
  },
  {
    name: "pandas",
    version: "2.2.3",
    summary: "Powerful data structures for data analysis, time series, and statistics.",
    license: "BSD-3-Clause",
    requires_python: ">=3.9",
    project_url: "https://pypi.org/project/pandas/",
    docs_url: "https://pandas.pydata.org/docs/",
    category: "Data Science",
  },
  {
    name: "pytest",
    version: "8.3.5",
    summary: "Simple powerful testing with Python.",
    license: "MIT",
    requires_python: ">=3.8",
    project_url: "https://pypi.org/project/pytest/",
    docs_url: "https://docs.pytest.org",
    category: "Testing",
  },
  {
    name: "ruff",
    version: "0.11.5",
    summary: "An extremely fast Python linter and code formatter, written in Rust.",
    license: "MIT",
    requires_python: ">=3.7",
    project_url: "https://pypi.org/project/ruff/",
    docs_url: "https://docs.astral.sh/ruff/",
    category: "Tooling",
  },
  {
    name: "uv",
    version: "0.6.14",
    summary: "An extremely fast Python package and project manager, written in Rust.",
    license: "MIT / Apache-2.0",
    requires_python: ">=3.8",
    project_url: "https://pypi.org/project/uv/",
    docs_url: "https://docs.astral.sh/uv/",
    category: "Tooling",
  },
  {
    name: "rich",
    version: "14.0.0",
    summary: "Render rich text, tables, progress bars, syntax highlighting, and tracebacks to the terminal.",
    license: "MIT",
    requires_python: ">=3.8",
    project_url: "https://pypi.org/project/rich/",
    docs_url: "https://rich.readthedocs.io",
    category: "CLI",
  },
  {
    name: "sqlalchemy",
    version: "2.0.40",
    summary: "Database Abstraction Library and ORM for Python.",
    license: "MIT",
    requires_python: ">=3.7",
    project_url: "https://pypi.org/project/sqlalchemy/",
    docs_url: "https://docs.sqlalchemy.org",
    category: "Database",
  },
  {
    name: "torch",
    version: "2.6.0",
    summary: "Tensors and Dynamic neural networks in Python with strong GPU acceleration.",
    license: "BSD-3-Clause",
    requires_python: ">=3.9",
    project_url: "https://pypi.org/project/torch/",
    docs_url: "https://pytorch.org/docs/",
    category: "ML",
  },
  {
    name: "flask",
    version: "3.1.0",
    summary: "A simple framework for building complex web applications.",
    license: "BSD-3-Clause",
    requires_python: ">=3.9",
    project_url: "https://pypi.org/project/flask/",
    docs_url: "https://flask.palletsprojects.com",
    category: "Web",
  },
  {
    name: "typer",
    version: "0.15.2",
    summary: "Build great CLIs easily using Python type hints.",
    license: "MIT",
    requires_python: ">=3.7",
    project_url: "https://pypi.org/project/typer/",
    docs_url: "https://typer.tiangolo.com",
    category: "CLI",
  },
];

async function lookupPackage(query: string): Promise<PyPiPackage | null> {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, "-");
  if (!normalized || !/^[a-z0-9._-]+$/.test(normalized)) {
    return null;
  }
  try {
    const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(normalized)}/json`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as PyPiJsonResponse;
    const info = json.info;
    const urls = info.project_urls ?? {};
    const docsUrl =
      info.docs_url ||
      urls.Documentation ||
      urls.Docs ||
      urls.Homepage ||
      info.home_page ||
      undefined;
    return {
      name: info.name,
      version: info.version,
      summary: info.summary || "No summary provided.",
      author: info.author || undefined,
      license: info.license ? info.license.slice(0, 48) : undefined,
      requires_python: info.requires_python || undefined,
      project_url: info.package_url || info.project_url || `https://pypi.org/project/${info.name}/`,
      docs_url: docsUrl,
      home_page: info.home_page || urls.Homepage || urls.Repository || undefined,
    };
  } catch {
    return null;
  }
}

export default function SearchPyPi() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();

  const { data: livePkg, isLoading } = usePromise(lookupPackage, [trimmed], {
    execute: trimmed.length >= 2,
    failureToastOptions: false,
  });

  const filteredCurated = useMemo(() => {
    if (!trimmed) return CURATED_PACKAGES;
    const lower = trimmed.toLowerCase();
    return CURATED_PACKAGES.filter(
      (pkg) =>
        pkg.name.toLowerCase().includes(lower) ||
        pkg.summary.toLowerCase().includes(lower) ||
        (pkg.category ?? "").toLowerCase().includes(lower),
    );
  }, [trimmed]);

  const items = useMemo(() => {
    const list: PyPiPackage[] = [];
    if (livePkg) {
      list.push(livePkg);
    }
    for (const pkg of filteredCurated) {
      if (!livePkg || pkg.name.toLowerCase() !== livePkg.name.toLowerCase()) {
        list.push(pkg);
      }
    }
    return list;
  }, [livePkg, filteredCurated]);

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={items.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search PyPI package name (e.g. requests, fastapi, polars)..."
    >
      {items.length > 0 ? (
        <List.Section
          title={trimmed ? `Results for "${trimmed}"` : "Popular Python Packages"}
          subtitle={livePkg ? "Live PyPI metadata loaded" : "Type any exact package name for live lookup"}
        >
          {items.map((pkg) => {
            const markdown = [
              `# ${pkg.name}`,
              "",
              pkg.summary,
              "",
              "### Install",
              "```bash",
              `pip install ${pkg.name}`,
              `uv add ${pkg.name}`,
              "```",
            ].join("\n");

            return (
              <List.Item
                key={pkg.name}
                id={pkg.name}
                icon={{ source: Icon.Box, tintColor: Color.Blue }}
                title={pkg.name}
                accessories={[{ tag: `v${pkg.version}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Version" text={pkg.version} />
                        {pkg.requires_python && (
                          <List.Item.Detail.Metadata.Label
                            title="Python"
                            text={pkg.requires_python}
                          />
                        )}
                        {pkg.license && (
                          <List.Item.Detail.Metadata.Label title="License" text={pkg.license} />
                        )}
                        {pkg.author && (
                          <List.Item.Detail.Metadata.Label title="Author" text={pkg.author} />
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="PyPI"
                          text="pypi.org"
                          target={pkg.project_url}
                        />
                        {pkg.docs_url && (
                          <List.Item.Detail.Metadata.Link
                            title="Documentation"
                            text="Open Docs"
                            target={pkg.docs_url}
                          />
                        )}
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on PyPI" url={pkg.project_url} />
                    <Action.CopyToClipboard
                      title="Copy pip install Command"
                      content={`pip install ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy uv add Command"
                      content={`uv add ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy poetry add Command"
                      content={`poetry add ${pkg.name}`}
                    />
                    {pkg.docs_url && (
                      <Action.OpenInBrowser
                        title="Open Documentation"
                        url={pkg.docs_url}
                        shortcut={{ modifiers: ["cmd"], key: "d" }}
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
          icon={Icon.MagnifyingGlass}
          title="Package Not Found"
          description={`No PyPI package named "${trimmed}" was found. Try checking the exact package slug.`}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser
                title={`Search "${trimmed}" on pypi.org`}
                url={`https://pypi.org/search/?q=${encodeURIComponent(trimmed)}`}
              />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
