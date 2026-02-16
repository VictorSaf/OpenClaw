// src/translation/sidecar-lifecycle.ts
import { spawn, type ChildProcess } from "node:child_process";
import { resolve } from "node:path";
import { logVerbose } from "../globals.js";

let sidecarProcess: ChildProcess | null = null;

export async function startSidecar(sidecarDir: string, port: number = 18790): Promise<void> {
  if (sidecarProcess && !sidecarProcess.killed) {
    logVerbose("translation-sidecar: already running");
    return;
  }

  logVerbose(`translation-sidecar: starting on port ${port}...`);
  sidecarProcess = spawn("bash", [resolve(sidecarDir, "start.sh")], {
    cwd: sidecarDir,
    env: { ...process.env, TRANSLATION_PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
    detached: false,
  });

  sidecarProcess.stdout?.on("data", (chunk: Buffer) => {
    logVerbose(`translation-sidecar: ${chunk.toString().trim()}`);
  });
  sidecarProcess.stderr?.on("data", (chunk: Buffer) => {
    logVerbose(`translation-sidecar [err]: ${chunk.toString().trim()}`);
  });
  sidecarProcess.on("exit", (code) => {
    logVerbose(`translation-sidecar: exited with code ${code}`);
    sidecarProcess = null;
  });

  await waitForHealth(`http://127.0.0.1:${port}`);
}

async function waitForHealth(baseUrl: string, maxAttempts = 30): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const resp = await fetch(`${baseUrl}/health`);
      if (resp.ok) {
        logVerbose("translation-sidecar: health check passed");
        return;
      }
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Translation sidecar failed to start within timeout");
}

export function stopSidecar(): void {
  if (sidecarProcess && !sidecarProcess.killed) {
    logVerbose("translation-sidecar: stopping...");
    sidecarProcess.kill("SIGTERM");
    sidecarProcess = null;
  }
}

export function isSidecarRunning(): boolean {
  return sidecarProcess !== null && !sidecarProcess.killed;
}
