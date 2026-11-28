import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AnalyticsInsightItem } from "@/lib/analytics/types";
import { Sparkles, CheckCircle2, AlertTriangle, Info, ShieldAlert } from "lucide-react";

interface AnalyticsInsightsPanelProps {
  insights: AnalyticsInsightItem[];
}

export function AnalyticsInsightsPanel({ insights }: AnalyticsInsightsPanelProps) {
  const getSeverityIcon = (severity: AnalyticsInsightItem["severity"]) => {
    switch (severity) {
      case "healthy":
        return <CheckCircle2 className="w-4 h-4 text-status-healthy shrink-0" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-status-warning shrink-0" />;
      case "critical":
        return <ShieldAlert className="w-4 h-4 text-status-critical shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-status-info shrink-0" />;
    }
  };

  return (
    <GlassCard>
      <SectionHeader
        title="Data-Driven Operational Insights"
        subtitle="Objective findings derived strictly from measured Prometheus metrics, Blackbox probes, and AutoHeal audit traces"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {insights.map((item) => (
          <div
            key={item.id}
            className="p-3.5 rounded-xl bg-surface-subtle/50 border border-border-subtle flex items-start gap-3 transition-all hover:bg-surface-elevated/70"
          >
            <div className="mt-0.5">{getSeverityIcon(item.severity)}</div>

            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-content-primary">{item.title}</span>
                <StatusBadge status={item.severity} label={item.category.toUpperCase()} />
              </div>

              <p className="text-xs text-content-secondary leading-relaxed">
                {item.observation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border-subtle/50 text-[10px] text-content-muted font-mono">
                <span>Metric: {item.metricName}</span>
                <span>Source: {item.source}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
