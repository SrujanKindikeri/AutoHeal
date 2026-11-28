import { NextRequest, NextResponse } from "next/server";
import { getAutoHealBaseUrl, AUTOHEAL_REQUEST_TIMEOUT_MS } from "@/lib/autoheal/config";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const baseUrl = getAutoHealBaseUrl();
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || "100"), 1), 200);
  const status = searchParams.get("status");
  const service = searchParams.get("service");

  let queryUrl = `${baseUrl}/incidents?limit=${limit}`;
  if (status) queryUrl += `&status=${encodeURIComponent(status)}`;
  if (service) queryUrl += `&service=${encodeURIComponent(service)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AUTOHEAL_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(queryUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return NextResponse.json([], { status: 200 });
    }

    const data = await res.json();
    return NextResponse.json(Array.isArray(data) ? data : []);
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    return NextResponse.json([]);
  }
}
