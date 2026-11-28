import { NextRequest, NextResponse } from "next/server";
import { getAutoHealBaseUrl, AUTOHEAL_REQUEST_TIMEOUT_MS } from "@/lib/autoheal/config";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const baseUrl = getAutoHealBaseUrl();
  const incidentId = params.id;

  if (!incidentId || !/^[0-9a-fA-F-]{36}$/.test(incidentId)) {
    return NextResponse.json(
      { error: "Invalid incident UUID format" },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AUTOHEAL_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}/incidents/${incidentId}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return NextResponse.json(
        { error: `Incident ${incidentId} not found` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    return NextResponse.json(
      { error: "Failed to connect to AutoHeal incident endpoint" },
      { status: 502 }
    );
  }
}
