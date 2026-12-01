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
}

interface QuickAddValues {
  content: string;
  description: string;
  dueString: string;
  priority: string;
  labels: string;
}

export default function QuickAddTodoistTaskCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: QuickAddValues) {
    const content = (values.content ?? "").trim();
    if (!token) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Todoist API token required",
        message: "Configure your Todoist token in Extension Preferences.",
        primaryAction: {
          title: "Open Preferences",
          onAction: () => {
            void openExtensionPreferences();
          },
        },
      });
      return;
    }

    if (!content) {
      await showToast({ style: Toast.Style.Failure, title: "Task name is required" });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        content,
        priority: Number(values.priority || "1"),
      };
      if (values.description?.trim()) {
        payload.description = values.description.trim();
      }
      if (values.dueString?.trim()) {
        payload.due_string = values.dueString.trim();
      }
      if (values.labels?.trim()) {
        payload.labels = values.labels
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean);
      }

      const res = await fetch("https://api.todoist.com/rest/v2/tasks", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Todoist API (${res.status}): ${text.slice(0, 120) || res.statusText}`);
      }

      await showToast({
        style: Toast.Style.Success,
        title: "Task added to Todoist",
        message: content,
      });
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not add task",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Quick Add Todoist Task"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Task" icon={Icon.PlusCircle} onSubmit={handleSubmit} />
          <Action.OpenInBrowser title="Open Todoist Web" url="https://app.todoist.com/app/today" />
          <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
        </ActionPanel>
      }
    >
      {!token && (
        <Form.Description
          title="Setup"
          text="Add your Todoist API token in Extension Preferences before creating tasks."
        />
      )}
      <Form.TextField id="content" title="Task" placeholder="Ship release notes" autoFocus={true} />
      <Form.TextArea id="description" title="Description" placeholder="Optional details or links..." />
      <Form.TextField
        id="dueString"
        title="Due Date"
        placeholder="tomorrow at 10am, every friday, next monday"
      />
      <Form.Dropdown id="priority" title="Priority" defaultValue="1">
        <Form.Dropdown.Item value="4" title="P1: Urgent" />
        <Form.Dropdown.Item value="3" title="P2: High" />
        <Form.Dropdown.Item value="2" title="P3: Medium" />
        <Form.Dropdown.Item value="1" title="P4: Normal" />
      </Form.Dropdown>
      <Form.TextField id="labels" title="Labels" placeholder="work, urgent (comma-separated)" />
    </Form>
  );
}
