/**
 * AutoHeal Engine Configuration & Security Guards
 * Strictly read-only connection target.
 */

export function getAutoHealBaseUrl(): string {
  const envUrl = process.env.AUTOHEAL_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "http://localhost:5001";
}

export const AUTOHEAL_REQUEST_TIMEOUT_MS = 5000;

/**
 * Validates that requested URL target belongs strictly to the allowed AutoHeal API endpoints.
 * Prevents SSRF vulnerabilities.
 */
export function isSafeAutoHealPath(path: string): boolean {
  const allowedPrefixes = [
    "/health",
    "/status",
    "/recovery/status",
    "/recovery/history",
    "/recovery/cooldowns",
    "/recovery/pending",
    "/incidents",
  ];
  return allowedPrefixes.some((prefix) => path.startsWith(prefix));
}
