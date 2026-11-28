"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CorrelatedIncident, IncidentSummaryStats } from "@/lib/incidents/types";
import { RecoveryHistoryItem } from "@/lib/autoheal/types";
import { BarChart3, PieChart, ShieldAlert, CheckCircle2, History } from "lucide-react";

interface IncidentMetricsDistributionProps {
  summary: IncidentSummaryStats;
  incidents: CorrelatedIncident[];
  recoveries: RecoveryHistoryItem[];
}

export function IncidentMetricsDistribution({
  summary,
  incidents,
  recoveries,
}: IncidentMetricsDistributionProps) {
  // Service incident counts
  const serviceCounts: Record<string, number> = {};
  for (const item of incidents) {
    const s = item.incident.service.toLowerCase();
    serviceCounts[s] = (serviceCounts[s] || 0) + 1;
  }

  // Recovery status breakdown
  const recoveryStatusCounts: Record<string, number> = {};
  for (const rec of recoveries) {
    const st = rec.status || "UNKNOWN";
    recoveryStatusCounts[st] = (recoveryStatusCounts[st] || 0) + 1;
  }

  const totalInc = Math.max(summary.totalIncidents, 1);
  const totalRec = Math.max(recoveries.length, 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Service Distribution */}
      <GlassCard>
        <SectionHeader
          title="Incident Breakdown by Target Service"
          subtitle="Distribution of 21 recorded incidents across architecture components"
        />

        <div className="space-y-3 pt-2">
          {Object.entries(serviceCounts).map(([svc, count]) => {
            const pct = Math.round((count / totalInc) * 100);
            return (
              <div key={svc}>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-content-primary capitalize font-mono">{svc}</span>
                  <span className="text-content-secondary font-mono">
                    {count} incidents ({pct}%)
                  </span>
                </div>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Recovery Outcomes Distribution */}
      <GlassCard>
        <SectionHeader
          title="Recovery Execution Audit Distribution"
          subtitle="Outcome distribution across 93 persistent execution records"
        />

        <div className="space-y-3 pt-2">
          {Object.entries(recoveryStatusCounts).map(([status, count]) => {
            const pct = Math.round((count / totalRec) * 100);
            const isHealthy = status === "SIMULATED" || status === "SUCCESS";
            const isWarning = status.startsWith("SKIPPED_");
            const isCritical = status === "FAILED" || status === "TIMEOUT";

            return (
              <div key={status}>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-content-primary font-mono text-[11px]">{status}</span>
                  <span className="text-content-secondary font-mono">
                    {count} records ({pct}%)
                  </span>
                </div>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isHealthy
                        ? "bg-status-healthy"
                        : isWarning
                        ? "bg-status-warning"
                        : isCritical
                        ? "bg-status-critical"
                        : "bg-primary"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
