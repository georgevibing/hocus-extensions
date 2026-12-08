# Docker

Inspect and manage local Docker containers directly from Hocus.

## Commands
- **Manage Docker Containers**: List all containers (`docker ps -a --format json`) with filterable status, Start/Stop/Restart/Remove controls, live Logs viewer, and 1-click launch for Docker Desktop, OrbStack, Rancher Desktop, or Podman Desktop when the engine is stopped.

## Permissions
- `exec` (`docker`): Run `docker ps`, `start`, `stop`, `restart`, `logs`, and `rm` via strict binary allowlist (no shell).
- `clipboard`: Copy container IDs, names, log output, or install commands.
- `system`: Detect installed container runtime apps (Docker Desktop, OrbStack, Rancher Desktop, Podman Desktop), display their native icons, and launch them when Docker is stopped.
