function getInitialApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    if (typeof window !== "undefined" && envUrl.includes("localhost:8000")) {
      return "http://127.0.0.1:8000";
    }
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "http://127.0.0.1:8000";
}

function getInitialWsBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_WS_URL;
  if (envUrl && envUrl.trim().length > 0) {
    if (typeof window !== "undefined" && envUrl.includes("localhost:8000")) {
      return "ws://127.0.0.1:8000";
    }
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "ws://127.0.0.1:8000";
}

export const API_BASE_URL = getInitialApiBaseUrl();
export const WS_BASE_URL = getInitialWsBaseUrl();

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
