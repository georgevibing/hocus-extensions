import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  Toast,
  environment,
  exec,
  showToast,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface ReminderItem {
  id: string;
  name: string;
  list: string;
  body: string;
  dueDate: string | null;
  priority: number;
}

const FETCH_REMINDERS_JXA = `
const app = Application("Reminders");
const items = [];
const lists = app.lists();
for (let i = 0; i < lists.length; i++) {
  const list = lists[i];
  const listName = list.name();
  const rems = list.reminders.whose({ completed: false })();
  for (let j = 0; j < rems.length; j++) {
    if (items.length >= 150) break;
    const r = rems[j];
    let due = null;
    try {
      const d = r.dueDate();
      if (d) due = d.toISOString();
    } catch (e) {}
    items.push({
      id: String(r.id()),
      name: String(r.name() || "Untitled Reminder"),
      list: String(listName || "Reminders"),
      body: String(r.body() || ""),
      dueDate: due,
      priority: Number(r.priority() || 0),
    });
  }
}
JSON.stringify(items);
`;

const COMPLETE_REMINDER_JXA = `
function run(argv) {
  const targetId = argv[0];
  const app = Application("Reminders");
  const lists = app.lists();
  for (let i = 0; i < lists.length; i++) {
    const rems = lists[i].reminders.whose({ completed: false })();
    for (let j = 0; j < rems.length; j++) {
      if (String(rems[j].id()) === targetId) {
        rems[j].completed = true;
        return "ok";
      }
    }
  }
  return "not_found";
}
`;

function priorityTag(priority: number): { label: string; color: Color } | null {
  if (priority >= 1 && priority <= 4) return { label: "High", color: Color.Red };
  if (priority === 5) return { label: "Medium", color: Color.Orange };
  if (priority >= 6 && priority <= 9) return { label: "Low", color: Color.Blue };
  return null;
}

export default function AppleRemindersListCommand() {
  const isMac = environment.platform === "macos";
  const [selectedList, setSelectedList] = useState("all");

  const { data, isLoading, error, revalidate } = usePromise(
    async (): Promise<ReminderItem[]> => {
      if (!isMac) return [];
      const result = await exec("osascript", ["-l", "JavaScript", "-e", FETCH_REMINDERS_JXA], {
        timeoutMs: 15000,
      });
      if (result.exitCode !== 0) {
        throw new Error(result.stderr.trim() || `osascript exited with code ${result.exitCode}`);
      }
      const raw = result.stdout.trim();
      if (!raw) return [];
      const parsed = JSON.parse(raw) as ReminderItem[];
      return Array.isArray(parsed) ? parsed : [];
    },
    [],
    { execute: isMac, failureToastOptions: false },
  );

  const reminders = data ?? [];
  const listNames = useMemo(() => {
    const set = new Set<string>();
    for (const r of reminders) set.add(r.list);
    return Array.from(set).sort();
  }, [reminders]);

  const filtered = useMemo(
    () => (selectedList === "all" ? reminders : reminders.filter((r) => r.list === selectedList)),
    [reminders, selectedList],
  );

  async function completeReminder(item: ReminderItem) {
    try {
      const res = await exec("osascript", ["-l", "JavaScript", "-e", COMPLETE_REMINDER_JXA, item.id], {
        timeoutMs: 10000,
      });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || "Failed to update reminder");
      }
      await showToast({ style: Toast.Style.Success, title: "Completed reminder", message: item.name });
      revalidate();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not complete reminder",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  if (!isMac) {
    return (
      <List searchBarPlaceholder="Apple Reminders">
        <List.EmptyView
          icon={Icon.Desktop}
          title="Apple Reminders requires macOS"
          description={`Current platform is "${environment.platform}". Apple Reminders integrates natively with macOS Reminders.app via osascript.`}
        />
      </List>
    );
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search incomplete reminders..."
      searchBarAccessory={
        listNames.length > 0 ? (
          <List.Dropdown tooltip="Filter by List" value={selectedList} onChange={setSelectedList}>
            <List.Dropdown.Item title="All Lists" value="all" />
            {listNames.map((name) => (
              <List.Dropdown.Item key={name} title={name} value={name} />
            ))}
          </List.Dropdown>
        ) : undefined
      }
    >
      {error ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Could not read Apple Reminders"
          description={`${error.message}. Grant Automation permission for Reminders.app in System Settings → Privacy & Security.`}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : filtered.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.CheckCircle}
          title="No incomplete reminders"
          description="You're all caught up! Use 'Create Apple Reminder' to add a new reminder."
          actions={
            <ActionPanel>
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Incomplete Reminders" subtitle={`${filtered.length} items`}>
          {filtered.map((item) => {
            const pTag = priorityTag(item.priority);
            const accessories: List.Item.Accessory[] = [{ tag: item.list }];
            if (item.dueDate) {
              accessories.push({
                icon: Icon.Calendar,
                text: new Date(item.dueDate).toLocaleDateString(),
              });
            }
            if (pTag) {
              accessories.push({ tag: { value: pTag.label, color: pTag.color } });
            }

            return (
              <List.Item
                key={item.id}
                id={item.id}
                icon={{ source: Icon.Circle, tintColor: pTag?.color ?? Color.Blue }}
                title={item.name}
                subtitle={item.body || undefined}
                keywords={[item.list]}
                accessories={accessories}
                actions={
                  <ActionPanel>
                    <Action
                      title="Mark Completed"
                      icon={Icon.CheckCircle}
                      onAction={() => completeReminder(item)}
                    />
                    <Action.CopyToClipboard title="Copy Reminder Title" content={item.name} />
                    {item.body && (
                      <Action.CopyToClipboard
                        title="Copy Notes"
                        content={item.body}
                        shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                      />
                    )}
                    <Action
                      title="Refresh Reminders"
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
