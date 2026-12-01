import { useState } from "react";
import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Icon,
  List,
  Toast,
  confirmAlert,
  showToast,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";
import {
  DEFAULT_FEEDS,
  FeedArticle,
  FeedSubscription,
  loadSubscriptions,
  parseFeedXml,
  saveSubscriptions,
} from "./storage";

async function fetchFeedArticles(feeds: FeedSubscription[]): Promise<{
  articles: FeedArticle[];
  failedCount: number;
}> {
  let failedCount = 0;
  const settled = await Promise.all(
    feeds.map(async (feed) => {
      try {
        const res = await fetch(feed.url, {
          headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
        });
        if (!res.ok) {
          failedCount++;
          return [];
        }
        const xml = await res.text();
        return parseFeedXml(xml, feed);
      } catch {
        failedCount++;
        return [];
      }
    }),
  );

  const merged = settled.flat().sort((a, b) => b.publishedAt - a.publishedAt);
  return { articles: merged, failedCount };
}

export default function RssFeedsCommand() {
  const [selectedFeedId, setSelectedFeedId] = useState("all");

  const {
    data: subscriptions = DEFAULT_FEEDS,
    revalidate: reloadSubs,
  } = usePromise(loadSubscriptions, [], { failureToastOptions: false });

  const targetFeeds =
    selectedFeedId === "all"
      ? subscriptions
      : subscriptions.filter((f) => f.id === selectedFeedId);

  const { data, isLoading, revalidate } = usePromise(
    async (feeds: FeedSubscription[]) => fetchFeedArticles(feeds),
    [targetFeeds],
    { failureToastOptions: false },
  );

  const articles = data?.articles ?? [];

  async function removeCurrentFeed() {
    if (selectedFeedId === "all") return;
    const feed = subscriptions.find((f) => f.id === selectedFeedId);
    if (!feed) return;

    const confirmed = await confirmAlert({
      title: `Unsubscribe from ${feed.title}?`,
      message: feed.url,
      primaryAction: { title: "Remove Feed", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;

    const remaining = subscriptions.filter((f) => f.id !== selectedFeedId);
    await saveSubscriptions(remaining.length > 0 ? remaining : DEFAULT_FEEDS);
    setSelectedFeedId("all");
    await showToast({ style: Toast.Style.Success, title: `Removed ${feed.title}` });
    reloadSubs();
  }

  async function resetDefaults() {
    await saveSubscriptions(DEFAULT_FEEDS);
    setSelectedFeedId("all");
    await showToast({ style: Toast.Style.Success, title: "Restored default tech feeds" });
    reloadSubs();
  }

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={articles.length > 0}
      searchBarPlaceholder="Search RSS & Atom articles..."
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by Feed" value={selectedFeedId} onChange={setSelectedFeedId}>
          <List.Dropdown.Item title={`All Feeds (${subscriptions.length})`} value="all" />
          {subscriptions.map((feed) => (
            <List.Dropdown.Item key={feed.id} title={feed.title} value={feed.id} />
          ))}
        </List.Dropdown>
      }
    >
      {articles.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.Globe}
          title="No feed articles loaded"
          description="Check your internet connection or use 'Add RSS Feed' to subscribe to an RSS/Atom URL."
          actions={
            <ActionPanel>
              <Action title="Refresh Feeds" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action title="Restore Default Feeds" icon={Icon.RotateAntiClockwise} onAction={resetDefaults} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Articles" subtitle={`${articles.length} items`}>
          {articles.map((article) => {
            const markdown = [
              `# ${article.title}`,
              "",
              article.summary || `Read the full post on **${article.feedTitle}**.`,
            ].join("\n");

            return (
              <List.Item
                key={article.id}
                id={article.id}
                icon={{ source: Icon.Document, tintColor: Color.Orange }}
                title={article.title}
                keywords={[article.feedTitle]}
                accessories={[
                  { tag: { value: article.feedTitle, color: Color.Orange } },
                ]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Feed" text={article.feedTitle} />
                        {article.publishedLabel && (
                          <List.Item.Detail.Metadata.Label title="Published" text={article.publishedLabel} />
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link
                          title="Article"
                          text="Open Original"
                          target={article.link}
                        />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open Article" url={article.link} />
                    <Action.CopyToClipboard title="Copy Article Link" content={article.link} />
                    <Action.CopyToClipboard
                      title="Copy Markdown Link"
                      content={`[${article.title}](${article.link})`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action
                      title="Refresh Feeds"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
                    />
                    {selectedFeedId !== "all" && (
                      <Action
                        title="Remove Selected Feed"
                        icon={Icon.Trash}
                        style={Action.Style.Destructive}
                        onAction={removeCurrentFeed}
                      />
                    )}
                    <Action
                      title="Restore Default Feeds"
                      icon={Icon.RotateAntiClockwise}
                      onAction={resetDefaults}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}
    </List>
  );
}
