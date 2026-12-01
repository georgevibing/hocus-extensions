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
import { usePromise } from "@hocus/utils";

interface Preferences {
  apiKey?: string;
}

interface LinearTeam {
  id: string;
  key: string;
  name: string;
}

interface FormValues {
  teamId: string;
  title: string;
  description: string;
  priority: string;
}

const TEAMS_QUERY = `
  query Teams {
    teams(first: 50) {
      nodes { id key name }
    }
  }
`;

const CREATE_ISSUE_MUTATION = `
  mutation CreateIssue($input: IssueCreateInput!) {
    issueCreate(input: $input) {
      success
      issue {
        id
        identifier
        title
        url
      }
    }
  }
`;

async function fetchTeams(apiKey: string): Promise<LinearTeam[]> {
  const res = await fetch("https://api.linear.app/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: apiKey.trim(),
    },
    body: JSON.stringify({ query: TEAMS_QUERY }),
  });
  if (!res.ok) {
    throw new Error(`Linear API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    data?: { teams?: { nodes: LinearTeam[] } };
    errors?: Array<{ message: string }>;
  };
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  return json.data?.teams?.nodes ?? [];
}

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();
  const trimmedKey = (apiKey ?? "").trim();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: teams, isLoading } = usePromise(
    async (key: string) => fetchTeams(key),
    [trimmedKey],
    { execute: trimmedKey.length > 0, failureToastOptions: false },
  );

  async function handleSubmit(values: FormValues) {
    if (!trimmedKey) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Linear API Key Required",
        message: "Add your Linear API key in Extension Preferences first.",
      });
      return;
    }

    const title = (values.title ?? "").trim();
    const teamId = (values.teamId ?? "").trim();
    if (!title || !teamId) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Missing Required Fields",
        message: "Please select a team and enter an issue title.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await showToast({ style: Toast.Style.Animated, title: "Creating Linear issue..." });
      const res = await fetch("https://api.linear.app/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: trimmedKey,
        },
        body: JSON.stringify({
          query: CREATE_ISSUE_MUTATION,
          variables: {
            input: {
              teamId,
              title,
              description: (values.description ?? "").trim() || undefined,
              priority: Number(values.priority || "0"),
            },
          },
        }),
      });

      const json = (await res.json()) as {
        data?: {
          issueCreate?: {
            success: boolean;
            issue?: { identifier: string; url: string };
          };
        };
        errors?: Array<{ message: string }>;
      };

      if (!res.ok || json.errors?.length || !json.data?.issueCreate?.success) {
        const msg = json.errors?.[0]?.message ?? `HTTP ${res.status}`;
        throw new Error(msg);
      }

      const created = json.data.issueCreate.issue;
      if (created?.url) {
        await Clipboard.copy(created.url);
      }
      await showToast({
        style: Toast.Style.Success,
        title: created ? `Created ${created.identifier}` : "Issue created",
        message: created?.url ? "Issue URL copied to clipboard" : undefined,
      });
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Create Issue",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isLoading || isSubmitting}
      navigationTitle="Create Linear Issue"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Issue" icon={Icon.PlusCircle} onSubmit={handleSubmit} />
          <Action
            title="Open Extension Preferences"
            icon={Icon.Gear}
            onAction={openExtensionPreferences}
          />
          <Action.OpenInBrowser
            title="Create API Key in Linear"
            url="https://linear.app/settings/api"
          />
        </ActionPanel>
      }
    >
      {!trimmedKey ? (
        <Form.Description
          title="Setup Required"
          text="Add your Linear API key in Extension Preferences to load teams and submit issues directly from Hocus."
        />
      ) : null}

      {teams && teams.length > 0 ? (
        <Form.Dropdown id="teamId" title="Team" defaultValue={teams[0].id}>
          {teams.map((team) => (
            <Form.Dropdown.Item
              key={team.id}
              value={team.id}
              title={`${team.name} (${team.key})`}
            />
          ))}
        </Form.Dropdown>
      ) : (
        <Form.TextField
          id="teamId"
          title="Team ID"
          placeholder="Configure API key to auto-load teams"
        />
      )}

      <Form.TextField id="title" title="Title" placeholder="Fix crash when refreshing token" />

      <Form.TextArea
        id="description"
        title="Description"
        placeholder="Markdown description, steps to reproduce, or acceptance criteria..."
        enableMarkdown
      />

      <Form.Dropdown id="priority" title="Priority" defaultValue="0">
        <Form.Dropdown.Item value="0" title="No Priority" />
        <Form.Dropdown.Item value="1" title="Urgent" />
        <Form.Dropdown.Item value="2" title="High" />
        <Form.Dropdown.Item value="3" title="Medium" />
        <Form.Dropdown.Item value="4" title="Low" />
      </Form.Dropdown>
    </Form>
  );
}
