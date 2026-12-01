import { useState } from "react";
import { Action, ActionPanel, Form, Icon, Toast, showToast } from "@hocus/api";
import { FeedSubscription, loadSubscriptions, saveSubscriptions } from "./storage";

interface AddFeedValues {
  title: string;
  url: string;
  category: string;
}

export default function AddRssFeedCommand() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: AddFeedValues) {
    const title = (values.title ?? "").trim();
    const url = (values.url ?? "").trim();
    const category = (values.category ?? "").trim();

    if (!title) {
      await showToast({ style: Toast.Style.Failure, title: "Feed title is required" });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error("URL must start with http:// or https://");
      }
    } catch {
      await showToast({
        style: Toast.Style.Failure,
        title: "Invalid feed URL",
        message: "Enter a full http:// or https:// RSS/Atom feed URL.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const existing = await loadSubscriptions();
      if (existing.some((f) => f.url.toLowerCase() === parsed.toString().toLowerCase())) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Feed already subscribed",
          message: title,
        });
        return;
      }

      const id = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `feed-${Date.now()}`;

      const nextFeed: FeedSubscription = {
        id: `${id}-${Date.now().toString(36)}`,
        title,
        url: parsed.toString(),
        category: category || undefined,
      };

      await saveSubscriptions([...existing, nextFeed]);
      await showToast({
        style: Toast.Style.Success,
        title: "Subscribed to feed",
        message: `${title} added to RSS Reader`,
      });
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to save feed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Add RSS / Atom Feed"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Feed" icon={Icon.PlusCircle} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="title" title="Feed Title" placeholder="Daring Fireball" autoFocus={true} />
      <Form.TextField
        id="url"
        title="Feed URL"
        placeholder="https://daringfireball.net/feeds/main"
        info="Supports RSS 2.0 and Atom XML feeds."
      />
      <Form.TextField id="category" title="Category" placeholder="Tech, Design, AI (optional)" />
    </Form>
  );
}
