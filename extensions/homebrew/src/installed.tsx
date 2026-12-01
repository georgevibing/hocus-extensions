import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Icon,
  List,
  Toast,
  confirmAlert,
  exec,
  showToast,
} from "@hocus/api";
import { showFailureToast, usePromise } from "@hocus/utils";

interface InstalledFormula {
  name: string;
  versions: string;
}

async function listInstalled(): Promise<{ items: InstalledFormula[]; unavailable?: string }> {
  try {
    const res = await exec("brew", ["list", "--formula", "--versions"], { timeoutMs: 15000 });
    if (res.exitCode !== 0) {
      return {
        items: [],
        unavailable: res.stderr.trim() || "Homebrew exited with an error.",
      };
    }
    const items: InstalledFormula[] = res.stdout
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, ...rest] = line.split(/\s+/);
        return { name, versions: rest.join(", ") || "installed" };
      });
    return { items };
  } catch (err) {
    return {
      items: [],
      unavailable: err instanceof Error ? err.message : "Homebrew CLI (brew) was not found.",
    };
  }
}

export default function InstalledHomebrew() {
  const { data, isLoading, revalidate } = usePromise(listInstalled, [], {
    failureToastOptions: false,
  });

  const items = data?.items ?? [];
  const unavailable = data?.unavailable;

  async function upgradeFormula(name: string) {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Upgrading ${name}...` });
    try {
      const res = await exec("brew", ["upgrade", name], { timeoutMs: 120000 });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || `brew upgrade exited with ${res.exitCode}`);
      }
      toast.style = Toast.Style.Success;
      toast.title = `Upgraded ${name}`;
      revalidate();
    } catch (err) {
      await showFailureToast(err, { title: `Failed to upgrade ${name}` });
    }
  }

  async function uninstallFormula(name: string) {
    const confirmed = await confirmAlert({
      title: `Uninstall "${name}"?`,
      message: "This will run `brew uninstall` for the selected formula.",
      primaryAction: { title: "Uninstall", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;

    const toast = await showToast({ style: Toast.Style.Animated, title: `Uninstalling ${name}...` });
    try {
      const res = await exec("brew", ["uninstall", name], { timeoutMs: 60000 });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || `brew uninstall exited with ${res.exitCode}`);
      }
      toast.style = Toast.Style.Success;
      toast.title = `Uninstalled ${name}`;
      revalidate();
    } catch (err) {
      await showFailureToast(err, { title: `Failed to uninstall ${name}` });
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filter installed Homebrew formulae..."
    >
      {items.length > 0 ? (
        <List.Section title="Installed Formulae" subtitle={`${items.length} packages`}>
          {items.map((pkg) => (
            <List.Item
              key={pkg.name}
              id={pkg.name}
              icon={{ source: Icon.CheckCircle, tintColor: Color.Green }}
              title={pkg.name}
              accessories={[{ tag: pkg.versions }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Upgrade Formula"
                    icon={Icon.ArrowUp}
                    onAction={() => upgradeFormula(pkg.name)}
                  />
                  <Action
                    title="Uninstall Formula"
                    icon={Icon.Trash}
                    style={Action.Style.Destructive}
                    shortcut={{ modifiers: ["ctrl"], key: "x" }}
                    onAction={() => uninstallFormula(pkg.name)}
                  />
                  <Action.CopyToClipboard
                    title="Copy Formula Name"
                    content={pkg.name}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.OpenInBrowser
                    title="Open on formulae.brew.sh"
                    url={`https://formulae.brew.sh/formula/${encodeURIComponent(pkg.name)}`}
                  />
                  <Action
                    title="Refresh List"
                    icon={Icon.ArrowClockwise}
                    shortcut={{ modifiers: ["cmd"], key: "r" }}
                    onAction={revalidate}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : (
        <List.EmptyView
          icon={unavailable ? Icon.ExclamationMark : Icon.Box}
          title={unavailable ? "Homebrew Not Available" : "No Installed Formulae"}
          description={
            unavailable || "No Homebrew formulae are currently installed on this machine."
          }
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
