import { useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  getPreferenceValues,
  openExtensionPreferences,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  apiToken?: string;
}

interface PhTopicNode {
  name: string;
}

interface PhPostNode {
  id: string;
  name: string;
  tagline: string;
  description?: string | null;
  votesCount: number;
  commentsCount: number;
  url: string;
  website?: string | null;
  createdAt?: string;
  topics?: {
    edges: Array<{ node: PhTopicNode }>;
  };
}

interface PhGraphqlResponse {
  data?: {
    posts?: {
      edges: Array<{ node: PhPostNode }>;
    };
  };
  errors?: Array<{ message: string }>;
}

const POSTS_QUERY = `
query FeaturedPosts($order: PostsOrder!) {
  posts(first: 25, order: $order) {
    edges {
      node {
        id
        name
        tagline
        description
        votesCount
        commentsCount
        url
        website
        createdAt
        topics(first: 3) {
          edges {
            node {
              name
            }
          }
        }
      }
    }
  }
}
`;

const CURATED_LINKS = [
  {
    id: "ph-today",
    title: "Today's Featured Launches",
    subtitle: "Top products launching right now",
    url: "https://www.producthunt.com/",
    icon: Icon.Rocket,
  },
  {
    id: "ph-leaderboard",
    title: "Daily & Monthly Leaderboards",
    subtitle: "Top-voted launches by day, week, and month",
    url: "https://www.producthunt.com/leaderboard/daily",
    icon: Icon.Trophy,
  },
  {
    id: "ph-ai",
    title: "Topic: Artificial Intelligence",
    subtitle: "Latest AI tools and agents",
    url: "https://www.producthunt.com/topics/artificial-intelligence",
    icon: Icon.Stars,
  },
  {
    id: "ph-devtools",
    title: "Topic: Developer Tools",
    subtitle: "CLIs, frameworks, APIs, and editors",
    url: "https://www.producthunt.com/topics/developer-tools",
    icon: Icon.Terminal,
  },
  {
    id: "ph-productivity",
    title: "Topic: Productivity",
    subtitle: "Workflow, notes, and time-saving apps",
    url: "https://www.producthunt.com/topics/productivity",
    icon: Icon.Bolt,
  },
  {
    id: "ph-api",
    title: "Product Hunt API Dashboard",
    subtitle: "Generate a free developer token for live feed access",
    url: "https://www.producthunt.com/v2/oauth/applications",
    icon: Icon.Key,
  },
];

export default function FeaturedProductHuntCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const [order, setOrder] = useState("RANKING");

  const { data, isLoading, error, revalidate } = usePromise(
    async (sortOrder: string, authToken: string): Promise<PhPostNode[]> => {
      if (!authToken) return [];
      const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          query: POSTS_QUERY,
          variables: { order: sortOrder },
        }),
      });
      if (!res.ok) {
        throw new Error(`Product Hunt API error (${res.status})`);
      }
      const json = (await res.json()) as PhGraphqlResponse;
      if (json.errors?.length) {
        throw new Error(json.errors[0].message);
      }
      return (json.data?.posts?.edges ?? []).map((e) => e.node);
    },
    [order, token],
    { execute: Boolean(token), failureToastOptions: false },
  );

  const posts = data ?? [];

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={Boolean(token && posts.length > 0)}
      searchBarPlaceholder={
        token ? "Filter featured Product Hunt launches..." : "Filter Product Hunt quick links..."
      }
      searchBarAccessory={
        token ? (
          <List.Dropdown tooltip="Sort Order" value={order} onChange={setOrder}>
            <List.Dropdown.Item title="Featured Ranking" value="RANKING" />
            <List.Dropdown.Item title="Most Votes" value="VOTES" />
            <List.Dropdown.Item title="Newest" value="NEWEST" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {!token && (
        <List.Section title="Live Feed Setup" subtitle="Optional: connect API v2 for live launch list">
          <List.Item
            id="ph-setup"
            icon={{ source: Icon.Key, tintColor: Color.Orange }}
            title="Add Product Hunt Developer Token"
            subtitle="Open Extension Preferences to browse live launches inside Hocus"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser
                  title="Get Developer Token"
                  url="https://www.producthunt.com/v2/oauth/applications"
                />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {token && error && (
        <List.Section title="API Notice">
          <List.Item
            id="ph-err"
            icon={{ source: Icon.Warning, tintColor: Color.Red }}
            title="Could not load live Product Hunt feed"
            subtitle={error.message}
            actions={
              <ActionPanel>
                <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      {token && posts.length > 0 && (
        <List.Section title="Featured Launches" subtitle={`${posts.length} products`}>
          {posts.map((post) => {
            const topics = (post.topics?.edges ?? []).map((e) => e.node.name);
            const markdown = [
              `# ${post.name}`,
              `### ${post.tagline}`,
              "",
              post.description || "",
            ].join("\n");

            return (
              <List.Item
                key={post.id}
                id={post.id}
                icon={{ source: Icon.Rocket, tintColor: Color.Orange }}
                title={post.name}
                subtitle={post.tagline}
                keywords={[post.tagline, ...topics]}
                accessories={[{ text: `▲ ${post.votesCount}` }]}
                detail={
                  <List.Item.Detail
                    markdown={markdown}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Upvotes" text={String(post.votesCount)} />
                        <List.Item.Detail.Metadata.Label title="Comments" text={String(post.commentsCount)} />
                        {topics.length > 0 && (
                          <List.Item.Detail.Metadata.TagList title="Topics">
                            {topics.map((t) => (
                              <List.Item.Detail.Metadata.TagList.Item
                                key={t}
                                text={t}
                                color={Color.Orange}
                              />
                            ))}
                          </List.Item.Detail.Metadata.TagList>
                        )}
                        <List.Item.Detail.Metadata.Separator />
                        <List.Item.Detail.Metadata.Link title="Product Hunt" text="View Launch" target={post.url} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open on Product Hunt" url={post.url} />
                    {post.website && (
                      <Action.OpenInBrowser
                        title="Open Product Website"
                        url={post.website}
                        shortcut={{ modifiers: ["cmd"], key: "o" }}
                      />
                    )}
                    <Action.CopyToClipboard title="Copy Product Hunt Link" content={post.url} />
                    <Action
                      title="Refresh Feed"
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

      <List.Section title="Quick Links">
        {CURATED_LINKS.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={link.icon}
            title={link.title}
            subtitle={link.subtitle}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title={link.title} url={link.url} />
                <Action.CopyToClipboard title="Copy URL" content={link.url} />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
