import { useState } from "react";
import {
  Action,
  ActionPanel,
  Form,
  Icon,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
} from "@hocus/api";

interface Preferences {
  apiToken?: string;
  defaultParentPageId?: string;
}

interface FormValues {
  title: string;
  parentPageId: string;
  emoji: string;
  content: string;
}

interface NotionCreatedPage {
  id: string;
  url?: string;
}

function buildParagraphBlocks(content: string) {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 50)
    .map((line) => ({
      object: "block",
      type: "paragraph",
      paragraph: {
        rich_text: [{ type: "text", text: { content: line.slice(0, 1900) } }],
      },
    }));
}

export default function CreateNotionPageCommand() {
  const { apiToken, defaultParentPageId } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastCreatedUrl, setLastCreatedUrl] = useState<string | null>(null);

  async function handleSubmit(values: FormValues) {
    const title = (values.title ?? "").trim();
    const parentId = (values.parentPageId ?? defaultParentPageId ?? "").trim();
    const emoji = (values.emoji ?? "").trim();
    const content = values.content ?? "";

    if (!token) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Notion token required",
        message: "Add your Notion Integration Token in Extension Preferences.",
        primaryAction: {
          title: "Open Preferences",
          onAction: () => {
            void openExtensionPreferences();
          },
        },
      });
      return;
    }

    if (!title) {
      await showToast({ style: Toast.Style.Failure, title: "Page title is required" });
      return;
    }

    if (!parentId) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Parent Page ID is required",
        message: "Provide a Notion Page ID or set a default in preferences.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        parent: { page_id: parentId },
        properties: {
          title: {
            title: [{ text: { content: title } }],
          },
        },
      };

      if (emoji) {
        payload.icon = { type: "emoji", emoji };
      }

      const blocks = buildParagraphBlocks(content);
      if (blocks.length > 0) {
        payload.children = blocks;
      }

      const res = await fetch("https://api.notion.com/v1/pages", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Notion-Version": "2022-06-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Notion API (${res.status}): ${errText.slice(0, 140) || res.statusText}`);
      }

      const created = (await res.json()) as NotionCreatedPage;
      const url = created.url ?? `https://www.notion.so/${created.id.replace(/-/g, "")}`;
      setLastCreatedUrl(url);

      await showToast({
        style: Toast.Style.Success,
        title: "Notion page created",
        message: title,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to create page",
        message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Create Notion Page"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Page" icon={Icon.NewDocument} onSubmit={handleSubmit} />
          {lastCreatedUrl && <Action.OpenInBrowser title="Open Last Created Page" url={lastCreatedUrl} />}
          <Action.OpenInBrowser title="Quick Create on notion.new" url="https://notion.new" />
          <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
        </ActionPanel>
      }
    >
      {!token && (
        <Form.Description
          title="Setup"
          text="Configure your Notion Integration Token in Extension Preferences and share your parent page with the integration."
        />
      )}
      <Form.TextField id="title" title="Page Title" placeholder="Meeting Notes: Sprint Review" autoFocus={true} />
      <Form.TextField
        id="parentPageId"
        title="Parent Page ID"
        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        defaultValue={defaultParentPageId ?? ""}
        info="Share the parent page with your Notion integration first."
      />
      <Form.TextField id="emoji" title="Icon Emoji" placeholder="📝 (optional)" />
      <Form.TextArea
        id="content"
        title="Content"
        placeholder="Write paragraphs separated by new lines..."
        enableMarkdown={true}
      />
      {lastCreatedUrl && <Form.Description title="Last Created" text={lastCreatedUrl} />}
    </Form>
  );
}
