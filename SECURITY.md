# Security Policy

Security is foundational to Hocus Extensions. Every extension executes inside an embedded, isolated sandbox with explicit, host-enforced capabilities.

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

If you discover a vulnerability in:
- a published extension in this repository (e.g., secret leakage, undeclared network access, command injection via arguments, malicious obfuscated code),
- the `hocus-ext` CLI or registry publishing pipeline, or
- the Hocus sandbox boundary itself,

please report it privately using **GitHub Security Advisories**:

> **https://github.com/georgevibing/hocus-extensions/security/advisories/new**

For runtime sandbox issues in the core Hocus app, please include full details in the advisory or reach out via [gethocus.com](https://gethocus.com).

### What to Include

- Extension slug and version (or CLI/runtime component)
- Minimal reproduction steps or proof-of-concept manifest/code
- Impact assessment (e.g., capability bypass, data exfiltration, SSRF)

### Response Timeline

- **Acknowledgement**: within 48 hours
- **Triage & severity assessment**: within 5 business days
- **Mitigation**: malicious or compromised extensions are delisted from `registry.json` immediately; fixes ship as soon as verified

## Sandbox Boundary Policy

Hocus enforces all permissions outside the extension sandbox:

1. **Deny by default**: An extension with an empty `permissions` object cannot make network requests, spawn binaries, touch arbitrary files, read the clipboard, read secrets, or call AI providers.
2. **No ambient shell**: `exec(binary, args)` uses a strict binary allowlist and spawns processes directly without invoking `/bin/sh` or `cmd.exe`.
3. **SSRF & loopback protection**: Wildcard network rules (`"*"`) never grant access to `localhost`, `127.0.0.0/8`, `::1`, or link-local metadata ranges (`169.254.0.0/16`) unless explicitly listed.
4. **OS Keychain secrets**: Preferences with `"kind": "password"` are stored in the OS Keychain, never written to plaintext config files, and only exposed when `permissions.secrets` is `true`.
5. **User revocation**: Users can revoke any declared capability per extension in Hocus Settings at any time.

## Permission Audit Expectations

Every extension PR undergoes automated and human review:
- **Zero obfuscation**: Source under `src/` must be human-readable TypeScript/TSX. Pre-minified or obfuscated code is rejected.
- **No dynamic code execution**: `eval(...)` and `new Function(...)` are banned by CI lint checks.
- **Zero telemetry**: Extensions must not embed analytics SDKs, tracking pixels, or phone-home beacons.
- **Integrity**: Published `.hocus-ext` bundles are built exclusively by GitHub Actions from reviewed `main` source and published with SHA-256 checksums in `registry.json`.
