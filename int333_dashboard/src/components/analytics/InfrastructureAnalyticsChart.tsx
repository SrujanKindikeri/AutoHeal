"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TimeSeriesPoint } from "@/lib/prometheus/types";
import { AnalyticsTimeRange } from "@/lib/analytics/types";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Cpu, Database, Activity } from "lucide-react";

interface InfrastructureAnalyticsChartProps {
  data: TimeSeriesPoint[];
  timeRange: AnalyticsTimeRange;
  isLoading?: boolean;
}

export function InfrastructureAnalyticsChart({
  data,
  timeRange,
  isLoading = false,
}: InfrastructureAnalyticsChartProps) {
  if (isLoading) {
    return (
      <GlassCard className="h-96 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-2">
          <Activity className="w-6 h-6 text-primary animate-spin" />
          <span className="text-xs text-content-muted">Loading telemetry time-series...</span>
        </div>
      </GlassCard>
    );
  }

  if (data.length === 0) {
    return (
      <GlassCard className="h-96 flex items-center justify-center text-center p-8 text-xs text-content-muted">
        No resource time-series data available for the selected {timeRange} window.
      </GlassCard>
    );
  }

  return (
    <GlassCard>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <SectionHeader
          title="Infrastructure Resource Utilization Analytics"
          subtitle={`Host CPU and physical memory consumption trendlines (${timeRange} evaluation window)`}
        />

        <div className="flex items-center gap-2 text-xs font-mono self-start sm:self-auto">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle text-primary border border-border-subtle">
            <Cpu className="w-3.5 h-3.5" />
            CPU %
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle text-status-warning border border-border-subtle">
            <Database className="w-3.5 h-3.5" />
            Memory %
          </span>
        </div>
      </div>

      <div className="h-80 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="memGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--status-warning))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--status-warning))" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <XAxis
              dataKey="time"
              stroke="hsl(var(--content-muted))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[0, 100]}
              stroke="hsl(var(--content-muted))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit="%"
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
                            ? `${Number(p.value).toFixed(1)}%`
                            : "N/A"}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey="cpu"
              name="Host CPU"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#cpuGradient)"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="memory"
              name="Host Memory"
              stroke="hsl(var(--status-warning))"
              strokeWidth={2}
              fill="url(#memGradient)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
