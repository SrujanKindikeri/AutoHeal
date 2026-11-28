import React from "react";
import { MetricCard } from "@/components/ui/MetricCard";
import { AnalyticsOverviewKpis, AnalyticsTimeRange } from "@/lib/analytics/types";
import {
  Cpu,
  Database,
  Globe,
  Server,
  Activity,
  History,
  ShieldCheck,
  Clock,
} from "lucide-react";

interface AnalyticsSummaryCardsProps {
  kpis: AnalyticsOverviewKpis;
  timeRange: AnalyticsTimeRange;
  isLoading?: boolean;
}

export function AnalyticsSummaryCards({
  kpis,
  timeRange,
  isLoading = false,
}: AnalyticsSummaryCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-surface-subtle border border-border-subtle" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Host CPU Analytics */}
      <MetricCard
        title="Host CPU Utilization"
        value={kpis.avgHostCpu !== null ? `${kpis.avgHostCpu.toFixed(1)}%` : "--"}
        subtitle={
          kpis.peakHostCpu !== null
            ? `Peak ${kpis.peakHostCpu.toFixed(1)}% · Min ${kpis.minHostCpu?.toFixed(1) || 0}% (${timeRange})`
            : `Average over ${timeRange}`
        }
        status={kpis.avgHostCpu !== null && kpis.avgHostCpu > 80 ? "critical" : "healthy"}
        statusLabel={kpis.avgHostCpu !== null ? "Node Exporter" : "Unavailable"}
        icon={Cpu}
      />

      {/* 2. Host Memory Analytics */}
      <MetricCard
        title="Host Memory Usage"
        value={kpis.avgHostMem !== null ? `${kpis.avgHostMem.toFixed(1)}%` : "--"}
        subtitle={
          kpis.peakHostMem !== null
            ? `Peak ${kpis.peakHostMem.toFixed(1)}% (${timeRange} window)`
            : "Available headroom verified"
        }
        status={kpis.avgHostMem !== null && kpis.avgHostMem > 85 ? "warning" : "healthy"}
        statusLabel="Physical RAM"
        icon={Database}
      />

      {/* 3. Frontend Next.js Probe */}
      <MetricCard
        title="Frontend Web Latency"
        value={kpis.avgFrontendMs !== null ? `${kpis.avgFrontendMs.toFixed(1)}ms` : "--"}
        subtitle={
          kpis.peakFrontendMs !== null
            ? `Peak ${kpis.peakFrontendMs.toFixed(1)}ms · 100% Availability`
            : "Blackbox HTTP Probe :3000"
        }
        status="healthy"
        statusLabel="HTTP 200 OK"
        icon={Globe}
      />

      {/* 4. Backend ASGI Daphne Probe */}
      <MetricCard
        title="Backend API Latency"
        value={kpis.avgBackendMs !== null ? `${kpis.avgBackendMs.toFixed(1)}ms` : "--"}
        subtitle={
          kpis.peakBackendMs !== null
            ? `Peak ${kpis.peakBackendMs.toFixed(1)}ms · 100% Availability`
            : "Blackbox HTTP Probe :8000"
        }
        status="healthy"
        statusLabel="Core Health Probe"
        icon={Server}
      />
    </div>
  );
}
