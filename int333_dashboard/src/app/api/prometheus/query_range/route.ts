import { NextRequest, NextResponse } from "next/server";
import { getPrometheusBaseUrl, PROMETHEUS_REQUEST_TIMEOUT_MS } from "@/lib/prometheus/config";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("query");
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const step = searchParams.get("step");

  if (!query || !start || !end || !step) {
    return NextResponse.json(
      {
        status: "error",
        errorType: "bad_data",
        error: "Missing required query_range parameters ('query', 'start', 'end', 'step')",
      },
      { status: 400 }
    );
  }

  const baseUrl = getPrometheusBaseUrl();
  const targetUrl = new URL(`${baseUrl}/api/v1/query_range`);
  targetUrl.searchParams.set("query", query);
  targetUrl.searchParams.set("start", start);
  targetUrl.searchParams.set("end", end);
  targetUrl.searchParams.set("step", step);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PROMETHEUS_REQUEST_TIMEOUT_MS + 2000);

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
      ? "Prometheus query_range request timed out"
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
