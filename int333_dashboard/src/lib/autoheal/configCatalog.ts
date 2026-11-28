import { AutoHealSafetyConfig } from "./types";

/**
 * Verified Safety Configuration from autoheal/app/config.py
 */
export const VERIFIED_SAFETY_CONFIG: AutoHealSafetyConfig = {
  executionMode: "DRY_RUN",
  dryRun: true,
  enableAutoRecovery: false,
  cooldownSeconds: 300,
  circuitBreakerMaxFailures: 3,
  circuitBreakerResetSeconds: 600,
  maxRecoveryAttempts: 3,
  highConfidenceThreshold: 0.90,
  executionTimeoutSeconds: 60,
  allowedServices: ["backend", "frontend", "redis"],
  forbiddenServices: [
    "postgres",
    "postgresql",
    "database",
    "db",
    "prometheus",
    "alertmanager",
    "grafana",
    "cadvisor",
    "node-exporter",
    "blackbox-exporter",
    "autoheal",
  ],
  allowedRecoveryActions: [
    "restart_backend",
    "restart_frontend",
    "restart_redis",
  ],
};

export interface PlaybookMapping {
  action: string;
  service: string;
  playbook: string;
  container: string;
  healthEndpoint: string;
  allowed: boolean;
}

export const PLAYBOOK_MAPPINGS: PlaybookMapping[] = [
  {
    action: "restart_backend",
    service: "backend",
    playbook: "playbooks/recover_backend.yml",
    container: "movieflow_backend",
    healthEndpoint: "http://backend:8000/api/core/health/",
    allowed: true,
  },
  {
    action: "restart_frontend",
    service: "frontend",
    playbook: "playbooks/recover_frontend.yml",
    container: "movieflow_frontend",
    healthEndpoint: "http://frontend:3000/api/health",
    allowed: true,
  },
  {
    action: "restart_redis",
    service: "redis",
    playbook: "playbooks/recover_redis.yml",
    container: "movieflow_redis",
    healthEndpoint: "tcp://redis:6379",
    allowed: true,
  },
  {
    action: "health_check",
    service: "all",
    playbook: "playbooks/health_check.yml",
    container: "all",
    healthEndpoint: "multiple endpoints",
    allowed: true,
  },
];
