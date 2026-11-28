import { NextResponse } from "next/server";
import { getAlertmanagerBaseUrl, ALERTMANAGER_REQUEST_TIMEOUT_MS } from "@/lib/prometheus/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getAlertmanagerBaseUrl();
  const targetUrl = `${baseUrl}/api/v2/alerts`;

  const startTime = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ALERTMANAGER_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    if (!res.ok) {
      return NextResponse.json(
        {
          connected: false,
          endpoint: baseUrl,
          status: "http_error",
          httpStatus: res.status,
          latencyMs,
          alerts: [],
          error: `Alertmanager responded with HTTP ${res.status}`,
          timestamp: new Date().toISOString(),
        },
        { status: 200 }
      );
    }

    const data = await res.json();
    return NextResponse.json({
      connected: true,
      endpoint: baseUrl,
      status: "online",
      httpStatus: res.status,
      latencyMs,
      alerts: Array.isArray(data) ? data : [],
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const errorMessage = isTimeout
      ? "Alertmanager connection timed out (port 9093 unreachable)"
      : err instanceof Error
      ? err.message
      : "Failed to connect to Alertmanager API on port 9093";

    return NextResponse.json(
      {
        connected: false,
        endpoint: baseUrl,
        status: isTimeout ? "timeout" : "unreachable",
        httpStatus: null,
        latencyMs,
        alerts: [],
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}
