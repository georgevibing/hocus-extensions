import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Clipboard,
  Color,
  Icon,
  List,
  Toast,
  exec,
  getPreferenceValues,
  open,
  openExtensionPreferences,
  showHUD,
  showToast,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  account?: string;
}

interface OpUrl {
  primary?: boolean;
  href?: string;
}

interface OpItem {
  id: string;
  title: string;
  category: string;
  vault?: {
    id: string;
    name: string;
  };
  additional_information?: string;
  urls?: OpUrl[];
  tags?: string[];
  favorite?: boolean;
}

interface OpLoadResult {
  state: "ok" | "missing_cli" | "unauthenticated" | "error";
  items: OpItem[];
  message?: string;
}

function categoryMeta(category: string): { label: string; icon: Icon; color: Color } {
  const upper = category.toUpperCase();
  switch (upper) {
    case "LOGIN":
      return { label: "Login", icon: Icon.Key, color: Color.Blue };
    case "PASSWORD":
      return { label: "Password", icon: Icon.Lock, color: Color.Purple };
    case "SECURE_NOTE":
      return { label: "Secure Note", icon: Icon.Document, color: Color.Yellow };
    case "CREDIT_CARD":
      return { label: "Card", icon: Icon.CreditCard, color: Color.Green };
    case "API_CREDENTIAL":
      return { label: "API Key", icon: Icon.Terminal, color: Color.Orange };
    case "SSH_KEY":
      return { label: "SSH Key", icon: Icon.Code, color: Color.Magenta };
    default:
      return { label: category.replace(/_/g, " "), icon: Icon.Shield, color: Color.SecondaryText };
  }
}

async function listOpItems(account: string): Promise<OpLoadResult> {
  const args = ["item", "list", "--format=json"];
  if (account) args.push("--account", account);

  try {
    const res = await exec("op", args, { timeoutMs: 15000 });
    if (res.exitCode !== 0) {
      const errText = (res.stderr || res.stdout || "").trim();
      const lower = errText.toLowerCase();
      if (
        lower.includes("sign in") ||
        lower.includes("not signed in") ||
        lower.includes("account") ||
        lower.includes("authorization")
      ) {
        return {
          state: "unauthenticated",
          items: [],
          message:
            errText ||
            "Enable 1Password desktop app CLI integration or run `op signin` in your terminal.",
        };
      }
      return {
        state: "error",
        items: [],
        message: errText || `op exited with code ${res.exitCode}`,
      };
    }

    const parsed = JSON.parse(res.stdout || "[]") as OpItem[];
    return {
      state: "ok",
      items: Array.isArray(parsed) ? parsed : [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("enoent") || msg.toLowerCase().includes("not found")) {
      return {
        state: "missing_cli",
        items: [],
        message: "1Password CLI (`op`) was not found on your PATH.",
      };
    }
    return { state: "error", items: [], message: msg };
  }
}

export default function OnePasswordItemsCommand() {
  const { account } = getPreferenceValues<Preferences>();
  const acct = account?.trim() ?? "";
  const [selectedVault, setSelectedVault] = useState("all");

  const { data, isLoading, revalidate } = usePromise(
    async (a: string) => listOpItems(a),
    [acct],
    { failureToastOptions: false },
  );

  const result: OpLoadResult = data ?? { state: "ok", items: [] };

  const vaultNames = useMemo(() => {
    const set = new Set<string>();
    for (const item of result.items) {
      if (item.vault?.name) set.add(item.vault.name);
    }
    return Array.from(set).sort();
  }, [result.items]);

  const items = useMemo(
    () =>
      selectedVault === "all"
        ? result.items
        : result.items.filter((i) => i.vault?.name === selectedVault),
    [result.items, selectedVault],
  );

  async function copyField(item: OpItem, field: "password" | "username") {
    const args = ["item", "get", item.id, "--fields", field, "--reveal"];
    if (acct) args.push("--account", acct);
    try {
      const res = await exec("op", args, { timeoutMs: 12000 });
      if (res.exitCode !== 0 || !res.stdout.trim()) {
        throw new Error(res.stderr.trim() || `No ${field} field found on "${item.title}"`);
      }
      const value = res.stdout.trim();
      await Clipboard.copy(value, { concealed: field === "password" });
      await showHUD(
        field === "password"
          ? `Copied password for ${item.title} (concealed)`
          : `Copied username for ${item.title}`,
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: `Could not copy ${field}`,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async function copyOtp(item: OpItem) {
    const args = ["item", "get", item.id, "--otp"];
    if (acct) args.push("--account", acct);
    try {
      const res = await exec("op", args, { timeoutMs: 12000 });
      if (res.exitCode !== 0 || !res.stdout.trim()) {
        throw new Error(res.stderr.trim() || "No one-time password configured");
      }
      await Clipboard.copy(res.stdout.trim(), { concealed: true });
      await showHUD(`Copied OTP for ${item.title}`);
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not copy OTP",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async function openInApp(item: OpItem) {
    const vaultParam = item.vault?.id ? `&v=${encodeURIComponent(item.vault.id)}` : "";
    const deepLink = `onepassword://view-item/?i=${encodeURIComponent(item.id)}${vaultParam}`;
    try {
      await open(deepLink);
    } catch {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not open 1Password app",
        message: "Make sure 1Password is installed on this machine.",
      });
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search 1Password items..."
      searchBarAccessory={
        vaultNames.length > 1 ? (
          <List.Dropdown tooltip="Filter by Vault" value={selectedVault} onChange={setSelectedVault}>
            <List.Dropdown.Item title="All Vaults" value="all" />
            {vaultNames.map((v) => (
              <List.Dropdown.Item key={v} title={v} value={v} />
            ))}
          </List.Dropdown>
        ) : undefined
      }
    >
      {result.state === "missing_cli" ? (
        <List.EmptyView
          icon={Icon.Terminal}
          title="1Password CLI (`op`) not installed"
          description="Install the official 1Password CLI (`brew install --cask 1password-cli`) and enable 1Password app integration in Settings → Developer."
          actions={
            <ActionPanel>
              <Action.CopyToClipboard
                title="Copy Homebrew Install Command"
                content="brew install --cask 1password-cli"
              />
              <Action.OpenInBrowser
                title="Open 1Password CLI Docs"
                url="https://developer.1password.com/docs/cli/get-started/"
              />
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : result.state === "unauthenticated" ? (
        <List.EmptyView
          icon={Icon.Lock}
          title="Sign in to 1Password CLI"
          description="Enable 'Integrate with 1Password CLI' in 1Password Settings → Developer, or run `op signin` in your terminal."
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy Sign-In Command" content="op signin" />
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : result.state === "error" ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Unable to list 1Password items"
          description={result.message || "Check your 1Password CLI session and try again."}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
            </ActionPanel>
          }
        />
      ) : items.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.Shield}
          title="No 1Password items found"
          description="No items matched the selected vault."
          actions={
            <ActionPanel>
              <Action title="Refresh Items" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="1Password Items" subtitle={`${items.length} items`}>
          {items.map((item) => {
            const meta = categoryMeta(item.category);
            const primaryUrl =
              item.urls?.find((u) => u.primary && u.href)?.href ??
              item.urls?.find((u) => Boolean(u.href))?.href ??
              "";
            const accessories: List.Item.Accessory[] = [];
            if (item.favorite) {
              accessories.push({ icon: { source: Icon.Star, tintColor: Color.Yellow } });
            }
            if (item.vault?.name) {
              accessories.push({ text: item.vault.name });
            }
            accessories.push({ tag: { value: meta.label, color: meta.color } });

            return (
              <List.Item
                key={item.id}
                id={item.id}
                icon={{ source: meta.icon, tintColor: meta.color }}
                title={item.title}
                subtitle={item.additional_information || primaryUrl || undefined}
                keywords={[
                  item.vault?.name ?? "",
                  item.category,
                  primaryUrl,
                  ...(item.tags ?? []),
                ].filter(Boolean)}
                accessories={accessories}
                actions={
                  <ActionPanel>
                    <Action
                      title="Copy Password"
                      icon={Icon.Key}
                      onAction={() => copyField(item, "password")}
                    />
                    <Action
                      title="Copy Username"
                      icon={Icon.Person}
                      shortcut={{ modifiers: ["cmd"], key: "u" }}
                      onAction={() => copyField(item, "username")}
                    />
                    <Action
                      title="Copy One-Time Password"
                      icon={Icon.Clock}
                      shortcut={{ modifiers: ["cmd"], key: "t" }}
                      onAction={() => copyOtp(item)}
                    />
                    <Action
                      title="Open in 1Password"
                      icon={Icon.AppWindow}
                      shortcut={{ modifiers: ["cmd"], key: "o" }}
                      onAction={() => openInApp(item)}
                    />
                    {primaryUrl && primaryUrl.startsWith("http") && (
                      <Action.OpenInBrowser title="Open Website" url={primaryUrl} />
                    )}
                    <Action.CopyToClipboard title="Copy Item ID" content={item.id} />
                    <Action
                      title="Refresh Items"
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
