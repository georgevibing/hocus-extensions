import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { useFetch } from "@hocus/utils";

interface RedditPostData {
  id: string;
  title: string;
  author: string;
  score: number;
  num_comments: number;
  permalink: string;
  url: string;
  selftext?: string;
  is_self: boolean;
  domain?: string;
  link_flair_text?: string | null;
  created_utc?: number;
  stickied?: boolean;
}

interface RedditListing {
  data?: {
    children?: Array<{ data: RedditPostData }>;
  };
}

const SUBREDDITS = [
  { title: "r/programming", value: "programming" },
  { title: "r/rust", value: "rust" },
  { title: "r/macos", value: "macos" },
  { title: "r/webdev", value: "webdev" },
  { title: "r/LocalLLaMA", value: "LocalLLaMA" },
  { title: "r/design", value: "design" },
];

export default function BrowseRedditCommand() {
  const [subreddit, setSubreddit] = useState("programming");
  const endpoint = `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/hot.json?limit=30&raw_json=1`;

  const { data, isLoading, error, revalidate } = useFetch<RedditListing>(endpoint, {
    headers: {
      Accept: "application/json",
      "User-Agent": "HocusLauncher/1.0 (Reddit Extension)",
    },
    keepPreviousData: true,
    failureToastOptions: false,
  });

  const posts = (data?.data?.children ?? []).map((c) => c.data).filter(Boolean);
  const subUrl = `https://www.reddit.com/r/${subreddit}`;

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={posts.length > 0}
      searchBarPlaceholder={`Filter r/${subreddit} hot posts...`}
      searchBarAccessory={
        <List.Dropdown tooltip="Select Subreddit" value={subreddit} onChange={setSubreddit}>
          {SUBREDDITS.map((s) => (
            <List.Dropdown.Item key={s.value} title={s.title} value={s.value} />
          ))}
        </List.Dropdown>
      }
    >
      {error && posts.length === 0 ? (
        <List.EmptyView
          icon={Icon.Warning}
          title={`Could not load r/${subreddit}`}
          description={`${error.message}. Reddit may be temporarily rate-limiting or you may be offline.`}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title={`Open r/${subreddit} in Browser`} url={subUrl} />
            </ActionPanel>
          }
        />
      ) : posts.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.Globe}
          title={`No posts found in r/${subreddit}`}
          description="Try switching subreddits or refreshing."
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title={`Open r/${subreddit}`} url={subUrl} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title={`r/${subreddit} · Hot`} subtitle={`${posts.length} posts`}>
          {posts.map((post) => {
            const redditUrl = `https://www.reddit.com${post.permalink}`;
            const externalUrl = post.is_self ? redditUrl : post.url;
            const posted = post.created_utc
              ? new Date(post.created_utc * 1000).toLocaleString()
              : "";
            const body = (post.selftext ?? "").trim();
            const markdown = [
              `# ${post.title}`,
              "",
              body
                ? body.slice(0, 4000)
                : `External link: [${post.domain ?? externalUrl}](${externalUrl})`,
            ].join("\n");

            return (
              <List.Item
                key={post.id}
                id={post.id}
                icon={{
                  source: post.stickied ? Icon.Pin : Icon.Message,
                  tintColor: post.stickied ? Color.Green : Color.Orange,
                }}
                title={post.title}
                keywords={[post.author, post.link_flair_text ?? "", post.domain ?? ""].filter(Boolean)}
                accessories={[{ text: `▲ ${post.score}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Score" text={String(post.score)} />
                        <List.Item.Detail.Metadata.Label title="Comments" text={String(post.num_comments)} />
                        <List.Item.Detail.Metadata.Label title="Author" text={`u/${post.author}`} />
                        {post.link_flair_text && (
                          <List.Item.Detail.Metadata.TagList title="Flair">
                            <List.Item.Detail.Metadata.TagList.Item
                              text={post.link_flair_text}
                              color={Color.Orange}
                            />
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        {posted && <List.Item.Detail.Metadata.Label title="Posted" text={posted} />}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link title="Thread" text={`r/${subreddit}`} target={redditUrl} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open Reddit Post" url={redditUrl} />
                    {!post.is_self && (
                      <Action.OpenInBrowser
                        title="Open External Link"
                        url={externalUrl}
                        shortcut={{ modifiers: ["cmd"], key: "o" }}
                      />
                    )}
                    <Action.CopyToClipboard title="Copy Reddit Link" content={redditUrl} />
                    {!post.is_self && (
                      <Action.CopyToClipboard
                        title="Copy External Link"
                        content={externalUrl}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                    )}
                    <Action.OpenInBrowser title={`Open r/${subreddit}`} url={subUrl} />
                    <Action
                      title="Refresh Subreddit"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={revalidate}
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
