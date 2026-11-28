import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CooldownItem } from "@/lib/autoheal/types";
import { Clock, CheckCircle2, AlertTriangle, Shield, Layers } from "lucide-react";

interface CooldownMonitoringPanelProps {
  cooldowns: CooldownItem[];
  defaultCooldownSeconds?: number;
}

export function CooldownMonitoringPanel({
  cooldowns,
  defaultCooldownSeconds = 300,
}: CooldownMonitoringPanelProps) {
  return (
    <GlassCard>
      <SectionHeader
        title="Anti-Flap Recovery Cooldown Observability"
        subtitle={`Real-time cooldown states from AutoHeal /recovery/cooldowns (Configured window: ${defaultCooldownSeconds}s)`}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {cooldowns.map((item) => {
          const isEligible = !item.is_in_cooldown;

          return (
            <div
              key={item.service}
              className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-content-muted">
                    Target Service
                  </span>
                  <h4 className="text-base font-bold text-content-primary capitalize mt-0.5">
                    {item.service}
                  </h4>
                </div>
                <StatusBadge
                  status={isEligible ? "healthy" : "warning"}
                  label={isEligible ? "ELIGIBLE" : "IN COOLDOWN"}
                  pulse={item.is_in_cooldown}
                />
              </div>

              {/* Countdown / Status Metric */}
              <div className="p-3 rounded-lg bg-surface-elevated/70 border border-border-subtle/70">
                <div className="flex items-center justify-between text-xs text-content-muted mb-1">
                  <span>Cooldown Remaining</span>
                  <Clock className="w-3.5 h-3.5 text-content-muted" />
                </div>
                <div className="text-xl font-bold font-mono text-content-primary">
                  {item.is_in_cooldown ? `${item.remaining_seconds.toFixed(1)}s` : "0.0s (Idle)"}
                </div>
                <p className="text-[11px] text-content-muted mt-1">
                  {isEligible
                    ? "Safe to remediate if failure occurs"
                    : `Active quiet window until ${
                        item.cooldown_until
                          ? new Date(item.cooldown_until).toLocaleTimeString()
                          : "expiry"
                      }`}
                </p>
              </div>

              {/* Historical Context */}
              <div className="text-[11px] text-content-muted space-y-1 pt-2 border-t border-border-subtle/50">
                <div className="flex justify-between">
                  <span>Last Action:</span>
                  <code className="text-content-secondary font-mono">
                    {item.last_action || "None"}
                  </code>
                </div>
                <div className="flex justify-between">
                  <span>Last Triggered:</span>
                  <span className="text-content-secondary font-mono">
                    {item.last_recovery_time
                      ? new Date(item.last_recovery_time).toLocaleTimeString()
                      : "No record"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
