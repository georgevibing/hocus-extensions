# GitLab

Search GitLab public and personal projects, jump directly to merge requests and pipelines, and copy SSH/HTTPS clone URLs.

## Commands
- **Search GitLab Projects**: Query `gitlab.com/api/v4/projects` with optional PAT for private/member repos.

## Permissions
- `network`: `gitlab.com` for GitLab REST API v4 project search.
- `secrets` & `clipboard`: Store optional PAT in OS Keychain and copy clone URLs.
