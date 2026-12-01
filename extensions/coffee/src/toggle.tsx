import { environment, exec, showHUD } from "@hocus/api";

async function isCaffeinateRunning(): Promise<boolean> {
  try {
    const res = await exec("pgrep", ["-x", "caffeinate"], { timeoutMs: 2000 });
    return res.exitCode === 0 && res.stdout.trim().length > 0;
  } catch {
    return false;
  }
}

export default async function ToggleCoffeeCommand() {
  if (environment.platform !== "macos") {
    await showHUD("Coffee Keep Awake requires macOS");
    return;
  }

  try {
    const running = await isCaffeinateRunning();
    if (running) {
      await exec("pkill", ["-x", "caffeinate"], { timeoutMs: 3000 }).catch(() => {});
      await showHUD("💤 Coffee Off: Mac can sleep");
      return;
    }

    // Start caffeinate preventing display & idle sleep; short timeout lets the command return cleanly
    await exec("caffeinate", ["-di"], { timeoutMs: 400 }).catch(() => {});
    await showHUD("☕ Coffee On: Keeping Mac awake");
  } catch {
    await showHUD("Could not toggle Coffee state");
  }
}
