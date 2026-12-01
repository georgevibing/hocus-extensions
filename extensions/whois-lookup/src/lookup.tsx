import { useState } from "react";
import { Action, ActionPanel, Color, Detail, Icon, List } from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, Array<[string, Record<string, unknown>, string, unknown]>];
  entities?: RdapEntity[];
}

interface RdapResponse {
  ldhName?: string;
  handle?: string;
  status?: string[];
  events?: Array<{ eventAction?: string; eventDate?: string }>;
  nameservers?: Array<{ ldhName?: string }>;
  secureDNS?: { delegationSigned?: boolean };
  entities?: RdapEntity[];
  links?: Array<{ rel?: string; href?: string }>;
}

interface ParsedWhois {
  domain: string;
  handle: string;
  registrar: string;
  abuseEmail: string;
  created: string;
  updated: string;
  expires: string;
  statuses: string[];
  nameservers: string[];
  dnssecSigned: boolean;
  rdapUrl: string;
  rawJson: string;
}

const EXAMPLE_DOMAINS = [
  { domain: "github.com", desc: "GitHub, Inc. registration & nameservers" },
  { domain: "cloudflare.com", desc: "Cloudflare, Inc. RDAP record" },
  { domain: "iana.org", desc: "Internet Assigned Numbers Authority" },
  { domain: "wikipedia.org", desc: "Wikimedia Foundation domain record" },
];

function sanitizeDomain(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return "";
  const noProto = trimmed.replace(/^https?:\/\//, "");
  const host = noProto.split(/[/?#]/)[0].split(":")[0].replace(/\.$/, "");
  return /^[a-z0-9-]+\.[a-z0-9.-]{2,}$/i.test(host) ? host : "";
}

function readVcardField(entity: RdapEntity | undefined, field: string): string {
  const rows = entity?.vcardArray?.[1];
  if (!Array.isArray(rows)) return "";
  for (const row of rows) {
    if (Array.isArray(row) && row[0] === field && typeof row[3] === "string") {
      return row[3];
    }
  }
  return "";
}

function findEntityByRole(entities: RdapEntity[] | undefined, role: string): RdapEntity | undefined {
  if (!Array.isArray(entities)) return undefined;
  for (const ent of entities) {
    if (ent.roles?.includes(role)) return ent;
    const nested = findEntityByRole(ent.entities, role);
    if (nested) return nested;
  }
  return undefined;
}

function formatIsoDate(iso?: string): string {
  if (!iso) return "Unknown";
  return iso.slice(0, 10);
}

async function lookupWhois(domain: string): Promise<ParsedWhois> {
  const rdapUrl = `https://rdap.org/domain/${encodeURIComponent(domain)}`;
  const res = await fetch(rdapUrl, {
    headers: { Accept: "application/rdap+json, application/json" },
  });
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? `No RDAP record found for "${domain}" (or TLD has no public RDAP server).`
        : `RDAP server returned HTTP ${res.status}`,
    );
  }
  const json = (await res.json()) as RdapResponse;
  const events = json.events ?? [];
  const findEvent = (action: string) =>
    events.find((e) => e.eventAction?.toLowerCase() === action)?.eventDate;

  const registrarEntity = findEntityByRole(json.entities, "registrar");
  const abuseEntity = findEntityByRole(json.entities, "abuse");

  return {
    domain: (json.ldhName || domain).toLowerCase(),
    handle: json.handle || "N/A",
    registrar: readVcardField(registrarEntity, "fn") || "Unknown",
    abuseEmail: readVcardField(abuseEntity, "email") || "N/A",
    created: formatIsoDate(findEvent("registration")),
    updated: formatIsoDate(findEvent("last changed")),
    expires: formatIsoDate(findEvent("expiration")),
    statuses: json.status ?? [],
    nameservers: (json.nameservers ?? [])
      .map((ns) => (ns.ldhName || "").toLowerCase())
      .filter(Boolean),
    dnssecSigned: Boolean(json.secureDNS?.delegationSigned),
    rdapUrl,
    rawJson: JSON.stringify(json, null, 2),
  };
}

function buildWhoisMarkdown(info: ParsedWhois): string {
  const nsLines =
    info.nameservers.length > 0
      ? info.nameservers.map((ns) => `- \`${ns}\``).join("\n")
      : "- None listed";
  const statusLines =
    info.statuses.length > 0
      ? info.statuses.map((s) => `- \`${s}\``).join("\n")
      : "- None listed";

  return [
    `# ${info.domain}`,
    "",
    `**Registrar:** ${info.registrar}`,
    "",
    "## Registration Timeline",
    `- **Registered:** ${info.created}`,
    `- **Expires:** ${info.expires}`,
    `- **Last Updated:** ${info.updated}`,
    "",
    "## Nameservers",
    nsLines,
    "",
    "## EPP Status Codes",
    statusLines,
  ].join("\n");
}

function WhoisDetailView({ info }: { info: ParsedWhois }) {
  const markdown = `${buildWhoisMarkdown(info)}\n\n## Raw RDAP JSON\n\`\`\`json\n${info.rawJson.slice(0, 4000)}\n\`\`\``;
  return (
    <Detail
      navigationTitle={`WHOIS: ${info.domain}`}
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Domain" text={info.domain} />
          <Detail.Metadata.Label title="Registrar" text={info.registrar} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label title="Registered" text={info.created} />
          <Detail.Metadata.Label title="Expires" text={info.expires} />
          <Detail.Metadata.Label title="Updated" text={info.updated} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label
            title="DNSSEC"
            text={{
              value: info.dnssecSigned ? "Signed" : "Unsigned",
              color: info.dnssecSigned ? Color.Green : Color.SecondaryText,
            }}
          />
          <Detail.Metadata.Label title="Abuse Email" text={info.abuseEmail} />
          <Detail.Metadata.Link title="RDAP Endpoint" text="rdap.org" target={info.rdapUrl} />
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Raw RDAP JSON" content={info.rawJson} />
          <Action.CopyToClipboard
            title="Copy Nameservers"
            content={info.nameservers.join("\n")}
          />
          <Action.CopyToClipboard title="Copy Registrar" content={info.registrar} />
          <Action.CopyToClipboard
            title="Copy whois Command"
            content={`whois ${info.domain}`}
          />
          <Action.OpenInBrowser title="Open RDAP Endpoint" url={info.rdapUrl} />
        </ActionPanel>
      }
    />
  );
}

export default function Command() {
  const [searchText, setSearchText] = useState("");
  const domain = sanitizeDomain(searchText);

  const { data, isLoading, error, revalidate } = usePromise(
    async (host: string) => lookupWhois(host),
    [domain],
    { execute: domain.length > 0, failureToastOptions: false },
  );

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={Boolean(data)}
      filtering={false}
      throttle
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Enter a domain name for RDAP / WHOIS lookup (e.g. github.com)..."
    >
      {!domain ? (
        <List.Section title="Quick Examples" subtitle="Press Enter to lookup">
          {EXAMPLE_DOMAINS.map((ex) => (
            <List.Item
              key={ex.domain}
              id={ex.domain}
              icon={{ source: Icon.Globe, tintColor: Color.Blue }}
              title={ex.domain}
              subtitle={ex.desc}
              accessories={[{ tag: "RDAP" }]}
              actions={
                <ActionPanel>
                  <Action
                    title={`Lookup ${ex.domain}`}
                    icon={Icon.MagnifyingGlass}
                    onAction={() => setSearchText(ex.domain)}
                  />
                  <Action.CopyToClipboard
                    title="Copy whois Command"
                    content={`whois ${ex.domain}`}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : error ? (
        <List.EmptyView
          icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
          title={`RDAP Lookup Failed for ${domain}`}
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
              <Action.CopyToClipboard
                title="Copy whois CLI Command"
                content={`whois ${domain}`}
              />
            </ActionPanel>
          }
        />
      ) : data ? (
        <List.Section title="Domain Registration">
          <List.Item
            id={data.domain}
            icon={{ source: Icon.Globe, tintColor: Color.Blue }}
            title={data.domain}
            subtitle={data.registrar}
            accessories={[
              {
                tag: {
                  value: `Exp ${data.expires}`,
                  color: Color.Orange,
                },
              },
            ]}
            detail={
              <List.Item.Detail
                markdown={buildWhoisMarkdown(data)}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.Label title="Domain" text={data.domain} />
                    <List.Item.Detail.Metadata.Label title="Registrar" text={data.registrar} />
                    <List.Item.Detail.Metadata.Label title="Registered" text={data.created} />
                    <List.Item.Detail.Metadata.Label title="Expires" text={data.expires} />
                    <List.Item.Detail.Metadata.Label title="Updated" text={data.updated} />
                    <List.Item.Detail.Metadata.Label
                      title="DNSSEC"
                      text={data.dnssecSigned ? "Signed" : "Unsigned"}
                    />
                    <List.Item.Detail.Metadata.Label title="Abuse Contact" text={data.abuseEmail} />
                  </List.Item.Detail.Metadata>
                }
              />
            }
            actions={
              <ActionPanel>
                <Action.Push
                  title="Open Full Detail & Raw JSON"
                  icon={Icon.Document}
                  target={<WhoisDetailView info={data} />}
                />
                <Action.CopyToClipboard
                  title="Copy Raw RDAP JSON"
                  content={data.rawJson}
                  shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                />
                <Action.CopyToClipboard
                  title="Copy Nameservers"
                  content={data.nameservers.join("\n")}
                />
                <Action.CopyToClipboard title="Copy Registrar" content={data.registrar} />
                <Action.CopyToClipboard
                  title="Copy whois Command"
                  content={`whois ${data.domain}`}
                />
                <Action.OpenInBrowser title="Open RDAP JSON in Browser" url={data.rdapUrl} />
                <Action
                  title="Refresh"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={revalidate}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title={`Looking up ${domain}...`}
          description="Querying rdap.org for domain registration data."
        />
      )}
    </List>
  );
}
