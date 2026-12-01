# Todoist

View, filter, complete, and quickly create Todoist tasks directly from Hocus.

## Commands
- **Todoist Tasks**: Browse active tasks with priority badges, filter by due date or priority, and mark tasks complete.
- **Quick Add Todoist Task**: Create tasks with natural-language due strings, labels, and priority levels.

## Permissions
- `network: ["api.todoist.com"]`: Fetch, create, and close tasks via the Todoist REST API v2.
- `secrets: true`: Store your optional Todoist API token in the OS Keychain.
- `clipboard: true`: Copy task titles and URLs.
