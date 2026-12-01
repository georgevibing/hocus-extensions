import { useState } from "react";
import {
  Action,
  ActionPanel,
  Form,
  Icon,
  Toast,
  fs,
  getPreferenceValues,
  open,
  openExtensionPreferences,
  showToast,
} from "@hocus/api";

interface Preferences {
  vaultPath?: string;
  dailyNotesFolder?: string;
}

interface DailyNoteFormValues {
  entry: string;
  format: string;
  includeTime: boolean;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function DailyNoteCommand() {
  const prefs = getPreferenceValues<Preferences>();
  const vaultPath = (prefs.vaultPath ?? "~/Documents/Obsidian").trim().replace(/\/+$/, "");
  const dailyFolder = (prefs.dailyNotesFolder ?? "Daily Notes").trim().replace(/^\/+|\/+$/g, "");
  const today = getTodayDateString();
  const targetDir = dailyFolder ? `${vaultPath}/${dailyFolder}` : vaultPath;
  const targetFile = `${targetDir}/${today}.md`;

  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: DailyNoteFormValues) {
    const raw = (values.entry ?? "").trim();
    if (!raw) {
      await showToast({ style: Toast.Style.Failure, title: "Please enter a note to append" });
      return;
    }

    setIsSubmitting(true);
    try {
      const vaultExists = await fs.exists(vaultPath);
      if (!vaultExists) {
        await showToast({
          style: Toast.Style.Failure,
          title: "Obsidian vault folder not found",
          message: `Configured path "${vaultPath}" does not exist.`,
          primaryAction: {
            title: "Open Preferences",
            onAction: () => {
              void openExtensionPreferences();
            },
          },
        });
        return;
      }

      if (dailyFolder && !(await fs.exists(targetDir))) {
        await fs.mkdir(targetDir);
      }

      const timestamp = values.includeTime ? `**${getCurrentTimeString()}** ` : "";
      let formattedLine = `${timestamp}${raw}`;
      if (values.format === "bullet") {
        formattedLine = `- ${timestamp}${raw}`;
      } else if (values.format === "task") {
        formattedLine = `- [ ] ${timestamp}${raw}`;
      } else if (values.format === "quote") {
        formattedLine = `> ${timestamp}${raw}`;
      }

      let existing = "";
      if (await fs.exists(targetFile)) {
        existing = await fs.readTextFile(targetFile);
      } else {
        existing = `# ${today}\n`;
      }

      const separator = existing.endsWith("\n") ? "" : "\n";
      const updated = `${existing}${separator}${formattedLine}\n`;
      await fs.writeTextFile(targetFile, updated);

      await showToast({
        style: Toast.Style.Success,
        title: `Appended to ${today}.md`,
        message: raw.slice(0, 60),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to write daily note",
        message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle={`Daily Note (${today})`}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Append to Daily Note" icon={Icon.PlusCircle} onSubmit={handleSubmit} />
          <Action
            title="Open Today's Note in Obsidian"
            icon={Icon.AppWindow}
            onAction={() => open(`obsidian://open?path=${encodeURIComponent(targetFile)}`)}
          />
          <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
        </ActionPanel>
      }
    >
      <Form.Description title="Target File" text={targetFile} />
      <Form.TextArea
        id="entry"
        title="Entry"
        placeholder="Capture a quick note, idea, or task..."
        autoFocus={true}
        enableMarkdown={true}
      />
      <Form.Dropdown id="format" title="Format" defaultValue="bullet">
        <Form.Dropdown.Item value="bullet" title="Bullet Point (- )" />
        <Form.Dropdown.Item value="task" title="Checkbox Task (- [ ] )" />
        <Form.Dropdown.Item value="paragraph" title="Plain Paragraph" />
        <Form.Dropdown.Item value="quote" title="Blockquote (> )" />
      </Form.Dropdown>
      <Form.Checkbox id="includeTime" label="Prefix with current time (HH:MM)" defaultValue={true} />
    </Form>
  );
}
