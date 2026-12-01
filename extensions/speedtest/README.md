# Speedtest

Measure internet throughput and latency directly from Hocus.

## Commands

- **Run Speedtest**: Uses macOS's native `networkQuality` benchmark for download, upload, latency, and responsiveness (RPM), with an automatic cross-platform fallback test against `speed.cloudflare.com`.

## Permissions

- `exec: ["networkQuality"]`: Runs Apple's built-in `networkQuality -c` utility on macOS.
- `network: ["speed.cloudflare.com"]`: Cross-platform HTTP latency ping and download speed fallback.
- `clipboard: true`: Copies the formatted speedtest report.
