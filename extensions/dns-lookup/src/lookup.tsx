import { useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";
import { usePromise } from "@hocus/utils";

interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface DohResponse {
  Status: number;
  AD?: boolean;
  Answer?: DohAnswer[];
}

interface DnsRecord {
  id: string;
  name: string;
  typeName: string;
  ttl: number;
  data: string;
  dnssec: boolean;
}

const TYPE_CODE_TO_NAME: Record<number, string> = {
  1: "A",
  2: "NS",
  5: "CNAME",
  6: "SOA",
  15: "MX",
  16: "TXT",
  28: "AAAA",
  33: "SRV",
  257: "CAA",
};

const TYPE_COLORS: Record<string, Color> = {
  A: Color.Green,
  AAAA: Color.Blue,
  CNAME: Color.Purple,
  MX: Color.Orange,
  TXT: Color.Yellow,
  NS: Color.Magenta,
  SOA: Color.SecondaryText,
  CAA: Color.Red,
  SRV: Color.Blue,
};

const ALL_TYPES = ["A", "AAAA", "CNAME", "MX", "TXT", "NS"];
const RECORD_TYPES = ["ALL", "A", "AAAA", "CNAME", "MX", "TXT", "NS", "SOA", "CAA", "SRV"];

const EXAMPLE_DOMAINS = [
  { domain: "cloudflare.com", note: "A, AAAA, MX, TXT, NS" },
  { domain: "github.com", note: "A, MX, SPF/TXT, NS" },
  { domain: "google.com", note: "A, AAAA, MX, TXT, NS" },
  { domain: "example.com", note: "IANA reference domain" },
];

function sanitizeDomain(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return "";
  const noProto = trimmed.replace(/^https?:\/\//, "");
  const host = noProto.split(/[/?#]/)[0].split(":")[0].replace(/\.$/, "");
  return /^[a-z0-9_.-]+\.[a-z]{2,}$/i.test(host) ? host : "";
}

async function queryType(domain: string, type: string): Promise<DnsRecord[]> {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/dns-json" },
  });
  if (!res.ok) {
    throw new Error(`Cloudflare DoH returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as DohResponse;
  const answers = json.Answer ?? [];
  return answers.map((ans, idx) => {
    const resolvedType = TYPE_CODE_TO_NAME[ans.type] ?? type;
    return {
      id: `${resolvedType}-${idx}-${ans.data}`,
      name: ans.name.replace(/\.$/, ""),
      typeName: resolvedType,
      ttl: ans.TTL,
      data: ans.data,
      dnssec: Boolean(json.AD),
    };
  });
}

async function lookupDns(domain: string, recordType: string): Promise<DnsRecord[]> {
  if (recordType === "ALL") {
    const groups = await Promise.all(
      ALL_TYPES.map((t) => queryType(domain, t).catch(() => [] as DnsRecord[])),
    );
    const seen = new Set<string>();
    const combined: DnsRecord[] = [];
    for (const group of groups) {
      for (const rec of group) {
        const key = `${rec.typeName}|${rec.name}|${rec.data}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push(rec);
        }
      }
    }
    return combined;
  }
  return queryType(domain, recordType);
}

export default function Command() {
  const [searchText, setSearchText] = useState("");
  const [recordType, setRecordType] = useState("ALL");
  const domain = sanitizeDomain(searchText);

  const { data, isLoading, error, revalidate } = usePromise(
    async (host: string, type: string) => lookupDns(host, type),
    [domain, recordType],
    { execute: domain.length > 0, failureToastOptions: false },
  );

  const records = data ?? [];

  return (
    <List
      isLoading={isLoading}
      filtering={false}
      throttle
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Enter a domain name (e.g. cloudflare.com, github.com)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Record Type" value={recordType} onChange={setRecordType}>
          {RECORD_TYPES.map((t) => (
            <List.Dropdown.Item
              key={t}
              title={t === "ALL" ? "All Common (A, AAAA, CNAME, MX, TXT, NS)" : `${t} Records`}
              value={t}
            />
          ))}
        </List.Dropdown>
      }
    >
      {!domain ? (
        <List.Section title="Quick Examples" subtitle="Select to query">
          {EXAMPLE_DOMAINS.map((ex) => (
            <List.Item
              key={ex.domain}
              id={ex.domain}
              icon={{ source: Icon.Globe, tintColor: Color.Blue }}
              title={ex.domain}
              subtitle={ex.note}
              accessories={[{ tag: "DoH" }]}
              actions={
                <ActionPanel>
                  <Action
                    title={`Lookup ${ex.domain}`}
                    icon={Icon.MagnifyingGlass}
                    onAction={() => setSearchText(ex.domain)}
                  />
                  <Action.CopyToClipboard
                    title="Copy dig Command"
                    content={`dig ${ex.domain} ANY`}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ) : error ? (
        <List.EmptyView
          icon={{ source: Icon.ExclamationMark, tintColor: Color.Red }}
          title={`DNS Query Failed for ${domain}`}
          description={error.message}
          actions={
            <ActionPanel>
              <Action title="Retry" icon={Icon.ArrowClockwise} onAction={revalidate} />
            </ActionPanel>
          }
        />
      ) : records.length > 0 ? (
        <List.Section
          title={`DNS Records for ${domain}`}
          subtitle={`${records.length} ${records.length === 1 ? "record" : "records"}`}
        >
          {records.map((rec) => {
            const digCmd = `dig +short ${domain} ${rec.typeName}`;
            const fullLine = `${rec.name} ${rec.ttl} IN ${rec.typeName} ${rec.data}`;
            const color = TYPE_COLORS[rec.typeName] ?? Color.Blue;

            return (
              <List.Item
                key={rec.id}
                id={rec.id}
                icon={{ source: Icon.Globe, tintColor: color }}
                title={rec.data}
                subtitle={rec.name}
                accessories={[
                  ...(rec.dnssec
                    ? [{ icon: { source: Icon.Shield, tintColor: Color.Green }, tooltip: "DNSSEC Authenticated" }]
                    : []),
                  { tag: { value: rec.typeName, color } },
                  { text: `TTL ${rec.ttl}s` },
                ]}
                actions={
                  <ActionPanel>
                    <Action.CopyToClipboard title="Copy Record Value" content={rec.data} />
                    <Action.CopyToClipboard
                      title="Copy dig Command"
                      icon={Icon.Terminal}
                      content={digCmd}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "d" }}
                    />
                    <Action.CopyToClipboard title="Copy Full Zone Line" content={fullLine} />
                    <Action.CopyToClipboard
                      title="Copy All Records as JSON"
                      content={JSON.stringify(records, null, 2)}
                    />
                    <Action
                      title="Refresh Lookup"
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
      ) : (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title={isLoading ? `Querying ${domain}...` : `No ${recordType} Records Found`}
          description={
            isLoading
              ? "Resolving via Cloudflare DNS-over-HTTPS"
              : `No ${recordType} answers returned for ${domain}. Try switching record type to ALL.`
          }
        />
      )}
    </List>
  );
}
