/**
 * Prometheus Server Configuration & Security Guards
 * Strictly read-only connection target.
 */

export function getPrometheusBaseUrl(): string {
  // Support server-side override via PROMETHEUS_URL environment variable
  const envUrl = process.env.PROMETHEUS_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "http://localhost:9090";
}

export function getAlertmanagerBaseUrl(): string {
  const envUrl = process.env.ALERTMANAGER_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "http://localhost:9093";
}

export const PROMETHEUS_REQUEST_TIMEOUT_MS = 6000;
export const ALERTMANAGER_REQUEST_TIMEOUT_MS = 3000;

/**
 * Validates that requested URL target belongs strictly to the configured Prometheus server.
 * Prevents SSRF vulnerabilities.
 */
export function isSafePrometheusPath(path: string): boolean {
  const allowedPrefixes = [
    "/api/v1/query",
    "/api/v1/query_range",
    "/api/v1/targets",
    "/api/v1/alerts",
    "/api/v1/rules",
    "/api/v1/status/buildinfo",
    "/-/healthy",
  ];
  return allowedPrefixes.some((prefix) => path.startsWith(prefix));
}
