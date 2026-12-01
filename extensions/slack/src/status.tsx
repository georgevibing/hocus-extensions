import { useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Form,
  Icon,
  List,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
  useNavigation,
} from "@hocus/api";

interface Preferences {
  apiToken?: string;
  workspaceUrl?: string;
}

interface StatusPreset {
  id: string;
  title: string;
  subtitle: string;
  statusText: string;
  statusEmoji: string;
  durationMinutes: number;
  icon: Icon;
  color: Color;
}

const PRESETS: StatusPreset[] = [
  {
    id: "meeting",
    title: "In a meeting",
    subtitle: ":calendar: · 1 hour",
    statusText: "In a meeting",
    statusEmoji: ":calendar:",
    durationMinutes: 60,
    icon: Icon.Calendar,
    color: Color.Blue,
  },
  {
    id: "focus",
    title: "Focus mode",
    subtitle: ":headphones: · 2 hours",
    statusText: "Focus mode",
    statusEmoji: ":headphones:",
    durationMinutes: 120,
    icon: Icon.Moon,
    color: Color.Purple,
  },
  {
    id: "commuting",
    title: "Commuting",
    subtitle: ":bus: · 30 minutes",
    statusText: "Commuting",
    statusEmoji: ":bus:",
    durationMinutes: 30,
    icon: Icon.Compass,
    color: Color.Orange,
  },
  {
    id: "sick",
    title: "Out sick",
    subtitle: ":face_with_thermometer: · Rest of day",
    statusText: "Out sick",
    statusEmoji: ":face_with_thermometer:",
    durationMinutes: 480,
    icon: Icon.Heart,
    color: Color.Red,
  },
  {
    id: "clear",
    title: "Clear status",
    subtitle: "Remove current status text and emoji",
    statusText: "",
    statusEmoji: "",
    durationMinutes: 0,
    icon: Icon.XMarkCircle,
    color: Color.SecondaryText,
  },
];

async function updateSlackStatus(
  token: string,
  statusText: string,
  statusEmoji: string,
  durationMinutes: number,
): Promise<boolean> {
  if (!token) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Slack OAuth token required",
      message: "Configure your xoxp-... User OAuth token in Extension Preferences.",
      primaryAction: {
        title: "Open Preferences",
        onAction: () => {
          void openExtensionPreferences();
        },
      },
    });
    return false;
  }

  const expiration =
    durationMinutes > 0 ? Math.floor(Date.now() / 1000) + durationMinutes * 60 : 0;

  const res = await fetch("https://slack.com/api/users.profile.set", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      profile: {
        status_text: statusText,
        status_emoji: statusEmoji,
        status_expiration: expiration,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Slack HTTP error (${res.status})`);
  }

  const json = (await res.json()) as { ok: boolean; error?: string };
  if (!json.ok) {
    throw new Error(json.error || "Slack API returned ok: false");
  }

  return true;
}

function CustomStatusForm({
  token,
  onSuccess,
}: {
  token: string;
  onSuccess: (label: string) => void;
}) {
  const { pop } = useNavigation();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(values: { text: string; emoji: string; duration: string }) {
    setSubmitting(true);
    try {
      const ok = await updateSlackStatus(
        token,
        (values.text ?? "").trim(),
        (values.emoji ?? "").trim(),
        Number(values.duration || "60"),
      );
      if (ok) {
        const label = values.text?.trim() || "Cleared";
        await showToast({ style: Toast.Style.Success, title: "Slack status updated", message: label });
        onSuccess(label);
        pop();
      }
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to update Slack status",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={submitting}
      navigationTitle="Custom Slack Status"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Update Status" icon={Icon.Check} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="text" title="Status Text" placeholder="Deep work: ping if urgent" autoFocus={true} />
      <Form.TextField id="emoji" title="Emoji Code" placeholder=":laptop:" defaultValue=":speech_balloon:" />
      <Form.Dropdown id="duration" title="Clear After" defaultValue="60">
        <Form.Dropdown.Item value="30" title="30 minutes" />
        <Form.Dropdown.Item value="60" title="1 hour" />
        <Form.Dropdown.Item value="240" title="4 hours" />
        <Form.Dropdown.Item value="0" title="Don't clear" />
      </Form.Dropdown>
    </Form>
  );
}

export default function SlackStatusCommand() {
  const { apiToken, workspaceUrl } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const baseUrl = (workspaceUrl?.trim() || "https://app.slack.com/client").replace(/\/+$/, "");

  const [isUpdating, setIsUpdating] = useState(false);
  const [activeStatus, setActiveStatus] = useState<string | null>(null);

  async function applyPreset(preset: StatusPreset) {
    setIsUpdating(true);
    try {
      const ok = await updateSlackStatus(
        token,
        preset.statusText,
        preset.statusEmoji,
        preset.durationMinutes,
      );
      if (ok) {
        setActiveStatus(preset.id);
        await showToast({
          style: Toast.Style.Success,
          title: preset.id === "clear" ? "Slack status cleared" : `Status set: ${preset.title}`,
        });
      }
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to update status",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsUpdating(false);
    }
  }

  const workspaceLinks = [
    { id: "ws-home", title: "Open Slack Workspace", url: baseUrl, icon: Icon.Message },
    { id: "ws-apps", title: "Manage Slack OAuth Apps", url: "https://api.slack.com/apps", icon: Icon.Key },
    { id: "ws-status", title: "Slack System Status", url: "https://status.slack.com", icon: Icon.Globe },
  ];

  return (
    <List isLoading={isUpdating} searchBarPlaceholder="Choose a Slack status preset or workspace link...">
      {!token && (
        <List.Section title="Setup" subtitle="Optional: needed to set status via API">
          <List.Item
            id="configure-slack"
            icon={{ source: Icon.Key, tintColor: Color.Orange }}
            title="Configure Slack User OAuth Token"
            subtitle="Requires users.profile:write scope in Extension Preferences"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser title="Open Slack API Dashboard" url="https://api.slack.com/apps" />
              </ActionPanel>
            }
          />
        </List.Section>
      )}

      <List.Section title="Status Presets">
        {PRESETS.map((preset) => (
          <List.Item
            key={preset.id}
            id={preset.id}
            icon={{ source: preset.icon, tintColor: preset.color }}
            title={preset.title}
            subtitle={preset.subtitle}
            accessories={
              activeStatus === preset.id
                ? [{ tag: { value: "Active", color: Color.Green } }]
                : undefined
            }
            actions={
              <ActionPanel>
                <Action title={`Set "${preset.title}"`} icon={preset.icon} onAction={() => applyPreset(preset)} />
                <Action.Push
                  title="Set Custom Status..."
                  icon={Icon.Pencil}
                  shortcut={{ modifiers: ["cmd"], key: "n" }}
                  target={<CustomStatusForm token={token} onSuccess={() => setActiveStatus("custom")} />}
                />
                <Action.CopyToClipboard
                  title="Copy Status Text"
                  content={preset.statusText ? `${preset.statusEmoji} ${preset.statusText}` : ""}
                />
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              </ActionPanel>
            }
          />
        ))}
        <List.Item
          id="custom-status"
          icon={{ source: Icon.Pencil, tintColor: Color.Green }}
          title="Custom Status..."
          subtitle="Set custom text, emoji, and expiration"
          actions={
            <ActionPanel>
              <Action.Push
                title="Compose Custom Status"
                icon={Icon.Pencil}
                target={<CustomStatusForm token={token} onSuccess={() => setActiveStatus("custom")} />}
              />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Workspace Links">
        {workspaceLinks.map((link) => (
          <List.Item
            key={link.id}
            id={link.id}
            icon={link.icon}
            title={link.title}
            subtitle={link.url}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title={link.title} url={link.url} />
                <Action.CopyToClipboard title="Copy URL" content={link.url} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
