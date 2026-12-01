import { useState } from "react";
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
  openExtensionPreferences,
  showHUD,
  showToast,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  sessionKey?: string;
}

interface BitwardenUri {
  uri?: string | null;
}

interface BitwardenItem {
  id: string;
  type: number; // 1=Login, 2=SecureNote, 3=Card, 4=Identity
  name: string;
  notes?: string | null;
  favorite?: boolean;
  login?: {
    username?: string | null;
    password?: string | null;
    totp?: string | null;
    uris?: BitwardenUri[];
  };
}

interface VaultLoadResult {
  state: "ok" | "missing_cli" | "locked" | "error";
  items: BitwardenItem[];
  message?: string;
}

function itemTypeMeta(type: number): { label: string; icon: Icon; color: Color } {
  switch (type) {
    case 1:
      return { label: "Login", icon: Icon.Key, color: Color.Blue };
    case 2:
      return { label: "Note", icon: Icon.Document, color: Color.Yellow };
    case 3:
      return { label: "Card", icon: Icon.CreditCard, color: Color.Green };
    case 4:
      return { label: "Identity", icon: Icon.Person, color: Color.Purple };
    default:
      return { label: "Item", icon: Icon.Lock, color: Color.SecondaryText };
  }
}

async function loadVaultItems(sessionKey: string): Promise<VaultLoadResult> {
  const env = sessionKey ? { BW_SESSION: sessionKey } : undefined;
  try {
    const res = await exec("bw", ["list", "items"], { env, timeoutMs: 15000 });
    if (res.exitCode !== 0) {
      const errText = (res.stderr || res.stdout || "").trim();
      const lower = errText.toLowerCase();
      if (lower.includes("locked") || lower.includes("not logged in") || lower.includes("unauthenticated")) {
        return {
          state: "locked",
          items: [],
          message: errText || "Vault is locked. Run `bw unlock --raw` and save the session key in preferences.",
        };
      }
      return {
        state: "error",
        items: [],
        message: errText || `bw exited with code ${res.exitCode}`,
      };
    }

    const parsed = JSON.parse(res.stdout || "[]") as BitwardenItem[];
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
        message: "Bitwarden CLI (`bw`) was not found on your PATH.",
      };
    }
    return { state: "error", items: [], message: msg };
  }
}

export default function BitwardenVaultCommand() {
  const { sessionKey } = getPreferenceValues<Preferences>();
  const token = sessionKey?.trim() ?? "";
  const [filterType, setFilterType] = useState("all");

  const { data, isLoading, revalidate } = usePromise(
    async (key: string) => loadVaultItems(key),
    [token],
    { failureToastOptions: false },
  );

  const result: VaultLoadResult = data ?? { state: "ok", items: [] };
  const items = result.items.filter((item) => {
    if (filterType === "all") return true;
    if (filterType === "favorites") return Boolean(item.favorite);
    return String(item.type) === filterType;
  });

  async function copySecret(label: string, value: string) {
    await Clipboard.copy(value, { concealed: true });
    await showHUD(`Copied ${label} (concealed)`);
  }

  async function copyTotp(item: BitwardenItem) {
    const env = token ? { BW_SESSION: token } : undefined;
    try {
      const res = await exec("bw", ["get", "totp", item.id], { env, timeoutMs: 10000 });
      if (res.exitCode !== 0 || !res.stdout.trim()) {
        throw new Error(res.stderr.trim() || "No TOTP code available");
      }
      await Clipboard.copy(res.stdout.trim(), { concealed: true });
      await showHUD(`Copied TOTP for ${item.name}`);
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to get TOTP",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async function syncVault() {
    const env = token ? { BW_SESSION: token } : undefined;
    try {
      await showToast({ style: Toast.Style.Animated, title: "Syncing Bitwarden vault..." });
      const res = await exec("bw", ["sync"], { env, timeoutMs: 20000 });
      if (res.exitCode !== 0) {
        throw new Error(res.stderr.trim() || "Sync failed");
      }
      await showToast({ style: Toast.Style.Success, title: "Bitwarden vault synced" });
      revalidate();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Vault sync failed",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search Bitwarden vault entries..."
      searchBarAccessory={
        result.state === "ok" && result.items.length > 0 ? (
          <List.Dropdown tooltip="Filter Vault" value={filterType} onChange={setFilterType}>
            <List.Dropdown.Item title="All Items" value="all" />
            <List.Dropdown.Item title="Favorites" value="favorites" />
            <List.Dropdown.Item title="Logins" value="1" />
            <List.Dropdown.Item title="Secure Notes" value="2" />
            <List.Dropdown.Item title="Cards" value="3" />
          </List.Dropdown>
        ) : undefined
      }
    >
      {result.state === "missing_cli" ? (
        <List.EmptyView
          icon={Icon.Terminal}
          title="Bitwarden CLI (`bw`) not installed"
          description="Install the official Bitwarden CLI (`brew install bitwarden-cli`), run `bw login`, then unlock with `bw unlock --raw`."
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy Homebrew Install Command" content="brew install bitwarden-cli" />
              <Action.OpenInBrowser
                title="Open Bitwarden CLI Docs"
                url="https://bitwarden.com/help/cli/"
              />
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : result.state === "locked" ? (
        <List.EmptyView
          icon={Icon.Lock}
          title="Bitwarden Vault is Locked"
          description="Run `bw unlock --raw` in your terminal and paste the session key into Extension Preferences."
          actions={
            <ActionPanel>
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              <Action.CopyToClipboard title="Copy Unlock Command" content="bw unlock --raw" />
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : result.state === "error" ? (
        <List.EmptyView
          icon={Icon.Warning}
          title="Unable to read Bitwarden vault"
          description={result.message || "Verify that `bw` is logged in and unlocked."}
          actions={
            <ActionPanel>
              <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
              <Action.CopyToClipboard title="Copy Unlock Command" content="bw unlock --raw" />
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : items.length === 0 && !isLoading ? (
        <List.EmptyView
          icon={Icon.Shield}
          title="No vault items found"
          description="Sync your vault or adjust the filter dropdown."
          actions={
            <ActionPanel>
              <Action title="Sync Vault" icon={Icon.ArrowClockwise} onAction={syncVault} />
            </ActionPanel>
          }
        />
      ) : (
        <List.Section title="Vault Entries" subtitle={`${items.length} items`}>
          {items.map((item) => {
            const meta = itemTypeMeta(item.type);
            const username = item.login?.username ?? "";
            const password = item.login?.password ?? "";
            const hasTotp = Boolean(item.login?.totp);
            const primaryUri = item.login?.uris?.find((u) => Boolean(u.uri))?.uri ?? "";

            const accessories: List.Item.Accessory[] = [];
            if (hasTotp) {
              accessories.push({ tag: { value: "TOTP", color: Color.Green } });
            }
            if (item.favorite) {
              accessories.push({ icon: { source: Icon.Star, tintColor: Color.Yellow } });
            }
            accessories.push({ tag: { value: meta.label, color: meta.color } });

            return (
              <List.Item
                key={item.id}
                id={item.id}
                icon={{ source: meta.icon, tintColor: meta.color }}
                title={item.name}
                subtitle={username || primaryUri || undefined}
                keywords={[username, primaryUri].filter(Boolean)}
                accessories={accessories}
                actions={
                  <ActionPanel>
                    {password && (
                      <Action
                        title="Copy Password"
                        icon={Icon.Key}
                        onAction={() => copySecret("password", password)}
                      />
                    )}
                    {username && (
                      <Action.CopyToClipboard
                        title="Copy Username"
                        content={username}
                        shortcut={{ modifiers: ["cmd"], key: "u" }}
                      />
                    )}
                    {hasTotp && (
                      <Action
                        title="Copy TOTP Code"
                        icon={Icon.Clock}
                        shortcut={{ modifiers: ["cmd"], key: "t" }}
                        onAction={() => copyTotp(item)}
                      />
                    )}
                    {primaryUri && primaryUri.startsWith("http") && (
                      <Action.OpenInBrowser
                        title="Open Website"
                        url={primaryUri}
                        shortcut={{ modifiers: ["cmd"], key: "o" }}
                      />
                    )}
                    {item.notes && (
                      <Action
                        title="Copy Notes"
                        icon={Icon.Document}
                        onAction={() => copySecret("notes", item.notes ?? "")}
                      />
                    )}
                    <Action
                      title="Sync Vault"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={syncVault}
                    />
                    <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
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
