"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ApplicationLatencyPoint } from "@/lib/prometheus/types";
import { AnalyticsTimeRange } from "@/lib/analytics/types";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import { Globe, Server, Activity } from "lucide-react";

interface ApplicationPerformanceComparisonChartProps {
  data: ApplicationLatencyPoint[];
  timeRange: AnalyticsTimeRange;
  isLoading?: boolean;
}

export function ApplicationPerformanceComparisonChart({
  data,
  timeRange,
  isLoading = false,
}: ApplicationPerformanceComparisonChartProps) {
  if (isLoading) {
    return (
      <GlassCard className="h-96 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-2">
          <Activity className="w-6 h-6 text-primary animate-spin" />
          <span className="text-xs text-content-muted">Loading latency time-series...</span>
        </div>
      </GlassCard>
    );
  }

  if (data.length === 0) {
    return (
      <GlassCard className="h-96 flex items-center justify-center text-center p-8 text-xs text-content-muted">
        No application probe latency samples available for the selected {timeRange} window.
      </GlassCard>
    );
  }

  return (
    <GlassCard>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <SectionHeader
          title="MovieFlow Frontend vs Backend Probe Response Time"
          subtitle={`Blackbox HTTP health check response times in milliseconds (:3000 vs :8000)`}
        />

        <div className="flex items-center gap-2 text-xs font-mono self-start sm:self-auto">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle text-primary border border-border-subtle">
            <Globe className="w-3.5 h-3.5" />
            Frontend Next.js (ms)
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle text-status-healthy border border-border-subtle">
            <Server className="w-3.5 h-3.5" />
            Backend Daphne (ms)
          </span>
        </div>
      </div>

      <div className="h-80 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <XAxis
              dataKey="time"
              stroke="hsl(var(--content-muted))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--content-muted))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit="ms"
            />

            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                return (
                  <div className="p-3 rounded-xl bg-surface-elevated/95 backdrop-blur-md border border-border-subtle shadow-xl text-xs space-y-1">
                    <span className="text-[11px] font-mono text-content-muted block mb-1">
                      Time: {label}
                    </span>
                    {payload.map((p) => (
                      <div key={p.name} className="flex items-center justify-between gap-4 font-mono">
                        <span style={{ color: p.color }} className="font-medium">
                          {p.name}:
                        </span>
                        <span className="text-content-primary font-bold">
                          {p.value !== null && p.value !== undefined
                            ? `${Number(p.value).toFixed(1)} ms`
                            : "N/A"}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />

            <Line
              type="monotone"
              dataKey="frontendMs"
              name="Frontend Web"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="backendMs"
              name="Backend API"
              stroke="hsl(var(--status-healthy))"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
