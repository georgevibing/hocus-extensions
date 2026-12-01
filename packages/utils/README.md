# `@hocus/utils`

TypeScript declarations for hooks and helper utilities provided natively by the Hocus runtime.

> **Runtime note:** Like `@hocus/api`, `@hocus/utils` is injected in-process by Hocus at runtime and should remain external in bundled `.hocus-ext` archives.

## Included Utilities

- **Async & Caching Hooks**: `useFetch`, `usePromise`, `useCachedPromise`, `useCachedState`
- **CLI & Form Hooks**: `useExec`, `useForm` (+ `FormValidation`)
- **UI & Platform Helpers**: `getFavicon`, `getAvatarIcon`, `showFailureToast`, `runAppleScript`

## Example

```tsx
import { List } from "@hocus/api";
import { useFetch, getFavicon } from "@hocus/utils";

interface PackageHit {
  package: { name: string; version: string; description: string; links: { npm: string } };
}

export default function Command() {
  const { data, isLoading } = useFetch<{ objects: PackageHit[] }>(
    "https://registry.npmjs.org/-/v1/search?text=hocus&size=10",
  );

  return (
    <List isLoading={isLoading}>
      {data?.objects.map(({ package: pkg }) => (
        <List.Item
          key={pkg.name}
          icon={getFavicon(pkg.links.npm)}
          title={pkg.name}
          subtitle={pkg.description}
          accessories={[{ text: `v${pkg.version}` }]}
        />
      ))}
    </List>
  );
}
```
