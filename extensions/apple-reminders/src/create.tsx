import { useState } from "react";
import {
  Action,
  ActionPanel,
  Form,
  Icon,
  Toast,
  environment,
  exec,
  getPreferenceValues,
  showToast,
} from "@hocus/api";

interface Preferences {
  defaultList?: string;
}

interface CreateReminderValues {
  title: string;
  notes: string;
  listName: string;
  priority: string;
  dueDate: Date | null;
}

const CREATE_REMINDER_JXA = `
function run(argv) {
  const title = argv[0] || "";
  const notes = argv[1] || "";
  const listName = argv[2] || "";
  const priority = Number(argv[3] || "0");
  const dueIso = argv[4] || "";

  const app = Application("Reminders");
  let targetList = app.defaultList();
  if (listName) {
    const matched = app.lists.whose({ name: listName })();
    if (matched.length > 0) {
      targetList = matched[0];
    }
  }

  const props = { name: title };
  if (notes) props.body = notes;
  if (priority > 0) props.priority = priority;
  if (dueIso) {
    const parsed = new Date(dueIso);
    if (!isNaN(parsed.getTime())) {
      props.dueDate = parsed;
    }
  }

  const reminder = app.Reminder(props);
  targetList.reminders.push(reminder);
  return String(targetList.name());
}
`;

export default function CreateAppleReminderCommand() {
  const isMac = environment.platform === "macos";
  const { defaultList } = getPreferenceValues<Preferences>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: CreateReminderValues) {
    if (!isMac) {
      await showToast({
        style: Toast.Style.Failure,
        title: "macOS required",
        message: "Creating Apple Reminders is only supported on macOS.",
      });
      return;
    }

    const title = (values.title ?? "").trim();
    if (!title) {
      await showToast({ style: Toast.Style.Failure, title: "Reminder title is required" });
      return;
    }

    setIsSubmitting(true);
    try {
      const dueIso =
        values.dueDate instanceof Date && !Number.isNaN(values.dueDate.getTime())
          ? values.dueDate.toISOString()
          : "";
      const res = await exec(
        "osascript",
        [
          "-l",
          "JavaScript",
          "-e",
          CREATE_REMINDER_JXA,
          title,
          (values.notes ?? "").trim(),
          (values.listName ?? defaultList ?? "").trim(),
          values.priority || "0",
          dueIso,
        ],
        { timeoutMs: 12000 },
      );

      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || `osascript exited with code ${res.exitCode}`);
      }

      const listUsed = res.stdout.trim() || "Reminders";
      await showToast({
        style: Toast.Style.Success,
        title: "Reminder created",
        message: `Added "${title}" to ${listUsed}`,
      });
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to create reminder",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Create Apple Reminder"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Reminder" icon={Icon.PlusCircle} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      {!isMac && (
        <Form.Description
          title="Platform Notice"
          text={`Apple Reminders requires macOS (current platform: ${environment.platform}).`}
        />
      )}
      <Form.TextField id="title" title="Title" placeholder="Buy groceries" autoFocus={true} />
      <Form.TextArea id="notes" title="Notes" placeholder="Optional notes or links..." />
      <Form.TextField
        id="listName"
        title="List"
        defaultValue={defaultList ?? ""}
        placeholder="Reminders (leave blank for default list)"
      />
      <Form.DatePicker id="dueDate" title="Due Date" />
      <Form.Dropdown id="priority" title="Priority" defaultValue="0">
        <Form.Dropdown.Item value="0" title="None" />
        <Form.Dropdown.Item value="1" title="High" />
        <Form.Dropdown.Item value="5" title="Medium" />
        <Form.Dropdown.Item value="9" title="Low" />
      </Form.Dropdown>
    </Form>
  );
}
