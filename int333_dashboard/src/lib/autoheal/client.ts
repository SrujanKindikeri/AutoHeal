import {
  AutoHealHealth,
  AutoHealStatus,
  AutoHealRecoveryStatus,
  RecoveryHistoryItem,
  CooldownItem,
  CircuitBreakerItem,
  CombinedAutoHealPayload,
} from "./types";
import { VERIFIED_SAFETY_CONFIG } from "./configCatalog";

/**
 * Fetches health and operational status from AutoHeal engine through server proxy.
 */
export async function fetchAutoHealHealth(): Promise<{
  health: AutoHealHealth;
  status: AutoHealStatus | null;
}> {
  try {
    const res = await fetch("/api/autoheal/status", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        health: {
          connected: false,
          status: "disconnected",
          service: "autoheal-engine",
          version: "Unknown",
          dryRun: true,
          databaseConnected: false,
          endpoint: "http://localhost:5001",
          latencyMs: 0,
          timestamp: new Date().toISOString(),
          error: `HTTP ${res.status}`,
        },
        status: null,
      };
    }

    const data = await res.json();
    return {
      health: {
        connected: data.connected,
        status: data.status,
        service: data.service,
        version: data.version,
        dryRun: data.dryRun,
        databaseConnected: data.databaseConnected,
        endpoint: data.endpoint,
        latencyMs: data.latencyMs,
        timestamp: data.timestamp,
        error: data.error,
      },
      status: data.runtimeStatus || null,
    };
  } catch (err) {
    return {
      health: {
        connected: false,
        status: "disconnected",
        service: "autoheal-engine",
        version: "Unknown",
        dryRun: true,
        databaseConnected: false,
        endpoint: "http://localhost:5001",
        latencyMs: 0,
        timestamp: new Date().toISOString(),
        error: err instanceof Error ? err.message : "Connection failed",
      },
      status: null,
    };
  }
}

/**
 * Fetches recovery automation status, circuit breakers, and active cooldowns.
 */
export async function fetchRecoveryStatus(): Promise<AutoHealRecoveryStatus | null> {
  try {
    const res = await fetch("/api/autoheal/recovery/status", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) return null;
    const json = await res.json();
    return json.status || null;
  } catch {
    return null;
  }
}

/**
 * Fetches recovery history records from SQLite database via proxy.
 */
export async function fetchRecoveryHistory(limit: number = 50): Promise<RecoveryHistoryItem[]> {
  try {
    const res = await fetch(`/api/autoheal/recovery/history?limit=${limit}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json) ? json : [];
  } catch {
    return [];
  }
}

/**
 * Combines all AutoHeal endpoints into a single telemetry payload.
 */
export async function fetchCombinedAutoHealData(): Promise<CombinedAutoHealPayload> {
  const [healthData, recStatus, history] = await Promise.all([
    fetchAutoHealHealth(),
    fetchRecoveryStatus(),
    fetchRecoveryHistory(50),
  ]);

  const circuitBreakers: CircuitBreakerItem[] = recStatus?.circuit_breakers || [
    { service: "backend", state: "closed", consecutive_failures: 0, last_failure_time: null, tripped_time: null },
    { service: "frontend", state: "closed", consecutive_failures: 0, last_failure_time: null, tripped_time: null },
    { service: "redis", state: "closed", consecutive_failures: 0, last_failure_time: null, tripped_time: null },
  ];

  const cooldowns: CooldownItem[] = recStatus?.cooldowns || [
    { service: "backend", is_in_cooldown: false, remaining_seconds: 0.0, cooldown_until: null, last_action: null, last_recovery_time: null },
    { service: "frontend", is_in_cooldown: false, remaining_seconds: 0.0, cooldown_until: null, last_action: null, last_recovery_time: null },
    { service: "redis", is_in_cooldown: false, remaining_seconds: 0.0, cooldown_until: null, last_action: null, last_recovery_time: null },
  ];

  return {
    health: healthData.health,
    status: healthData.status,
    recoveryStatus: recStatus,
    cooldowns,
    circuitBreakers,
    history,
    safetyConfig: VERIFIED_SAFETY_CONFIG,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}
