import { NextResponse } from "next/server";
import { getAutoHealBaseUrl, AUTOHEAL_REQUEST_TIMEOUT_MS } from "@/lib/autoheal/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getAutoHealBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AUTOHEAL_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}/recovery/status`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return NextResponse.json(
        {
          error: `AutoHeal /recovery/status returned HTTP ${res.status}`,
          status: null,
        },
        { status: 200 }
      );
    }

    const data = await res.json();
    return NextResponse.json({
      error: null,
      status: data,
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const errorMessage = err instanceof Error ? err.message : "Failed to connect to /recovery/status";
    return NextResponse.json(
      {
        error: errorMessage,
        status: null,
      },
      { status: 200 }
    );
  }
}
