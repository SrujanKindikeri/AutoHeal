import { NextResponse } from "next/server";
import { getPrometheusBaseUrl, PROMETHEUS_REQUEST_TIMEOUT_MS } from "@/lib/prometheus/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getPrometheusBaseUrl();
  const targetUrl = `${baseUrl}/api/v1/targets`;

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

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const errorMessage = isTimeout
      ? "Prometheus targets request timed out"
      : err instanceof Error
      ? err.message
      : "Failed to connect to Prometheus targets API";

    return NextResponse.json(
      {
        status: "error",
        errorType: isTimeout ? "timeout" : "connection_error",
        error: errorMessage,
        endpoint: baseUrl,
      },
      { status: 502 }
    );
  }
}
