import { useMemo, useState } from "react";
import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  getPreferenceValues,
  openExtensionPreferences,
} from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface Preferences {
  apiKey?: string;
}

interface StripeCustomer {
  id: string;
  name?: string | null;
  email?: string | null;
  description?: string | null;
  currency?: string | null;
  created: number;
  delinquent?: boolean;
}

interface DashboardPage {
  id: string;
  title: string;
  subtitle: string;
  path: string;
  icon: Icon;
  section: "Operations" | "Developers";
  keywords: string[];
}

const DASHBOARD_PAGES: DashboardPage[] = [
  { id: "home", title: "Dashboard Home", subtitle: "Overview, volume, and daily metrics", path: "dashboard", icon: Icon.House, section: "Operations", keywords: ["overview", "home", "metrics"] },
  { id: "payments", title: "Payments", subtitle: "Charges, payment intents, and refunds", path: "payments", icon: Icon.CreditCard, section: "Operations", keywords: ["charges", "intents", "refunds"] },
  { id: "customers", title: "Customers", subtitle: "Customer directory, payment methods, and history", path: "customers", icon: Icon.TwoPeople, section: "Operations", keywords: ["users", "accounts", "crm"] },
  { id: "subscriptions", title: "Subscriptions", subtitle: "Recurring billing plans and trials", path: "subscriptions", icon: Icon.Repeat, section: "Operations", keywords: ["mrr", "recurring", "billing", "plans"] },
  { id: "products", title: "Product Catalog", subtitle: "Products, prices, coupons, and tax rates", path: "products", icon: Icon.Box, section: "Operations", keywords: ["prices", "coupons", "catalog"] },
  { id: "invoices", title: "Invoices", subtitle: "Draft, open, paid, and past-due invoices", path: "invoices", icon: Icon.Receipt, section: "Operations", keywords: ["bills", "receipts"] },
  { id: "balances", title: "Balances & Payouts", subtitle: "Available funds, transfers, and bank payouts", path: "balance/overview", icon: Icon.BankNote, section: "Operations", keywords: ["payouts", "bank", "transfers"] },
  { id: "disputes", title: "Disputes & Chargebacks", subtitle: "Review and respond to disputed charges", path: "disputes", icon: Icon.Warning, section: "Operations", keywords: ["chargebacks", "fraud"] },
  { id: "payment-links", title: "Payment Links", subtitle: "No-code shareable checkout links", path: "payment-links", icon: Icon.Link, section: "Operations", keywords: ["checkout", "links"] },
  { id: "webhooks", title: "Webhooks", subtitle: "Configured endpoints and delivery retries", path: "webhooks", icon: Icon.Plug, section: "Developers", keywords: ["endpoints", "callbacks", "signing"] },
  { id: "apikeys", title: "API Keys", subtitle: "Publishable, secret, and restricted API keys", path: "apikeys", icon: Icon.Key, section: "Developers", keywords: ["secrets", "tokens", "publishable"] },
  { id: "logs", title: "API Request Logs", subtitle: "Inspect HTTP requests, responses, and errors", path: "logs", icon: Icon.Terminal, section: "Developers", keywords: ["requests", "errors", "debug"] },
  { id: "events", title: "Events", subtitle: "Real-time Stripe event stream", path: "events", icon: Icon.Bolt, section: "Developers", keywords: ["stream", "audit", "webhooks"] },
];

async function searchStripeCustomers(apiKey: string, query: string): Promise<StripeCustomer[]> {
  const q = query.trim();
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
  };

  if (q) {
    const escaped = q.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const searchExpr = `email~'${escaped}' OR name~'${escaped}'`;
    const url = `https://api.stripe.com/v1/customers/search?limit=15&query=${encodeURIComponent(searchExpr)}`;
    const res = await fetch(url, { headers });
    if (res.ok) {
      const json = (await res.json()) as { data?: StripeCustomer[] };
      return json.data ?? [];
    }
    // Fallback if search syntax fails or restricted key lacks search permission
    const fallbackUrl = `https://api.stripe.com/v1/customers?limit=20&email=${encodeURIComponent(q)}`;
    const fallbackRes = await fetch(fallbackUrl, { headers });
    if (!fallbackRes.ok) {
      throw new Error(`Stripe API returned HTTP ${fallbackRes.status}`);
    }
    const fallbackJson = (await fallbackRes.json()) as { data?: StripeCustomer[] };
    return fallbackJson.data ?? [];
  }

  const res = await fetch("https://api.stripe.com/v1/customers?limit=15", { headers });
  if (!res.ok) {
    throw new Error(`Stripe API returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: StripeCustomer[] };
  return json.data ?? [];
}

function formatDate(unixSec: number): string {
  try {
    return new Date(unixSec * 1000).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();
  const trimmedKey = (apiKey ?? "").trim();
  const inferredMode = trimmedKey.includes("_live_") ? "live" : "test";
  const [mode, setMode] = useState<"test" | "live">(inferredMode);
  const [searchText, setSearchText] = useState("");

  const { data: customers, isLoading, error, revalidate } = usePromise(
    async (key: string, q: string) => searchStripeCustomers(key, q),
    [trimmedKey, searchText],
    { execute: trimmedKey.length > 0, failureToastOptions: false },
  );

  const prefix = mode === "test" ? "https://dashboard.stripe.com/test" : "https://dashboard.stripe.com";

  const filteredPages = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return DASHBOARD_PAGES;
    return DASHBOARD_PAGES.filter((p) => {
      const hay = `${p.title} ${p.subtitle} ${p.keywords.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [searchText]);

  const opsPages = filteredPages.filter((p) => p.section === "Operations");
  const devPages = filteredPages.filter((p) => p.section === "Developers");
  const customerList = customers ?? [];

  return (
    <List
      isLoading={isLoading}
      filtering={false}
      throttle
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder={
        trimmedKey
          ? "Search Stripe customers (name/email) or dashboard pages..."
          : "Search Stripe Dashboard pages (Payments, Webhooks, Logs, API Keys)..."
      }
      searchBarAccessory={
        <List.Dropdown
          tooltip="Dashboard Mode"
          value={mode}
          onChange={(val) => setMode(val as "test" | "live")}
        >
          <List.Dropdown.Item title="Test Mode" value="test" />
          <List.Dropdown.Item title="Live Mode" value="live" />
        </List.Dropdown>
      }
    >
      {trimmedKey && error ? (
        <List.Section title="Customer Search Error">
          <List.Item
            id="stripe-err"
            icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
            title="Could Not Query Stripe Customers"
            subtitle={error.message}
            actions={
              <ActionPanel>
                <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      {trimmedKey && customerList.length > 0 ? (
        <List.Section title="Customers" subtitle={`${customerList.length}`}>
          {customerList.map((cust) => {
            const custUrl = `${prefix}/customers/${cust.id}`;
            return (
              <List.Item
                key={cust.id}
                id={cust.id}
                icon={{ source: Icon.PersonCircle, tintColor: Color.Purple }}
                title={cust.name || cust.email || cust.id}
                subtitle={cust.email && cust.name ? cust.email : cust.id}
                accessories={[
                  ...(cust.delinquent
                    ? [{ tag: { value: "Delinquent", color: Color.Red } }]
                    : []),
                  ...(cust.currency ? [{ tag: cust.currency.toUpperCase() }] : []),
                  { text: formatDate(cust.created) },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title="Open Customer in Stripe" url={custUrl} />
                    <Action.CopyToClipboard
                      title="Copy Customer ID"
                      content={cust.id}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    {cust.email ? (
                      <Action.CopyToClipboard title="Copy Email" content={cust.email} />
                    ) : null}
                    <Action.CopyToClipboard title="Copy Dashboard URL" content={custUrl} />
                    <Action
                      title="Refresh"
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
      ) : null}

      {opsPages.length > 0 ? (
        <List.Section
          title={`Stripe Dashboard (${mode === "test" ? "Test Mode" : "Live Mode"})`}
          subtitle={`${opsPages.length}`}
        >
          {opsPages.map((page) => {
            const url = `${prefix}/${page.path}`;
            return (
              <List.Item
                key={page.id}
                id={page.id}
                icon={{
                  source: page.icon,
                  tintColor: mode === "test" ? Color.Orange : Color.Purple,
                }}
                title={page.title}
                subtitle={page.subtitle}
                accessories={[
                  {
                    tag: {
                      value: mode === "test" ? "Test" : "Live",
                      color: mode === "test" ? Color.Orange : Color.Green,
                    },
                  },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title={`Open ${page.title}`} url={url} />
                    <Action.CopyToClipboard title="Copy URL" content={url} />
                    <Action
                      title="Open Extension Preferences"
                      icon={Icon.Gear}
                      onAction={openExtensionPreferences}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : null}

      {devPages.length > 0 ? (
        <List.Section title="Developers" subtitle={`${devPages.length}`}>
          {devPages.map((page) => {
            const url = `${prefix}/${page.path}`;
            return (
              <List.Item
                key={page.id}
                id={page.id}
                icon={{ source: page.icon, tintColor: Color.Blue }}
                title={page.title}
                subtitle={page.subtitle}
                accessories={[
                  {
                    tag: {
                      value: mode === "test" ? "Test" : "Live",
                      color: mode === "test" ? Color.Orange : Color.Green,
                    },
                  },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser title={`Open ${page.title}`} url={url} />
                    <Action.CopyToClipboard title="Copy URL" content={url} />
                    <Action
                      title="Open Extension Preferences"
                      icon={Icon.Gear}
                      onAction={openExtensionPreferences}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ) : null}

      {!trimmedKey ? (
        <List.Section title="Optional Live Customer Search">
          <List.Item
            id="configure-stripe"
            icon={{ source: Icon.Key, tintColor: Color.Purple }}
            title="Connect Stripe Restricted API Key"
            subtitle="Add an rk_test_ or rk_live_ key in preferences to search customers inline"
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                <Action.OpenInBrowser
                  title="Open Stripe API Keys"
                  url={`${prefix}/apikeys`}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}
    </List>
  );
}
