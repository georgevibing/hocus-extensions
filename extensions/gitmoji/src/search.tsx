import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List } from "@hocus/api";

interface GitmojiItem {
  emoji: string;
  code: string;
  description: string;
  name: string;
  semver: "major" | "minor" | "patch" | null;
  category:
    | "Features"
    | "Fixes"
    | "Refactor & Style"
    | "Docs & Config"
    | "CI & Deploy"
    | "Security & Perf"
    | "Dependencies";
}

const GITMOJIS: GitmojiItem[] = [
  { emoji: "🎨", code: ":art:", name: "art", description: "Improve structure / format of the code", semver: null, category: "Refactor & Style" },
  { emoji: "⚡️", code: ":zap:", name: "zap", description: "Improve performance", semver: "patch", category: "Security & Perf" },
  { emoji: "🔥", code: ":fire:", name: "fire", description: "Remove code or files", semver: null, category: "Refactor & Style" },
  { emoji: "🐛", code: ":bug:", name: "bug", description: "Fix a bug", semver: "patch", category: "Fixes" },
  { emoji: "🚑️", code: ":ambulance:", name: "ambulance", description: "Critical hotfix", semver: "patch", category: "Fixes" },
  { emoji: "✨", code: ":sparkles:", name: "sparkles", description: "Introduce new features", semver: "minor", category: "Features" },
  { emoji: "📝", code: ":memo:", name: "memo", description: "Add or update documentation", semver: null, category: "Docs & Config" },
  { emoji: "🚀", code: ":rocket:", name: "rocket", description: "Deploy stuff", semver: null, category: "CI & Deploy" },
  { emoji: "💄", code: ":lipstick:", name: "lipstick", description: "Add or update the UI and style files", semver: "patch", category: "Refactor & Style" },
  { emoji: "🎉", code: ":tada:", name: "tada", description: "Begin a project", semver: null, category: "Features" },
  { emoji: "✅", code: ":white_check_mark:", name: "white-check-mark", description: "Add, update, or pass tests", semver: null, category: "CI & Deploy" },
  { emoji: "🔒️", code: ":lock:", name: "lock", description: "Fix security or privacy issues", semver: "patch", category: "Security & Perf" },
  { emoji: "🔐", code: ":closed_lock_with_key:", name: "closed-lock-with-key", description: "Add or update secrets", semver: null, category: "Security & Perf" },
  { emoji: "🔖", code: ":bookmark:", name: "bookmark", description: "Release / Version tags", semver: null, category: "CI & Deploy" },
  { emoji: "🚨", code: ":rotating_light:", name: "rotating-light", description: "Fix compiler / linter warnings", semver: null, category: "Fixes" },
  { emoji: "🚧", code: ":construction:", name: "construction", description: "Work in progress", semver: null, category: "Features" },
  { emoji: "💚", code: ":green_heart:", name: "green-heart", description: "Fix CI Build", semver: null, category: "CI & Deploy" },
  { emoji: "⬇️", code: ":arrow_down:", name: "arrow-down", description: "Downgrade dependencies", semver: "patch", category: "Dependencies" },
  { emoji: "⬆️", code: ":arrow_up:", name: "arrow-up", description: "Upgrade dependencies", semver: "patch", category: "Dependencies" },
  { emoji: "📌", code: ":pushpin:", name: "pushpin", description: "Pin dependencies to specific versions", semver: "patch", category: "Dependencies" },
  { emoji: "👷", code: ":construction_worker:", name: "construction-worker", description: "Add or update CI build system", semver: null, category: "CI & Deploy" },
  { emoji: "📈", code: ":chart_with_upwards_trend:", name: "chart-with-upwards-trend", description: "Add or update analytics or track code", semver: "patch", category: "Features" },
  { emoji: "♻️", code: ":recycle:", name: "recycle", description: "Refactor code", semver: null, category: "Refactor & Style" },
  { emoji: "➕", code: ":heavy_plus_sign:", name: "heavy-plus-sign", description: "Add a dependency", semver: "patch", category: "Dependencies" },
  { emoji: "➖", code: ":heavy_minus_sign:", name: "heavy-minus-sign", description: "Remove a dependency", semver: "patch", category: "Dependencies" },
  { emoji: "🔧", code: ":wrench:", name: "wrench", description: "Add or update configuration files", semver: "patch", category: "Docs & Config" },
  { emoji: "🔨", code: ":hammer:", name: "hammer", description: "Add or update development scripts", semver: null, category: "Docs & Config" },
  { emoji: "🌐", code: ":globe_with_meridians:", name: "globe-with-meridians", description: "Internationalization and localization", semver: "patch", category: "Features" },
  { emoji: "✏️", code: ":pencil2:", name: "pencil2", description: "Fix typos", semver: "patch", category: "Fixes" },
  { emoji: "💩", code: ":poop:", name: "poop", description: "Write bad code that needs to be improved", semver: null, category: "Refactor & Style" },
  { emoji: "⏪️", code: ":rewind:", name: "rewind", description: "Revert changes", semver: "patch", category: "Fixes" },
  { emoji: "🔀", code: ":twisted_rightwards_arrows:", name: "twisted-rightwards-arrows", description: "Merge branches", semver: null, category: "CI & Deploy" },
  { emoji: "📦️", code: ":package:", name: "package", description: "Add or update compiled files or packages", semver: "patch", category: "Dependencies" },
  { emoji: "👽️", code: ":alien:", name: "alien", description: "Update code due to external API changes", semver: "patch", category: "Fixes" },
  { emoji: "🚚", code: ":truck:", name: "truck", description: "Move or rename resources (files, paths, routes)", semver: null, category: "Refactor & Style" },
  { emoji: "📄", code: ":page_facing_up:", name: "page-facing-up", description: "Add or update license", semver: null, category: "Docs & Config" },
  { emoji: "💥", code: ":boom:", name: "boom", description: "Introduce breaking changes", semver: "major", category: "Features" },
  { emoji: "🍱", code: ":bento:", name: "bento", description: "Add or update assets", semver: "patch", category: "Docs & Config" },
  { emoji: "♿️", code: ":wheelchair:", name: "wheelchair", description: "Improve accessibility", semver: "patch", category: "Features" },
  { emoji: "💡", code: ":bulb:", name: "bulb", description: "Add or update comments in source code", semver: null, category: "Docs & Config" },
  { emoji: "🍻", code: ":beers:", name: "beers", description: "Write code drunkenly", semver: null, category: "Refactor & Style" },
  { emoji: "💬", code: ":speech_balloon:", name: "speech-balloon", description: "Add or update text and literals", semver: "patch", category: "Docs & Config" },
  { emoji: "🗃️", code: ":card_file_box:", name: "card-file-box", description: "Perform database related changes", semver: "patch", category: "Features" },
  { emoji: "🔊", code: ":loud_sound:", name: "loud-sound", description: "Add or update logs", semver: null, category: "Docs & Config" },
  { emoji: "🔇", code: ":mute:", name: "mute", description: "Remove logs", semver: null, category: "Refactor & Style" },
  { emoji: "👥", code: ":busts_in_silhouette:", name: "busts-in-silhouette", description: "Add or update contributor(s)", semver: null, category: "Docs & Config" },
  { emoji: "🚸", code: ":children_crossing:", name: "children-crossing", description: "Improve user experience / usability", semver: "patch", category: "Features" },
  { emoji: "🏗️", code: ":building_construction:", name: "building-construction", description: "Make architectural changes", semver: null, category: "Refactor & Style" },
  { emoji: "📱", code: ":iphone:", name: "iphone", description: "Work on responsive design", semver: "patch", category: "Features" },
  { emoji: "🤡", code: ":clown_face:", name: "clown-face", description: "Mock things", semver: null, category: "CI & Deploy" },
  { emoji: "🥚", code: ":egg:", name: "egg", description: "Add or update an easter egg", semver: "patch", category: "Features" },
  { emoji: "🙈", code: ":see_no_evil:", name: "see-no-evil", description: "Add or update a .gitignore file", semver: null, category: "Docs & Config" },
  { emoji: "📸", code: ":camera_flash:", name: "camera-flash", description: "Add or update snapshots", semver: null, category: "CI & Deploy" },
  { emoji: "⚗️", code: ":alembic:", name: "alembic", description: "Perform experiments", semver: "patch", category: "Features" },
  { emoji: "🔍️", code: ":mag:", name: "mag", description: "Improve SEO", semver: "patch", category: "Features" },
  { emoji: "🏷️", code: ":label:", name: "label", description: "Add or update types", semver: "patch", category: "Refactor & Style" },
  { emoji: "🌱", code: ":seedling:", name: "seedling", description: "Add or update seed files", semver: null, category: "Docs & Config" },
  { emoji: "🚩", code: ":triangular_flag_on_post:", name: "triangular-flag-on-post", description: "Add, update, or remove feature flags", semver: "patch", category: "Features" },
  { emoji: "🥅", code: ":goal_net:", name: "goal-net", description: "Catch errors", semver: "patch", category: "Fixes" },
  { emoji: "💫", code: ":dizzy:", name: "dizzy", description: "Add or update animations and transitions", semver: "patch", category: "Features" },
  { emoji: "🗑️", code: ":wastebasket:", name: "wastebasket", description: "Deprecate code that needs to be cleaned up", semver: "patch", category: "Refactor & Style" },
  { emoji: "🛂", code: ":passport_control:", name: "passport-control", description: "Work on code related to authorization, roles and permissions", semver: "patch", category: "Security & Perf" },
  { emoji: "🩹", code: ":adhesive_bandage:", name: "adhesive-bandage", description: "Simple fix for a non-critical issue", semver: "patch", category: "Fixes" },
  { emoji: "🧐", code: ":monocle_face:", name: "monocle-face", description: "Data exploration / inspection", semver: null, category: "Features" },
  { emoji: "⚰️", code: ":coffin:", name: "coffin", description: "Remove dead code", semver: null, category: "Refactor & Style" },
  { emoji: "🧪", code: ":test_tube:", name: "test-tube", description: "Add a failing test", semver: null, category: "CI & Deploy" },
  { emoji: "👔", code: ":necktie:", name: "necktie", description: "Add or update business logic", semver: "patch", category: "Features" },
  { emoji: "🩺", code: ":stethoscope:", name: "stethoscope", description: "Add or update healthcheck", semver: null, category: "CI & Deploy" },
  { emoji: "🧱", code: ":bricks:", name: "bricks", description: "Infrastructure related changes", semver: null, category: "CI & Deploy" },
  { emoji: "🧑‍💻", code: ":technologist:", name: "technologist", description: "Improve developer experience", semver: null, category: "Docs & Config" },
  { emoji: "💸", code: ":money_with_wings:", name: "money-with-wings", description: "Add sponsorships or money related infrastructure", semver: null, category: "Docs & Config" },
  { emoji: "🧵", code: ":thread:", name: "thread", description: "Add or update code related to multithreading or concurrency", semver: null, category: "Security & Perf" },
  { emoji: "🦺", code: ":safety_vest:", name: "safety-vest", description: "Add or update code related to validation", semver: null, category: "Security & Perf" },
  { emoji: "✈️", code: ":airplane:", name: "airplane", description: "Improve offline support", semver: null, category: "Features" },
];

const CATEGORIES = [
  "All",
  "Features",
  "Fixes",
  "Refactor & Style",
  "Docs & Config",
  "CI & Deploy",
  "Security & Perf",
  "Dependencies",
];

function semverColor(semver: GitmojiItem["semver"]): Color {
  switch (semver) {
    case "major":
      return Color.Red;
    case "minor":
      return Color.Green;
    case "patch":
      return Color.Blue;
    default:
      return Color.SecondaryText;
  }
}

export default function Command() {
  const [category, setCategory] = useState("All");

  const items = useMemo(() => {
    if (category === "All") return GITMOJIS;
    return GITMOJIS.filter((g) => g.category === category);
  }, [category]);

  return (
    <List
      searchBarPlaceholder={`Search ${GITMOJIS.length} official Gitmoji commit prefixes...`}
      searchBarAccessory={
        <List.Dropdown tooltip="Filter Category" value={category} onChange={setCategory}>
          {CATEGORIES.map((cat) => (
            <List.Dropdown.Item key={cat} title={cat} value={cat} />
          ))}
        </List.Dropdown>
      }
    >
      <List.Section title="Gitmoji" subtitle={`${items.length}`}>
        {items.map((item) => {
          const prefix = `${item.emoji} `;
          const commitTemplate = `git commit -m "${item.emoji} ${item.description}"`;
          return (
            <List.Item
              key={item.name}
              id={item.name}
              title={`${item.emoji}  ${item.description}`}
              subtitle={item.code}
              keywords={[item.code, item.name, item.emoji, item.category, item.semver ?? ""]}
              accessories={[
                ...(item.semver
                  ? [{ tag: { value: item.semver, color: semverColor(item.semver) } }]
                  : []),
                { tag: item.category },
              ]}
              actions={
                <ActionPanel>
                  <Action.CopyToClipboard title="Copy Emoji" content={item.emoji} />
                  <Action.CopyToClipboard
                    title="Copy Shortcode"
                    content={item.code}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "s" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Commit Prefix"
                    content={prefix}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action.Paste
                    title="Paste Emoji"
                    content={item.emoji}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "v" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy git commit Template"
                    icon={Icon.Terminal}
                    content={commitTemplate}
                  />
                  <Action.OpenInBrowser title="Open gitmoji.dev" url="https://gitmoji.dev/" />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}
