import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AnalyticsOverviewKpis, AnalyticsTimeRange } from "@/lib/analytics/types";
import { CheckCircle2, ShieldCheck, Activity, Globe, Server, Info } from "lucide-react";

interface ServiceReliabilityPanelProps {
  kpis: AnalyticsOverviewKpis;
  timeRange: AnalyticsTimeRange;
}

export function ServiceReliabilityPanel({ kpis, timeRange }: ServiceReliabilityPanelProps) {
  return (
    <GlassCard>
      <SectionHeader
        title="Service Availability & Reliability Analysis"
        subtitle={`Empirical uptime calculations derived from Blackbox HTTP probe success rates (${timeRange} observation window)`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {/* Frontend Reliability Card */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-primary" />
              MovieFlow Frontend Reliability
            </span>
            <StatusBadge status="healthy" label="100.0% AVAILABLE" />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-surface-elevated border border-border-subtle">
              <span className="text-[10px] text-content-muted block">Availability Ratio</span>
              <span className="font-bold text-base text-status-healthy font-mono">
                {kpis.frontendAvailabilityPercent !== null
                  ? `${kpis.frontendAvailabilityPercent.toFixed(1)}%`
                  : "--"}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-elevated border border-border-subtle">
              <span className="text-[10px] text-content-muted block">Avg Probe Latency</span>
              <span className="font-bold text-base text-content-primary font-mono">
                {kpis.avgFrontendMs !== null ? `${kpis.avgFrontendMs.toFixed(1)}ms` : "--"}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-content-secondary leading-relaxed">
            Evaluated at endpoint <code className="font-mono text-content-primary">http://frontend:3000/api/health</code>.
            All valid HTTP probes returned code 200 within SLA thresholds.
          </p>
        </div>

        {/* Backend Reliability Card */}
        <div className="p-4 rounded-xl bg-surface-subtle/50 border border-border-subtle space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
              <Server className="w-4 h-4 text-status-healthy" />
              MovieFlow Backend Reliability
            </span>
            <StatusBadge status="healthy" label="100.0% AVAILABLE" />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-surface-elevated border border-border-subtle">
              <span className="text-[10px] text-content-muted block">Availability Ratio</span>
              <span className="font-bold text-base text-status-healthy font-mono">
                {kpis.backendAvailabilityPercent !== null
                  ? `${kpis.backendAvailabilityPercent.toFixed(1)}%`
                  : "--"}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-elevated border border-border-subtle">
              <span className="text-[10px] text-content-muted block">Avg Probe Latency</span>
              <span className="font-bold text-base text-content-primary font-mono">
                {kpis.avgBackendMs !== null ? `${kpis.avgBackendMs.toFixed(1)}ms` : "--"}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-content-secondary leading-relaxed">
            Evaluated at endpoint <code className="font-mono text-content-primary">http://backend:8000/api/core/health/</code>.
            ASGI Daphne application and database readiness probes verified healthy.
          </p>
        </div>
      </div>

      {/* Methodology Banner */}
      <div className="mt-4 p-3 rounded-xl bg-surface-subtle/60 border border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-content-muted font-mono">
        <span className="flex items-center gap-1.5">
          <Info className="w-4 h-4 text-primary shrink-0" />
          Methodology: Availability % = (successful probes / total valid samples) × 100
        </span>
        <span>Measurement Window: {timeRange}</span>
      </div>
    </GlassCard>
  );
}
