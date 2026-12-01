import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { useFetch } from "@hocus/utils";

interface MdnDocument {
  mdn_url: string;
  slug: string;
  locale: string;
  title: string;
  summary: string;
  popularity?: number;
}

interface MdnSearchResponse {
  documents: MdnDocument[];
  metadata?: {
    total?: { value: number };
  };
}

const STARTER_DOCS: MdnDocument[] = [
  {
    mdn_url: "/en-US/docs/Web/API/Fetch_API/Using_Fetch",
    slug: "Web/API/Fetch_API/Using_Fetch",
    locale: "en-US",
    title: "Using the Fetch API",
    summary: "The Fetch API provides a JavaScript interface for making HTTP requests and processing the responses.",
  },
  {
    mdn_url: "/en-US/docs/Web/CSS/CSS_grid_layout",
    slug: "Web/CSS/CSS_grid_layout",
    locale: "en-US",
    title: "CSS grid layout",
    summary: "CSS grid layout excels at dividing a page into major regions or defining relationships in size, position, and layer.",
  },
  {
    mdn_url: "/en-US/docs/Web/CSS/CSS_flexible_box_layout",
    slug: "Web/CSS/CSS_flexible_box_layout",
    locale: "en-US",
    title: "CSS flexible box layout",
    summary: "Flexbox is a one-dimensional layout method for arranging items in rows or columns.",
  },
  {
    mdn_url: "/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise",
    slug: "Web/JavaScript/Reference/Global_Objects/Promise",
    locale: "en-US",
    title: "Promise",
    summary: "The Promise object represents the eventual completion (or failure) of an asynchronous operation and its resulting value.",
  },
  {
    mdn_url: "/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map",
    slug: "Web/JavaScript/Reference/Global_Objects/Array/map",
    locale: "en-US",
    title: "Array.prototype.map()",
    summary: "Creates a new array populated with the results of calling a provided function on every element in the calling array.",
  },
  {
    mdn_url: "/en-US/docs/Web/API/URL",
    slug: "Web/API/URL",
    locale: "en-US",
    title: "URL",
    summary: "The URL interface is used to parse, construct, normalize, and encode URLs.",
  },
  {
    mdn_url: "/en-US/docs/Web/CSS/Using_CSS_custom_properties",
    slug: "Web/CSS/Using_CSS_custom_properties",
    locale: "en-US",
    title: "Using CSS custom properties (variables)",
    summary: "Custom properties contain specific values to be reused throughout a document using the var() function.",
  },
  {
    mdn_url: "/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat",
    slug: "Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat",
    locale: "en-US",
    title: "Intl.DateTimeFormat",
    summary: "Enables language-sensitive date and time formatting.",
  },
];

function categoryFromSlug(slug: string): { label: string; color: Color } {
  if (slug.startsWith("Web/JavaScript")) return { label: "JavaScript", color: Color.Yellow };
  if (slug.startsWith("Web/CSS")) return { label: "CSS", color: Color.Blue };
  if (slug.startsWith("Web/HTML")) return { label: "HTML", color: Color.Orange };
  if (slug.startsWith("Web/API")) return { label: "Web API", color: Color.Green };
  if (slug.startsWith("Web/HTTP")) return { label: "HTTP", color: Color.Purple };
  return { label: "MDN", color: Color.SecondaryText };
}

export default function SearchMdnDocs() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();

  const url = `https://developer.mozilla.org/api/v1/search?q=${encodeURIComponent(trimmed || "fetch")}&locale=en-US&size=25`;
  const { data, isLoading, error } = useFetch<MdnSearchResponse>(url, {
    execute: trimmed.length > 0,
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const docs = trimmed.length > 0 ? (data?.documents ?? []) : STARTER_DOCS;

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={docs.length > 0}
      filtering={false}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search MDN Web Docs (e.g. grid, AbortController, flex)..."
    >
      {docs.length > 0 ? (
        <List.Section
          title={trimmed ? `MDN Results for "${trimmed}"` : "Popular MDN References"}
          subtitle={
            trimmed && data?.metadata?.total?.value
              ? `${data.metadata.total.value.toLocaleString()} articles`
              : "Type to search developer.mozilla.org"
          }
        >
          {docs.map((doc) => {
            const fullUrl = `https://developer.mozilla.org${doc.mdn_url}`;
            const cat = categoryFromSlug(doc.slug);
            const markdown = [
              `# ${doc.title}`,
              "",
              doc.summary || "_No summary available._",
              "",
              `\`${doc.slug}\``,
            ].join("\n");

            return (
              <List.Item
                key={doc.mdn_url}
                id={doc.mdn_url}
                icon={{ source: Icon.Book, tintColor: cat.color }}
                title={doc.title}
                accessories={[{ tag: { value: cat.label, color: cat.color } }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.TagList title="Topic">
                          <List.Item.Detail.Metadata.TagList.Item
                            text={cat.label}
                            color={cat.color}
                          />
                        </List.Item.Detail.Metadata.TagList>
                        <List.Item.Detail.Metadata.Label title="Locale" text={doc.locale || "en-US"} />
                        <List.Item.Detail.Metadata.Label title="Path" text={doc.slug} />
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="Documentation"
                          text="developer.mozilla.org"
                          target={fullUrl}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on MDN" url={fullUrl} />
                    <Action.CopyToClipboard
                      title="Copy MDN URL"
                      content={fullUrl}
                      shortcut={{ modifiers: ["cmd"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy Markdown Link"
                      content={`[${doc.title}](${fullUrl})`}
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
          icon={error ? Icon.ExclamationMark : Icon.MagnifyingGlass}
          title={error ? "Unable to Reach MDN" : "No Articles Found"}
          description={error ? error.message : `No MDN Web Docs matched "${trimmed}".`}
        />
      )}
    </List>
  );
}
