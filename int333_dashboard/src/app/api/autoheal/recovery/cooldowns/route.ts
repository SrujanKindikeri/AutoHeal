import { NextResponse } from "next/server";
import { getAutoHealBaseUrl, AUTOHEAL_REQUEST_TIMEOUT_MS } from "@/lib/autoheal/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getAutoHealBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AUTOHEAL_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}/recovery/cooldowns`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return NextResponse.json(
        { cooldown_seconds: 300, services: [] },
        { status: 200 }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    return NextResponse.json({ cooldown_seconds: 300, services: [] }, { status: 200 });
  }
}
