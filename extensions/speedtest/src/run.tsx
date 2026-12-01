import { useCallback, useEffect, useState } from "react";
import { Action, ActionPanel, Color, Detail, Icon, Toast, environment, exec, showToast } from "@hocus/api";

interface SpeedResult {
  engine: "macOS networkQuality" | "Cloudflare Speed";
  downloadMbps: number;
  uploadMbps: number | null;
  latencyMs: number;
  responsivenessRpm: number | null;
  interfaceName: string | null;
  testedAt: string;
}

function getRating(downloadMbps: number): { label: string; color: Color } {
  if (downloadMbps >= 100) return { label: "Excellent", color: Color.Green };
  if (downloadMbps >= 40) return { label: "Good", color: Color.Blue };
  if (downloadMbps >= 15) return { label: "Fair", color: Color.Yellow };
  return { label: "Slow", color: Color.Red };
}

async function runCloudflareBenchmark(): Promise<SpeedResult> {
  const latencies: number[] = [];
  for (let i = 0; i < 3; i++) {
    const start = Date.now();
    const res = await fetch(`https://speed.cloudflare.com/__down?bytes=0&r=${start}_${i}`);
    await res.text();
    latencies.push(Math.max(1, Date.now() - start));
  }
  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);

  const testBytes = 2_000_000;
  const dlStart = Date.now();
  const dlRes = await fetch(`https://speed.cloudflare.com/__down?bytes=${testBytes}&r=${dlStart}`);
  if (!dlRes.ok) {
    throw new Error(`Cloudflare test returned HTTP ${dlRes.status}`);
  }
  const payload = await dlRes.text();
  const elapsedSec = Math.max(0.05, (Date.now() - dlStart) / 1000);
  const actualBytes = Math.max(payload.length, testBytes);
  const downloadMbps = Number(((actualBytes * 8) / elapsedSec / 1_000_000).toFixed(2));

  return {
    engine: "Cloudflare Speed",
    downloadMbps,
    uploadMbps: null,
    latencyMs: avgLatency,
    responsivenessRpm: null,
    interfaceName: null,
    testedAt: new Date().toLocaleTimeString(),
  };
}

async function runMacNetworkQuality(): Promise<SpeedResult> {
  const res = await exec("networkQuality", ["-c"], { timeoutMs: 45000 });
  if (res.exitCode !== 0 || !res.stdout.trim()) {
    throw new Error(res.stderr.trim() || "networkQuality returned no data");
  }
  const parsed = JSON.parse(res.stdout) as {
    dl_throughput?: number;
    ul_throughput?: number;
    base_rtt?: number;
    responsiveness?: number;
    interface_name?: string;
  };
  const dlMbps = Number((((parsed.dl_throughput || 0) / 1_000_000)).toFixed(2));
  const ulMbps = Number((((parsed.ul_throughput || 0) / 1_000_000)).toFixed(2));
  const latencyMs = Math.round(parsed.base_rtt || 0);
  const rpm = parsed.responsiveness ? Math.round(parsed.responsiveness) : null;

  return {
    engine: "macOS networkQuality",
    downloadMbps: dlMbps,
    uploadMbps: ulMbps,
    latencyMs,
    responsivenessRpm: rpm,
    interfaceName: parsed.interface_name || null,
    testedAt: new Date().toLocaleTimeString(),
  };
}

export default function RunSpeedtest() {
  const [result, setResult] = useState<SpeedResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("Measuring connection speed and latency...");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runTest = useCallback(async (forceCloudflare = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    setStatusMessage(
      !forceCloudflare && environment.platform === "macos"
        ? "Running macOS networkQuality benchmark (10–20s)..."
        : "Running Cloudflare latency & download benchmark...",
    );

    try {
      let data: SpeedResult;
      if (!forceCloudflare && environment.platform === "macos") {
        try {
          data = await runMacNetworkQuality();
        } catch {
          setStatusMessage("networkQuality unavailable: falling back to Cloudflare speed test...");
          data = await runCloudflareBenchmark();
        }
      } else {
        data = await runCloudflareBenchmark();
      }
      setResult(data);
      await showToast({
        style: Toast.Style.Success,
        title: `Download: ${data.downloadMbps} Mbps`,
        message: `Latency: ${data.latencyMs} ms`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network appears to be offline.";
      setErrorMsg(msg);
      await showToast({ style: Toast.Style.Failure, title: "Speedtest Failed", message: msg });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void runTest(false);
  }, [runTest]);

  const rating = result ? getRating(result.downloadMbps) : null;

  const reportText = result
    ? [
        `Speedtest Report (${result.engine})`,
        `Download: ${result.downloadMbps} Mbps`,
        ...(result.uploadMbps !== null ? [`Upload: ${result.uploadMbps} Mbps`] : []),
        `Latency: ${result.latencyMs} ms`,
        ...(result.responsivenessRpm !== null ? [`Responsiveness: ${result.responsivenessRpm} RPM`] : []),
        ...(result.interfaceName ? [`Interface: ${result.interfaceName}`] : []),
        `Tested at: ${result.testedAt}`,
      ].join("\n")
    : "";

  const markdown = isLoading
    ? `# Running Speedtest...\n\n${statusMessage}\n\nPlease wait while throughput and round-trip latency are measured.`
    : errorMsg
      ? `# Speedtest Unavailable\n\n> ${errorMsg}\n\nCheck your network connection and press **Re-run Speedtest** (\`Cmd+R\`).`
      : result
        ? [
            `# Speedtest Results`,
            "",
            `| Metric | Measurement |`,
            `| --- | --- |`,
            `| **Download** | **${result.downloadMbps} Mbps** |`,
            `| **Upload** | ${result.uploadMbps !== null ? `**${result.uploadMbps} Mbps**` : "_N/A (fallback mode)_"} |`,
            `| **Latency (RTT)** | **${result.latencyMs} ms** |`,
            ...(result.responsivenessRpm !== null
              ? [`| **Responsiveness** | **${result.responsivenessRpm} RPM** |`]
              : []),
            "",
            `_Measured via ${result.engine} at ${result.testedAt}._`,
          ].join("\n")
        : "# Speedtest\n\nPress **Re-run Speedtest** to begin.";

  return (
    <Detail
      navigationTitle="Network Speedtest"
      isLoading={isLoading}
      markdown={markdown}
      metadata={
        result && rating ? (
          <Detail.Metadata>
            <Detail.Metadata.TagList title="Quality">
              <Detail.Metadata.TagList.Item text={rating.label} color={rating.color} />
            </Detail.Metadata.TagList>
            <Detail.Metadata.Label title="Download" text={`${result.downloadMbps} Mbps`} icon={Icon.Download} />
            {result.uploadMbps !== null && (
              <Detail.Metadata.Label title="Upload" text={`${result.uploadMbps} Mbps`} icon={Icon.Upload} />
            )}
            <Detail.Metadata.Label title="Latency" text={`${result.latencyMs} ms`} icon={Icon.Clock} />
            {result.responsivenessRpm !== null && (
              <Detail.Metadata.Label title="Responsiveness" text={`${result.responsivenessRpm} RPM`} icon={Icon.Bolt} />
            )}
            <Detail.Metadata.Separator />
            <Detail.Metadata.Label title="Engine" text={result.engine} />
            {result.interfaceName && <Detail.Metadata.Label title="Interface" text={result.interfaceName} />}
            <Detail.Metadata.Label title="Tested At" text={result.testedAt} />
          </Detail.Metadata>
        ) : undefined
      }
      actions={
        <ActionPanel>
          {result && (
            <Action.CopyToClipboard
              title="Copy Speedtest Report"
              content={reportText}
              shortcut={{ modifiers: ["cmd"], key: "c" }}
            />
          )}
          <Action
            title="Re-run Speedtest"
            icon={Icon.ArrowClockwise}
            shortcut={{ modifiers: ["cmd"], key: "r" }}
            onAction={() => runTest(false)}
          />
          <Action
            title="Run Quick Cloudflare Ping & Download"
            icon={Icon.Bolt}
            shortcut={{ modifiers: ["cmd", "shift"], key: "r" }}
            onAction={() => runTest(true)}
          />
        </ActionPanel>
      }
    />
  );
}
