import React from "react";
import { MetricCard } from "@/components/ui/MetricCard";
import { IncidentSummaryStats } from "@/lib/incidents/types";
import {
  ShieldAlert,
  AlertCircle,
  CheckCircle,
  History,
  Layers,
  Activity,
  Flame,
} from "lucide-react";

interface IncidentSummaryCardsProps {
  summary: IncidentSummaryStats;
  isLoading?: boolean;
}

export function IncidentSummaryCards({
  summary,
  isLoading = false,
}: IncidentSummaryCardsProps) {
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
      {/* 1. Total Recorded Incidents */}
      <MetricCard
        title="Recorded Incidents"
        value={summary.totalIncidents.toString()}
        subtitle="Persistent SQLite entries"
        status={summary.firingIncidents > 0 ? "critical" : "healthy"}
        statusLabel="AutoHeal Store"
        icon={ShieldAlert}
      />

      {/* 2. Active Firing Incidents */}
      <MetricCard
        title="Active Firing Incidents"
        value={summary.firingIncidents.toString()}
        subtitle={`${summary.resolvedIncidents} resolved / remediated`}
        status={summary.firingIncidents > 0 ? "critical" : "healthy"}
        statusLabel={summary.firingIncidents > 0 ? "Firing State" : "All Cleared"}
        icon={Flame}
      />

      {/* 3. Critical Severity Incidents */}
      <MetricCard
        title="Critical Incidents"
        value={summary.criticalIncidents.toString()}
        subtitle={`${summary.warningIncidents} warning incidents`}
        status={summary.criticalIncidents > 0 ? "critical" : "info"}
        statusLabel={summary.criticalIncidents > 0 ? "Availability Failures" : "Nominal"}
        icon={AlertCircle}
      />

      {/* 4. Correlated Recovery Log Records */}
      <MetricCard
        title="Recovery Log Records"
        value={summary.totalRecoveryRecords.toString()}
        subtitle={`${summary.simulatedRecoveries} simulated, ${summary.skippedCooldownCount} cooldown skips`}
        status="info"
        statusLabel="Execution Traces"
        icon={History}
      />
    </div>
  );
}
