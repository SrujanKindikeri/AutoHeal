import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AutoHealSafetyConfig } from "@/lib/autoheal/types";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Clock,
  Zap,
  Repeat,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Terminal,
  FileCheck,
} from "lucide-react";

interface AutoHealConfigurationPanelProps {
  config: AutoHealSafetyConfig;
}

export function AutoHealConfigurationPanel({ config }: AutoHealConfigurationPanelProps) {
  return (
    <GlassCard>
      <SectionHeader
        title="Recovery Safety Configuration & Guardrails"
        subtitle="Verified operational policy parameters loaded from autoheal/app/config.py"
      />

      {/* Top Configuration KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 mb-6">
        {/* Card 1: Automatic Recovery */}
        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Automatic Recovery</span>
            <Lock className="w-3.5 h-3.5 text-status-healthy" />
          </div>
          <div className="text-base font-bold text-content-primary">
            {config.enableAutoRecovery ? "ENABLED" : "DISABLED"}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            Multi-stage explicit confirmation required for unassisted remediation
          </p>
        </div>

        {/* Card 2: Execution Safeguard */}
        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Execution Mode</span>
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-base font-bold text-content-primary">
            {config.dryRun ? "DRY_RUN (Check Mode)" : config.executionMode}
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            Ansible executes with <code className="font-mono text-primary">--check</code> simulation
          </p>
        </div>

        {/* Card 3: Anti-Flap Cooldown */}
        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Service Cooldown</span>
            <Clock className="w-3.5 h-3.5 text-status-warning" />
          </div>
          <div className="text-base font-bold text-content-primary font-mono">
            {config.cooldownSeconds} seconds
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            5-minute mandatory quiet window between consecutive remediations
          </p>
        </div>

        {/* Card 4: Circuit Breaker Threshold */}
        <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-subtle">
          <div className="flex items-center justify-between text-xs text-content-muted mb-1">
            <span>Circuit Breaker Gate</span>
            <Zap className="w-3.5 h-3.5 text-status-critical" />
          </div>
          <div className="text-base font-bold text-content-primary font-mono">
            {config.circuitBreakerMaxFailures} consecutive failures
          </div>
          <p className="text-[11px] text-content-muted mt-1">
            Breaker trips to OPEN; auto-resets after {config.circuitBreakerResetSeconds}s window
          </p>
        </div>
      </div>

      {/* Safety Policy Matrices */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-border-subtle">
        {/* Left: Allowed Target Services & Permitted Actions */}
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-content-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-status-healthy" />
              Allowed Target Services (Allowlist)
            </h4>
            <div className="flex flex-wrap gap-2">
              {config.allowedServices.map((svc) => (
                <span
                  key={svc}
                  className="px-2.5 py-1 rounded-lg bg-status-healthy/10 border border-status-healthy/30 text-xs font-mono text-status-healthy font-medium flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-status-healthy" />
                  {svc}
                </span>
              ))}
            </div>
            <p className="text-[11px] text-content-muted mt-1.5">
              Strict allowlist: Only stateless application containers may be restarted automatically.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-content-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-primary" />
              Executable Recovery Actions
            </h4>
            <div className="space-y-1.5">
              {config.allowedRecoveryActions.map((act) => (
                <div
                  key={act}
                  className="p-2 rounded-lg bg-surface-subtle border border-border-subtle flex items-center justify-between text-xs"
                >
                  <code className="font-mono text-content-primary font-semibold">{act}</code>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-surface-elevated text-content-secondary border border-border-subtle">
                    Ansible Playbook
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Forbidden Target Services (Denylist) */}
        <div>
          <h4 className="text-xs font-semibold text-content-primary uppercase tracking-wider mb-2 flex items-center gap-1.5 text-status-critical">
            <XCircle className="w-3.5 h-3.5 text-status-critical" />
            Protected Services & Monitoring Denylist
          </h4>
          <div className="p-3 rounded-xl bg-status-critical/5 border border-status-critical/20 mb-2">
            <p className="text-xs text-content-secondary leading-relaxed">
              AutoHeal strictly blocks any automated restart on stateful storage (PostgreSQL, database)
              and telemetry daemons (Prometheus, Alertmanager, Exporters) to prevent cascading
              data corruption or self-healing feedback loops.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {config.forbiddenServices.map((svc) => (
              <span
                key={svc}
                className="px-2 py-0.5 rounded-md bg-status-critical/10 border border-status-critical/20 text-[11px] font-mono text-status-critical font-medium"
              >
                {svc}
              </span>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
