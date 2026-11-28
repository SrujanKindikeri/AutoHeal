import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CircuitBreakerItem, CircuitBreakerState } from "@/lib/autoheal/types";
import { Zap, ShieldCheck, ShieldAlert, AlertTriangle, Info } from "lucide-react";

interface CircuitBreakerPanelProps {
  breakers: CircuitBreakerItem[];
  maxFailures?: number;
  resetSeconds?: number;
}

export function CircuitBreakerPanel({
  breakers,
  maxFailures = 3,
  resetSeconds = 600,
}: CircuitBreakerPanelProps) {
  const getStateBadge = (state: CircuitBreakerState) => {
    switch (state.toLowerCase()) {
      case "closed":
        return <StatusBadge status="healthy" label="CLOSED • PERMITTED" />;
      case "open":
        return <StatusBadge status="critical" label="OPEN • HALTED" pulse />;
      case "half_open":
        return <StatusBadge status="warning" label="HALF-OPEN • PROBATION" pulse />;
      default:
        return <StatusBadge status="unknown" label={state.toUpperCase()} />;
    }
  };

  return (
    <GlassCard>
      <SectionHeader
        title="Circuit Breaker Loop Protection Status"
        subtitle={`Fault tolerance circuit gates from AutoHeal /recovery/status (Trip threshold: ${maxFailures} consecutive failures, Reset window: ${resetSeconds}s)`}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {breakers.map((cb) => {
          const isClosed = cb.state.toLowerCase() === "closed";

          return (
            <div
              key={cb.service}
              className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-content-muted">
                    Service Breaker
                  </span>
                  <h4 className="text-base font-bold text-content-primary capitalize mt-0.5">
                    {cb.service}
                  </h4>
                </div>
                {getStateBadge(cb.state)}
              </div>

              {/* Failures Counter */}
              <div className="p-3 rounded-lg bg-surface-elevated/70 border border-border-subtle/70">
                <div className="flex items-center justify-between text-xs text-content-muted mb-1">
                  <span>Consecutive Failures</span>
                  <Zap className="w-3.5 h-3.5 text-content-muted" />
                </div>
                <div className="text-xl font-bold font-mono text-content-primary">
                  {cb.consecutive_failures} / {maxFailures}
                </div>
                {/* Progress bar towards tripping */}
                <div className="w-full bg-surface-subtle h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      cb.consecutive_failures === 0
                        ? "bg-status-healthy"
                        : cb.consecutive_failures >= maxFailures
                        ? "bg-status-critical"
                        : "bg-status-warning"
                    }`}
                    style={{
                      width: `${Math.min((cb.consecutive_failures / maxFailures) * 100, 100)}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-content-muted mt-2">
                  {isClosed
                    ? "Normal state: Auto-remediation requests permitted by policy"
                    : "Breaker tripped: Automated recovery halted to prevent infinite loops"}
                </p>
              </div>

              {/* Metadata */}
              <div className="text-[11px] text-content-muted space-y-1 pt-2 border-t border-border-subtle/50">
                <div className="flex justify-between">
                  <span>Last Failure:</span>
                  <span className="text-content-secondary font-mono">
                    {cb.last_failure_time
                      ? new Date(cb.last_failure_time).toLocaleTimeString()
                      : "None recorded"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tripped Timestamp:</span>
                  <span className="text-content-secondary font-mono">
                    {cb.tripped_time ? new Date(cb.tripped_time).toLocaleTimeString() : "N/A"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Explanatory Architecture Footer */}
      <div className="mt-4 p-3 rounded-xl bg-surface-subtle/60 border border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-content-muted">
        <span className="flex items-center gap-1.5">
          <Info className="w-4 h-4 text-primary shrink-0" />
          <strong>States:</strong> CLOSED (healthy execution) · OPEN (blocked due to repeated failures) · HALF-OPEN (probationary test recovery)
        </span>
        <span className="font-mono text-content-secondary">
          Reset Window: {resetSeconds / 60}m
        </span>
      </div>
    </GlassCard>
  );
}
