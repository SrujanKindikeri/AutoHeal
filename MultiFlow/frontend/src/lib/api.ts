/**
 * API and WebSocket Base URLs
 * Universal server/client and local/deployed auto-resolution.
 */

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const envUrl = process.env.NEXT_PUBLIC_API_URL;
    // If explicitly configured with an external production domain (e.g. https://api.movieflow.app)
    if (
      envUrl &&
      envUrl.trim().length > 0 &&
      !envUrl.includes("localhost") &&
      !envUrl.includes("127.0.0.1")
    ) {
      return envUrl.trim().replace(/\/+$/, "");
    }

    // In local development, target local backend on 127.0.0.1:8000
    if (
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    ) {
      return "http://127.0.0.1:8000";
    }

    // ON ANY DEPLOYED SERVER (AWS, VPS, Docker, Production Domain):
    // Return empty string "" so all requests are same-origin relative URLs: /api/...
    // The browser automatically sends them to the server's current origin,
    // where Nginx or Next.js rewrites proxy them to the backend container.
    // This permanently prevents "Unable to connect to the server" on deployed servers.
    return "";
  }

  // Running server-side (Node.js during SSR or rewrites):
  const envUrl = process.env.NEXT_PUBLIC_API_URL || process.env.BACKEND_INTERNAL_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "http://127.0.0.1:8000";
}

export function getWsBaseUrl(): string {
  if (typeof window !== "undefined") {
    const envUrl = process.env.NEXT_PUBLIC_WS_URL;
    if (
      envUrl &&
      envUrl.trim().length > 0 &&
      !envUrl.includes("localhost") &&
      !envUrl.includes("127.0.0.1")
    ) {
      return envUrl.trim().replace(/\/+$/, "");
    }

    const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
    // Local development: use port 8000
    if (
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1") &&
      window.location.port === "3000"
    ) {
      return `${wsProto}//${window.location.hostname}:8000`;
    }

    // Deployed server (AWS, VPS, Docker behind Nginx): connect through current host and port
    return `${wsProto}//${window.location.host}`;
  }

  return process.env.NEXT_PUBLIC_WS_URL || "ws://127.0.0.1:8000";
}

export const API_BASE_URL = getApiBaseUrl();
export const WS_BASE_URL = getWsBaseUrl();

/**
 * Universal WebSocket URL builder for watch rooms and music rooms.
 * Automatically handles https -> wss, dev ports (:8000), and deployed server proxying.
 */
export function getWebSocketRoomUrl(roomId: string, token: string): string {
  if (typeof window === "undefined") return "";
  const base = getWsBaseUrl();
  return `${base}/ws/rooms/${encodeURIComponent(roomId)}/?token=${encodeURIComponent(token)}`;
}

export interface SystemHealthResponse {
  status: "healthy" | "unhealthy" | "degraded";
  service: string;
  timestamp: number;
  django_version?: string;
  components?: {
    database?: {
      status: string;
      engine?: string;
      name?: string;
      error?: string;
    };
    channels?: {
      status: string;
      layer?: string;
      error?: string;
    };
  };
}

export async function fetchBackendHealth(): Promise<SystemHealthResponse> {
  let response: Response | null = null;
  const urls = [
    `${API_BASE_URL}/api/core/health/`,
    "/api/core/health/",
    "http://127.0.0.1:8000/api/core/health/",
    "http://localhost:8000/api/core/health/",
  ];

  for (const u of urls) {
    try {
      response = await fetch(u, { cache: "no-store" });
      if (response.ok) break;
    } catch {
      // try next
    }
  }

  if (!response || !response.ok) {
    throw new Error(`Backend health check failed with status ${response ? response.status : "unknown"}`);
  }
  return response.json();
}
