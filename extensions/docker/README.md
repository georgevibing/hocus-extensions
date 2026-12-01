# Docker

Inspect and manage local Docker containers directly from Hocus.

## Commands
- **Manage Docker Containers**: List all containers (`docker ps -a --format json`) with filterable status, Start/Stop/Restart/Remove controls, and a live Logs viewer.

## Permissions
- `exec` (`docker`): Run `docker ps`, `start`, `stop`, `restart`, `logs`, and `rm` via strict binary allowlist (no shell).
- `clipboard`: Copy container IDs, names, or log output.
