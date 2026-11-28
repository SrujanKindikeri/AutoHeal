export type CircuitBreakerState = "closed" | "open" | "half_open" | "unknown";

export interface AutoHealHealth {
  connected: boolean;
  status: "ok" | "degraded" | "disconnected" | "unknown";
  service: string;
  version: string;
  dryRun: boolean;
  databaseConnected: boolean;
  endpoint: string;
  latencyMs: number;
  timestamp: string;
  error?: string;
}

export interface AutoHealStatus {
  status: string;
  service: string;
  mode: string;
  dryRun: boolean;
  totalIncidents: number;
  firingIncidents: number;
  resolvedIncidents: number;
  uptimeSeconds: number;
}

export interface CircuitBreakerItem {
  service: string;
  state: CircuitBreakerState;
  consecutive_failures: number;
  last_failure_time: string | null;
  tripped_time: string | null;
}

export interface CooldownItem {
  service: string;
  is_in_cooldown: boolean;
  remaining_seconds: number;
  cooldown_until: string | null;
  last_action: string | null;
  last_recovery_time: string | null;
}

export interface RecoveryHistoryItem {
  id: number;
  incident_id: string;
  service: string;
  action: string;
  execution_mode: string;
  status: string;
  start_time: string;
  end_time: string;
  duration: number;
  exit_code: number;
  details: string;
  output_snippet: string;
}

export interface AutoHealRecoveryStatus {
  execution_mode: string;
  dry_run: boolean;
  auto_recovery_enabled: boolean;
  circuit_breakers: CircuitBreakerItem[];
  cooldowns: CooldownItem[];
  active_remedials: number;
  pending_approvals: number;
  total_recoveries_executed: number;
}

export interface AutoHealSafetyConfig {
  executionMode: string;
  dryRun: boolean;
  enableAutoRecovery: boolean;
  cooldownSeconds: number;
  circuitBreakerMaxFailures: number;
  circuitBreakerResetSeconds: number;
  maxRecoveryAttempts: number;
  highConfidenceThreshold: number;
  executionTimeoutSeconds: number;
  allowedServices: string[];
  forbiddenServices: string[];
  allowedRecoveryActions: string[];
}

export interface CombinedAutoHealPayload {
  health: AutoHealHealth;
  status: AutoHealStatus | null;
  recoveryStatus: AutoHealRecoveryStatus | null;
  cooldowns: CooldownItem[];
  circuitBreakers: CircuitBreakerItem[];
  history: RecoveryHistoryItem[];
  safetyConfig: AutoHealSafetyConfig;
  lastUpdated: string;
}
