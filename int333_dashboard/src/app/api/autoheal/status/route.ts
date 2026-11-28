import { NextResponse } from "next/server";
import { getAutoHealBaseUrl, AUTOHEAL_REQUEST_TIMEOUT_MS } from "@/lib/autoheal/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getAutoHealBaseUrl();
  const startTime = Date.now();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AUTOHEAL_REQUEST_TIMEOUT_MS);

  try {
    const [healthRes, statusRes] = await Promise.all([
      fetch(`${baseUrl}/health`, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      }),
      fetch(`${baseUrl}/status`, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      }).catch(() => null),
    ]);

    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    if (!healthRes.ok) {
      return NextResponse.json(
        {
          connected: false,
          status: "disconnected",
          service: "autoheal-engine",
          version: "Unknown",
          dryRun: true,
          databaseConnected: false,
          endpoint: baseUrl,
          latencyMs,
          timestamp: new Date().toISOString(),
          error: `AutoHeal responded with HTTP ${healthRes.status}`,
          runtimeStatus: null,
        },
        { status: 200 }
      );
    }

    const healthData = await healthRes.json();
    let runtimeStatus = null;
    if (statusRes && statusRes.ok) {
      runtimeStatus = await statusRes.json();
    }

    return NextResponse.json({
      connected: true,
      status: healthData.status || "ok",
      service: healthData.service || "autoheal-engine",
      version: healthData.version || "1.1.0",
      dryRun: Boolean(healthData.dry_run),
      databaseConnected: Boolean(healthData.database_connected),
      endpoint: baseUrl,
      latencyMs,
      timestamp: healthData.timestamp || new Date().toISOString(),
      runtimeStatus: runtimeStatus
        ? {
            status: runtimeStatus.status,
            service: runtimeStatus.service,
            mode: runtimeStatus.mode,
            dryRun: runtimeStatus.dry_run,
            totalIncidents: runtimeStatus.total_incidents,
            firingIncidents: runtimeStatus.firing_incidents,
            resolvedIncidents: runtimeStatus.resolved_incidents,
            uptimeSeconds: runtimeStatus.uptime_seconds,
          }
        : null,
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const errorMessage = isTimeout
      ? "Connection to AutoHeal engine timed out (port 5001)"
      : err instanceof Error
      ? err.message
      : "Failed to connect to AutoHeal engine on port 5001";

    return NextResponse.json(
      {
        connected: false,
        status: "disconnected",
        service: "autoheal-engine",
        version: "Unknown",
        dryRun: true,
        databaseConnected: false,
        endpoint: baseUrl,
        latencyMs,
        timestamp: new Date().toISOString(),
        error: errorMessage,
        runtimeStatus: null,
      },
      { status: 200 }
    );
  }
}
