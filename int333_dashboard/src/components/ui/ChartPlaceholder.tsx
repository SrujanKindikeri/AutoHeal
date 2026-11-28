import React from "react";
import { GlassCard } from "./GlassCard";
import { EmptyState } from "./EmptyState";
import { AreaChart } from "lucide-react";

interface ChartPlaceholderProps {
  title: string;
  subtitle?: string;
  height?: string;
  className?: string;
}

export function ChartPlaceholder({
  title,
  subtitle,
  height = "h-64",
  className,
}: ChartPlaceholderProps) {
  return (
    <GlassCard className={className}>
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-content-primary">{title}</h3>
        {subtitle && (
          <p className="text-xs text-content-secondary mt-0.5">{subtitle}</p>
        )}
      </div>
      <div className={`flex items-center justify-center ${height}`}>
        <EmptyState
          icon={AreaChart}
          title="Awaiting Prometheus Integration"
          description="Live metrics and telemetry visualization will be connected in Phase 4."
          badgeText="PHASE 2 FOUNDATION"
        />
      </div>
    </GlassCard>
  );
}
