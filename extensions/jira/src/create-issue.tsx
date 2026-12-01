import { useState } from "react";
import {
  Action,
  ActionPanel,
  Clipboard,
  Form,
  Icon,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
} from "@hocus/api";
import {
  JiraPreferences,
  buildAuthHeaders,
  isConfigured,
  normalizeSiteUrl,
} from "./jira-client";

interface FormValues {
  projectKey: string;
  issueType: string;
  summary: string;
  description: string;
  priority: string;
}

function toAdfDocument(text: string) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    type: "doc",
    version: 1,
    content:
      paragraphs.length > 0
        ? paragraphs.map((p) => ({
            type: "paragraph",
            content: [{ type: "text", text: p }],
          }))
        : [{ type: "paragraph", content: [] }],
  };
}

export default function Command() {
  const prefs = getPreferenceValues<JiraPreferences>();
  const configured = isConfigured(prefs);
  const siteUrl = normalizeSiteUrl(prefs.siteUrl);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: FormValues) {
    if (!configured) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Jira Credentials Required",
        message: "Configure Site URL, Email, and API Token in Extension Preferences.",
      });
      return;
    }

    const projectKey = (values.projectKey ?? "").trim().toUpperCase();
    const summary = (values.summary ?? "").trim();
    if (!projectKey || !summary) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Missing Required Fields",
        message: "Project Key and Summary are required.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await showToast({ style: Toast.Style.Animated, title: "Creating Jira issue..." });
      const fields: Record<string, unknown> = {
        project: { key: projectKey },
        summary,
        issuetype: { name: values.issueType || "Task" },
      };
      if ((values.description ?? "").trim()) {
        fields.description = toAdfDocument(values.description);
      }
      if (values.priority && values.priority !== "default") {
        fields.priority = { name: values.priority };
      }

      const res = await fetch(`${siteUrl}/rest/api/3/issue`, {
        method: "POST",
        headers: buildAuthHeaders(prefs.email ?? "", prefs.apiToken ?? ""),
        body: JSON.stringify({ fields }),
      });

      const body = (await res.json()) as {
        key?: string;
        errorMessages?: string[];
        errors?: Record<string, string>;
      };

      if (!res.ok || !body.key) {
        const msg =
          body.errorMessages?.[0] ||
          Object.values(body.errors ?? {})[0] ||
          `HTTP ${res.status}`;
        throw new Error(msg);
      }

      const url = `${siteUrl}/browse/${body.key}`;
      await Clipboard.copy(url);
      await showToast({
        style: Toast.Style.Success,
        title: `Created ${body.key}`,
        message: "Ticket URL copied to clipboard",
      });
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could Not Create Jira Ticket",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Create Jira Issue"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Jira Issue" icon={Icon.PlusCircle} onSubmit={handleSubmit} />
          <Action
            title="Open Extension Preferences"
            icon={Icon.Gear}
            onAction={openExtensionPreferences}
          />
          <Action.OpenInBrowser
            title="Manage Atlassian API Tokens"
            url="https://id.atlassian.com/manage-profile/security/api-tokens"
          />
        </ActionPanel>
      }
    >
      {!configured ? (
        <Form.Description
          title="Setup Required"
          text="Configure your Jira Cloud Site URL (*.atlassian.net), email, and API token in Extension Preferences to submit tickets."
        />
      ) : null}

      <Form.TextField
        id="projectKey"
        title="Project Key"
        placeholder="ENG"
        defaultValue={(prefs.defaultProject ?? "").trim().toUpperCase()}
      />

      <Form.Dropdown id="issueType" title="Issue Type" defaultValue="Task">
        <Form.Dropdown.Item value="Task" title="Task" />
        <Form.Dropdown.Item value="Bug" title="Bug" />
        <Form.Dropdown.Item value="Story" title="Story" />
        <Form.Dropdown.Item value="Epic" title="Epic" />
      </Form.Dropdown>

      <Form.TextField
        id="summary"
        title="Summary"
        placeholder="Short summary of the task or bug"
      />

      <Form.TextArea
        id="description"
        title="Description"
        placeholder="Context, reproduction steps, or acceptance criteria..."
      />

      <Form.Dropdown id="priority" title="Priority" defaultValue="default">
        <Form.Dropdown.Item value="default" title="Project Default" />
        <Form.Dropdown.Item value="Highest" title="Highest" />
        <Form.Dropdown.Item value="High" title="High" />
        <Form.Dropdown.Item value="Medium" title="Medium" />
        <Form.Dropdown.Item value="Low" title="Low" />
        <Form.Dropdown.Item value="Lowest" title="Lowest" />
      </Form.Dropdown>
    </Form>
  );
}
