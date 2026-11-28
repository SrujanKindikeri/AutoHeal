import { NextResponse } from "next/server";
import { getPrometheusBaseUrl, PROMETHEUS_REQUEST_TIMEOUT_MS } from "@/lib/prometheus/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getPrometheusBaseUrl();
  const targetUrl = `${baseUrl}/api/v1/status/buildinfo`;

  const startTime = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PROMETHEUS_REQUEST_TIMEOUT_MS);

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
          latencyMs,
          status: res.status,
          error: `Prometheus responded with HTTP ${res.status}`,
        },
        { status: 200 }
      );
    }

    const data = await res.json();
    const version = data?.data?.version || "Unknown";
    const revision = data?.data?.revision || "";

    return NextResponse.json({
      connected: true,
      endpoint: baseUrl,
      version,
      revision,
      latencyMs,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;
    const isTimeout = err instanceof Error && err.name === "AbortError";

    return NextResponse.json(
      {
        connected: false,
        endpoint: baseUrl,
        latencyMs,
        error: isTimeout
          ? "Connection to Prometheus timed out"
          : err instanceof Error
          ? err.message
          : "Failed to reach Prometheus endpoint",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}
