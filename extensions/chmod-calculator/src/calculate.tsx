import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";

interface PermTriple {
  read: boolean;
  write: boolean;
  execute: boolean;
  octal: number;
  symbolic: string;
}

interface ParsedChmod {
  octal3: string;
  octal4: string;
  displayOctal: string;
  symbolic: string;
  binary: string;
  special: {
    setuid: boolean;
    setgid: boolean;
    sticky: boolean;
    octal: number;
  };
  owner: PermTriple;
  group: PermTriple;
  other: PermTriple;
  securityNote: { label: string; color: Color };
}

interface ChmodPreset {
  octal: string;
  title: string;
  useCase: string;
  keywords: string[];
}

const PRESETS: ChmodPreset[] = [
  { octal: "600", title: "Private File (Owner RW)", useCase: "SSH private keys (~/.ssh/id_ed25519), .env secrets, credentials", keywords: ["ssh", "key", "private", "secret", "env"] },
  { octal: "400", title: "Owner Read-Only Secret", useCase: "AWS .pem keys, immutable certificates, read-only private keys", keywords: ["pem", "aws", "readonly", "key"] },
  { octal: "644", title: "Standard File (Owner RW, Public R)", useCase: "Source files, config files, web assets, READMEs", keywords: ["default", "standard", "file", "web", "html"] },
  { octal: "664", title: "Shared Group File (Owner/Group RW)", useCase: "Collaborative team project files", keywords: ["group", "shared", "team"] },
  { octal: "660", title: "Private Group File (No Public Access)", useCase: "Shared service configs, internal sockets", keywords: ["group", "private", "socket"] },
  { octal: "700", title: "Private Directory / Script", useCase: "~/.ssh directory, private user scripts, personal folders", keywords: ["ssh", "dir", "private", "script"] },
  { octal: "750", title: "Group-Accessible Directory / App", useCase: "Service directories readable by app group only", keywords: ["service", "group", "dir"] },
  { octal: "755", title: "Standard Executable / Directory", useCase: "CLI scripts, binaries, web root directories, public folders", keywords: ["executable", "script", "dir", "bin", "default"] },
  { octal: "775", title: "Shared Group Directory", useCase: "Shared deployment directories and collaborative folders", keywords: ["shared", "deploy", "group"] },
  { octal: "770", title: "Private Group Directory", useCase: "Restricted team workspaces with full group access", keywords: ["group", "private", "workspace"] },
  { octal: "444", title: "Read-Only for Everyone", useCase: "Frozen archival documents and read-only fixtures", keywords: ["readonly", "archive", "immutable"] },
  { octal: "555", title: "Read & Execute Only for Everyone", useCase: "Read-only system binaries and scripts", keywords: ["readonly", "exec", "bin"] },
  { octal: "777", title: "Full Access for Everyone (Unsafe)", useCase: "World-writable: avoid in production; temporary debugging only", keywords: ["unsafe", "all", "world", "everyone"] },
  { octal: "666", title: "Read/Write for Everyone (Unsafe)", useCase: "World-writable non-executable file: avoid in production", keywords: ["unsafe", "world"] },
  { octal: "1777", title: "Sticky World-Writable Directory", useCase: "/tmp: anyone can write, only file owner can delete", keywords: ["tmp", "sticky", "special"] },
  { octal: "2755", title: "SetGID Directory / Binary", useCase: "New files inside inherit the directory's group", keywords: ["setgid", "sgid", "inherit", "special"] },
  { octal: "2775", title: "SetGID Collaborative Directory", useCase: "Shared team folder preserving group ownership", keywords: ["setgid", "team", "shared"] },
  { octal: "4755", title: "SetUID Executable", useCase: "Executes with file owner privileges (e.g. sudo/passwd)", keywords: ["setuid", "suid", "root", "special"] },
];

function digitToTriple(d: number): PermTriple {
  const read = Boolean(d & 4);
  const write = Boolean(d & 2);
  const execute = Boolean(d & 1);
  return {
    read,
    write,
    execute,
    octal: d,
    symbolic: `${read ? "r" : "-"}${write ? "w" : "-"}${execute ? "x" : "-"}`,
  };
}

function buildParsed(specialOct: number, ownerOct: number, groupOct: number, otherOct: number): ParsedChmod {
  const setuid = Boolean(specialOct & 4);
  const setgid = Boolean(specialOct & 2);
  const sticky = Boolean(specialOct & 1);

  const owner = digitToTriple(ownerOct);
  const group = digitToTriple(groupOct);
  const other = digitToTriple(otherOct);

  const ownerExecChar = setuid ? (owner.execute ? "s" : "S") : owner.execute ? "x" : "-";
  const groupExecChar = setgid ? (group.execute ? "s" : "S") : group.execute ? "x" : "-";
  const otherExecChar = sticky ? (other.execute ? "t" : "T") : other.execute ? "x" : "-";

  const symbolic =
    `${owner.read ? "r" : "-"}${owner.write ? "w" : "-"}${ownerExecChar}` +
    `${group.read ? "r" : "-"}${group.write ? "w" : "-"}${groupExecChar}` +
    `${other.read ? "r" : "-"}${other.write ? "w" : "-"}${otherExecChar}`;

  const octal3 = `${ownerOct}${groupOct}${otherOct}`;
  const octal4 = `${specialOct}${octal3}`;
  const displayOctal = specialOct > 0 ? octal4 : octal3;

  const toBin = (n: number) => n.toString(2).padStart(3, "0");
  const binary =
    specialOct > 0
      ? `${toBin(specialOct)} ${toBin(ownerOct)} ${toBin(groupOct)} ${toBin(otherOct)}`
      : `${toBin(ownerOct)} ${toBin(groupOct)} ${toBin(otherOct)}`;

  let securityNote: { label: string; color: Color };
  if (other.write && !sticky) {
    securityNote = { label: "World-Writable (Caution)", color: Color.Red };
  } else if (setuid) {
    securityNote = { label: "SetUID Elevated", color: Color.Orange };
  } else if (groupOct === 0 && otherOct === 0) {
    securityNote = { label: "Owner Only (Strict)", color: Color.Green };
  } else {
    securityNote = { label: "Standard", color: Color.Blue };
  }

  return {
    octal3,
    octal4,
    displayOctal,
    symbolic,
    binary,
    special: { setuid, setgid, sticky, octal: specialOct },
    owner,
    group,
    other,
    securityNote,
  };
}

function parseChmodInput(raw: string): ParsedChmod | null {
  const t = raw.trim().replace(/^chmod\s+(-R\s+)?/i, "");
  if (!t) return null;

  // Octal: 3 or 4 digits (0-7)
  if (/^[0-7]{3,4}$/.test(t)) {
    const padded = t.length === 3 ? `0${t}` : t;
    return buildParsed(
      Number(padded[0]),
      Number(padded[1]),
      Number(padded[2]),
      Number(padded[3]),
    );
  }

  // Symbolic: optional leading file-type char (-, d, l, c, b, s, p) + 9 chars
  const sym = t.length === 10 && /^[-dlcbsp]/i.test(t) ? t.slice(1) : t;
  if (/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(sym)) {
    let special = 0;
    const parseTriad = (sub: string, specialBit: number, lowChar: string, highChar: string) => {
      let val = 0;
      if (sub[0] === "r") val += 4;
      if (sub[1] === "w") val += 2;
      if (sub[2] === "x") val += 1;
      else if (sub[2] === lowChar) {
        val += 1;
        special += specialBit;
      } else if (sub[2] === highChar) {
        special += specialBit;
      }
      return val;
    };
    const ownerOct = parseTriad(sym.slice(0, 3), 4, "s", "S");
    const groupOct = parseTriad(sym.slice(3, 6), 2, "s", "S");
    const otherOct = parseTriad(sym.slice(6, 9), 1, "t", "T");
    return buildParsed(special, ownerOct, groupOct, otherOct);
  }

  return null;
}

function buildDetailMarkdown(parsed: ParsedChmod, title?: string, useCase?: string): string {
  const yn = (v: boolean) => (v ? "Yes" : ", ");
  const specialFlags: string[] = [];
  if (parsed.special.setuid) specialFlags.push("SetUID (`4`)");
  if (parsed.special.setgid) specialFlags.push("SetGID (`2`)");
  if (parsed.special.sticky) specialFlags.push("Sticky Bit (`1`)");

  return [
    `# \`chmod ${parsed.displayOctal}\`  (\`${parsed.symbolic}\`)`,
    ...(title ? ["", `**${title}**${useCase ? `: ${useCase}` : ""}`] : []),
    "",
    "| Scope | Read (4) | Write (2) | Execute (1) | Octal | Symbolic |",
    "| --- | :---: | :---: | :---: | :---: | :---: |",
    `| **Owner (u)** | ${yn(parsed.owner.read)} | ${yn(parsed.owner.write)} | ${yn(parsed.owner.execute)} | \`${parsed.owner.octal}\` | \`${parsed.owner.symbolic}\` |`,
    `| **Group (g)** | ${yn(parsed.group.read)} | ${yn(parsed.group.write)} | ${yn(parsed.group.execute)} | \`${parsed.group.octal}\` | \`${parsed.group.symbolic}\` |`,
    `| **Other (o)** | ${yn(parsed.other.read)} | ${yn(parsed.other.write)} | ${yn(parsed.other.execute)} | \`${parsed.other.octal}\` | \`${parsed.other.symbolic}\` |`,
    "",
    ...(specialFlags.length > 0 ? [`**Special Bits:** ${specialFlags.join(", ")}`, ""] : []),
    "## Commands",
    "```bash",
    `chmod ${parsed.displayOctal} <file>`,
    `chmod -R ${parsed.displayOctal} <directory>`,
    "```",
  ].join("\n");
}

export default function Command() {
  const [searchText, setSearchText] = useState("");
  const trimmed = searchText.trim();

  const customParsed = useMemo(() => parseChmodInput(trimmed), [trimmed]);

  const filteredPresets = useMemo(() => {
    if (!trimmed) return PRESETS;
    const q = trimmed.toLowerCase();
    return PRESETS.filter((p) => {
      const parsed = parseChmodInput(p.octal);
      const hay = `${p.octal} ${parsed?.symbolic ?? ""} ${p.title} ${p.useCase} ${p.keywords.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [trimmed]);

  return (
    <List
      isShowingDetail
      filtering={false}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Type octal (755, 0644), symbolic (rwxr-xr-x), or search presets..."
    >
      {customParsed ? (
        <List.Section title="Calculated Permission">
          <List.Item
            id={`custom-${customParsed.octal4}`}
            icon={{ source: Icon.Lock, tintColor: customParsed.securityNote.color }}
            title={`chmod ${customParsed.displayOctal}`}
            subtitle={customParsed.symbolic}
            detail={
              <List.Item.Detail
                markdown={buildDetailMarkdown(customParsed)}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.Label title="Octal" text={customParsed.displayOctal} />
                    <List.Item.Detail.Metadata.Label title="Symbolic" text={customParsed.symbolic} />
                    <List.Item.Detail.Metadata.Label title="Binary" text={customParsed.binary} />
                    <List.Item.Detail.Metadata.TagList title="Assessment">
                      <List.Item.Detail.Metadata.TagList.Item
                        text={customParsed.securityNote.label}
                        color={customParsed.securityNote.color}
                      />
                    </List.Item.Detail.Metadata.TagList>
                  </List.Item.Detail.Metadata>
                }
              />
            }
            actions={
              <ActionPanel>
                <Action.CopyToClipboard
                  title="Copy chmod Command"
                  content={`chmod ${customParsed.displayOctal} `}
                />
                <Action.CopyToClipboard
                  title="Copy Octal Value"
                  content={customParsed.displayOctal}
                  shortcut={{ modifiers: ["cmd", "shift"], key: "o" }}
                />
                <Action.CopyToClipboard
                  title="Copy Symbolic Notation"
                  content={customParsed.symbolic}
                  shortcut={{ modifiers: ["cmd", "shift"], key: "s" }}
                />
                <Action.CopyToClipboard
                  title="Copy Recursive chmod -R Command"
                  content={`chmod -R ${customParsed.displayOctal} `}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : null}

      <List.Section title="Common Unix Permission Presets" subtitle={`${filteredPresets.length}`}>
        {filteredPresets.map((preset) => {
          const parsed = parseChmodInput(preset.octal)!;
          return (
            <List.Item
              key={preset.octal}
              id={preset.octal}
              icon={{ source: Icon.Lock, tintColor: parsed.securityNote.color }}
              title={`${preset.octal} :  ${preset.title}`}
              subtitle={parsed.symbolic}
              detail={
                <List.Item.Detail
                  markdown={buildDetailMarkdown(parsed, preset.title, preset.useCase)}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="Octal" text={parsed.displayOctal} />
                      <List.Item.Detail.Metadata.Label title="Symbolic" text={parsed.symbolic} />
                      <List.Item.Detail.Metadata.Label title="Binary" text={parsed.binary} />
                      <List.Item.Detail.Metadata.TagList title="Assessment">
                        <List.Item.Detail.Metadata.TagList.Item
                          text={parsed.securityNote.label}
                          color={parsed.securityNote.color}
                        />
                      </List.Item.Detail.Metadata.TagList>
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <Action.CopyToClipboard
                    title="Copy chmod Command"
                    content={`chmod ${parsed.displayOctal} `}
                  />
                  <Action.CopyToClipboard
                    title="Copy Octal Value"
                    content={parsed.displayOctal}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "o" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Symbolic Notation"
                    content={parsed.symbolic}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "s" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Recursive chmod -R Command"
                    content={`chmod -R ${parsed.displayOctal} `}
                  />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}
