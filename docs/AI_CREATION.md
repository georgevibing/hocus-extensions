# Creating Extensions with AI inside Hocus

Hocus includes a built-in **Create Extension with AI** command that lets anyone generate, compile, inspect, and run custom TSX extensions right inside the launcher, with no Node.js, no IDE, and no terminal required.

---

## How It Works

1. **Describe your workflow**: Open Hocus, run **Create Extension with AI**, and describe what you want (e.g., *"Search my local Docker containers, inspect logs, and restart or stop them"*).
2. **Structured generation**: Hocus sends your prompt(grounded in the `@hocus/api` specification and manifest schema) to your configured AI provider.
3. **Transparent permission review**: Before anything executes, Hocus parses the generated `hocus.json` and displays every requested capability (`network`, `exec`, `fs_read`, `clipboard`, `secrets`, `ai`, `system`) so you can inspect or revoke them.
4. **Instant compilation**: Hocus compiles the generated `src/index.tsx` on the fly with its built-in TypeScript compiler and launches it inside Hocus's embedded sandbox immediately.
5. **Iterate & share**: Tweak the generated files in your local extensions folder (or refine with follow-up prompts). Happy with it? Validate it with `hocus-ext validate` and submit a PR to share it in the official Store.

---

## Writing Effective Prompts

Great prompts specify four things: **data source**, **view type**, **actions**, and **preferences**.

### Example 1: API Search (`<List>` + `<Detail>`)
> Create an extension called **Crates Search** that queries `https://crates.io/api/v1/crates?q=<query>` as I type (debounced). Show each crate's name, latest version tag, download count, and description in a List with a split detail pane showing its homepage and docs links. Actions: Open on crates.io, Open docs.rs, Copy Cargo.toml dependency line.

### Example 2: Local CLI Wrapper (`exec` + `<List>`)
> Build a **Git Branches** extension using the `git` CLI (`exec("git", ...)`). Let me pick a repo path in preferences, list local and remote branches with last commit date as an accessory, and provide actions to checkout a branch, copy the branch name, or delete a merged branch with a `confirmAlert` dialog.

### Example 3: Quick Action (`no-view`)
> Create a `no-view` command called **Clean URL** that reads the clipboard, strips tracking query parameters (`utm_*`, `fbclid`, `gclid`, `ref`), copies the clean URL back to the clipboard, and displays a HUD message showing how many parameters were removed.

### Example 4: Form + AI (`<Form>` + `AI.ask`)
> Create a **Commit Message Writer** Form with a TextArea for diff/notes and a Dropdown for style (`Conventional Commits`, `Short`, `Detailed`). On submit, call `AI.ask(...)` and push a `<Detail>` view with the generated commit message and a Copy action.

---

## Tips for Reliable Generated Extensions

- **Ask for standard `fetch` or `useFetch`**: Remind the model not to import Node packages like `axios` or `node-fetch`.
- **Specify exact binaries**: If wrapping a CLI tool, name the exact binary (`gh`, `brew`, `docker`, `kubectl`) so `permissions.exec` stays minimal and avoids shell calls.
- **Use `password` preferences for tokens**: Ask for API tokens to use `"kind": "password"` so Hocus stores them in the OS Keychain.
- **Request empty & error states**: Mentioning `List.EmptyView` and `showFailureToast` ensures graceful handling when offline or before a token is configured.

---

## Publishing an AI-Created Extension to the Store

AI-generated extensions are welcome in `georgevibing/hocus-extensions` as long as you review the code and meet all [Review Guidelines](../REVIEW_GUIDELINES.md):

```bash
cp -r ~/Library/Application\ Support/Hocus/extensions/<slug> extensions/<slug>
npx hocus-ext validate extensions/<slug> --strict
npx hocus-ext build extensions/<slug>
```

Confirm the code is clean, human-readable, uses minimal permissions, includes an SVG icon and MIT `LICENSE`, and works reliably before opening a Pull Request.
