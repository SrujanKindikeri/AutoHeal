import { NextRequest, NextResponse } from "next/server";
import { getPrometheusBaseUrl, PROMETHEUS_REQUEST_TIMEOUT_MS } from "@/lib/prometheus/config";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("query");
  const time = searchParams.get("time");

  if (!query || query.trim().length === 0) {
    return NextResponse.json(
      { status: "error", errorType: "bad_data", error: "Missing required 'query' parameter" },
      { status: 400 }
    );
  }

  // Restrict query length to prevent abusive requests
  if (query.length > 1000) {
    return NextResponse.json(
      { status: "error", errorType: "bad_data", error: "Query exceeds allowed length limit" },
      { status: 400 }
    );
  }

  const baseUrl = getPrometheusBaseUrl();
  const targetUrl = new URL(`${baseUrl}/api/v1/query`);
  targetUrl.searchParams.set("query", query);
  if (time) {
    targetUrl.searchParams.set("time", time);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PROMETHEUS_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(targetUrl.toString(), {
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
      ? "Prometheus query request timed out"
      : err instanceof Error
      ? err.message
      : "Failed to connect to Prometheus service";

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
