import { useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  apiToken?: string;
}

interface TodoistTask {
  id: string;
  content: string;
  description?: string;
  priority: number; // Todoist API: 4 = P1 (highest), 1 = P4 (lowest)
  url?: string;
  labels?: string[];
  due?: {
    string?: string;
    date?: string;
  } | null;
}

function priorityBadge(apiPriority: number): { label: string; color: Color } {
  switch (apiPriority) {
    case 4:
      return { label: "P1", color: Color.Red };
    case 3:
      return { label: "P2", color: Color.Orange };
    case 2:
      return { label: "P3", color: Color.Blue };
    default:
      return { label: "P4", color: Color.SecondaryText };
  }
}

export default function TodoistTasksCommand() {
  const { apiToken } = getPreferenceValues<Preferences>();
  const token = apiToken?.trim() ?? "";
  const [filterMode, setFilterMode] = useState("all");

  const { data, isLoading, error, revalidate } = usePromise(
    async (authToken: string): Promise<TodoistTask[]> => {
      if (!authToken) return [];
      const res = await fetch("https://api.todoist.com/rest/v2/tasks", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        throw new Error(`Todoist API error (${res.status}): ${res.statusText}`);
      }
      const tasks = (await res.json()) as TodoistTask[];
      return Array.isArray(tasks) ? tasks : [];
    },
    [token],
    { execute: Boolean(token), failureToastOptions: false },
  );

  async function completeTask(task: TodoistTask) {
    if (!token) return;
    try {
      const res = await fetch(`https://api.todoist.com/rest/v2/tasks/${encodeURIComponent(task.id)}/close`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }
      await showToast({ style: Toast.Style.Success, title: "Task completed", message: task.content });
      revalidate();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to complete task",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const allTasks = data ?? [];
  const filteredTasks = allTasks.filter((t) => {
    if (filterMode === "today") {
      return Boolean(t.due?.date && t.due.date.slice(0, 10) <= todayIso);
    }
    if (filterMode === "high") {
      return t.priority >= 3;
    }
    return true;
  });

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder={token ? "Filter Todoist tasks..." : "Configure Todoist API token..."}
      searchBarAccessory={
        token ? (
          <List.Dropdown tooltip="Filter Tasks" value={filterMode} onChange={setFilterMode}>
            <List.Dropdown.Item title="All Active Tasks" value="all" />
            <List.Dropdown.Item title="Due Today / Overdue" value="today" />
            <List.Dropdown.Item title="High Priority (P1–P2)" value="high" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {!token ? (
        <List.Section title="Get Started with Todoist">
          <List.Item
            id="setup-token"
            icon={{ source: Icon.Key, tintColor: Color.Red }}
            title="Add Todoist API Token"
            subtitle="Open Extension Preferences to connect your Todoist account"
            actions={
              <ActionPanel>
                <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
                <Action.OpenInBrowser
                  title="Get API Token in Todoist Settings"
                  url="https://app.todoist.com/app/settings/integrations/developer"
                />
              </ActionPanel>
            }
          />
          <List.Item
            id="todoist-web"
            icon={Icon.Globe}
            title="Open Todoist Web App"
            subtitle="https://app.todoist.com"
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Open Todoist" url="https://app.todoist.com/app/today" />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : error ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Unable to load Todoist tasks"
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
            </ActionPanel>
          }
        />
      ) : filteredTasks.length === 0 ? (
        <List.EmptyView
          icon={Icon.CheckCircle}
          title="All caught up!"
          description="No active tasks match the current filter."
          actions={
            <ActionPanel>
              <Action title="Refresh Tasks" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.OpenInBrowser title="Open Todoist" url="https://app.todoist.com/app/today" />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Active Tasks" subtitle={`${filteredTasks.length} tasks`}>
          {filteredTasks.map((task) => {
            const badge = priorityBadge(task.priority);
            const accessories: List.Item.Accessory[] = [];
            if (task.due?.string || task.due?.date) {
              accessories.push({
                icon: Icon.Calendar,
                text: task.due.string ?? task.due.date ?? "",
              });
            }
            accessories.push({ tag: { value: badge.label, color: badge.color } });

            return (
              <List.Item
                key={task.id}
                id={task.id}
                icon={{ source: Icon.Circle, tintColor: badge.color }}
                title={task.content}
                subtitle={task.description || undefined}
                keywords={task.labels ?? []}
                accessories={accessories}
                actions={
                  <ActionPanel>
                    <Action
                      title="Complete Task"
                      icon={Icon.CheckCircle}
                      onAction={() => completeTask(task)}
                    />
                    {task.url && <Action.OpenInBrowser title="Open in Todoist" url={task.url} />}
                    <Action.CopyToClipboard title="Copy Task Content" content={task.content} />
                    {task.url && (
                      <Action.CopyToClipboard
                        title="Copy Task URL"
                        content={task.url}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                    )}
                    <Action
                      title="Refresh Tasks"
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
