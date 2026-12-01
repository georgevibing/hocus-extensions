# `@hocus/api`

TypeScript declarations for building [Hocus](https://gethocus.com) extensions.

> **Runtime note:** `@hocus/api` is a **type-only package** at authoring time. At execution time, the Hocus runtime injects the native `@hocus/api` module directly, never bundle `@hocus/api` into your extension output (the `hocus-ext build` command marks it external automatically).

## Usage

```tsx
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";

export default function Command() {
  return (
    <List searchBarPlaceholder="Search items...">
      <List.Item
        title="Hocus"
        subtitle="Fast native launcher"
        icon={Icon.Globe}
        accessories={[{ tag: { value: "Native", color: Color.Orange } }]}
        actions={
          <ActionPanel>
            <Action.OpenInBrowser url="https://gethocus.com" />
          </ActionPanel>
        }
      />
    </List>
  );
}
```

See the full [API Reference](../../docs/API.md) and [Permissions Guide](../../docs/PERMISSIONS.md).
