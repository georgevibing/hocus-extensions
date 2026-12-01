# Homebrew

Search the Homebrew formula catalog and manage locally installed formulae.

## Commands
- **Search Homebrew Formulae**: Browse cached Homebrew formulae from `formulae.brew.sh` and install or inspect packages.
- **Installed Homebrew Formulae**: View installed packages via `brew list --versions` with Upgrade and Uninstall actions.

## Permissions
- `network` (`formulae.brew.sh`): Fetch the Homebrew formula index.
- `exec` (`brew`): Run `brew list`, `brew install`, `brew info`, `brew upgrade`, and `brew uninstall`.
- `clipboard` / `system`: Copy brew commands and open package homepages.
