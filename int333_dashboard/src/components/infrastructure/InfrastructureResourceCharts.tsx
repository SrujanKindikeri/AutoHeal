"use client";

import React, { useState, useEffect } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { fetchLiveResourceTrends } from "@/lib/prometheus/client";
import { TimeSeriesPoint } from "@/lib/prometheus/types";
import { Activity, Clock, Cpu, HardDrive, Layers, Database, RefreshCw, AlertCircle } from "lucide-react";

interface InfrastructureResourceChartsProps {
  connected: boolean;
  refreshTrigger: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    unit?: string;
  }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-border/80 bg-surface/95 p-3 shadow-apple-card backdrop-blur-xl text-xs">
        <div className="flex items-center gap-1.5 pb-2 border-b border-border-subtle text-content-muted font-medium">
          <Clock className="w-3 h-3 text-primary" />
          <span>Timestamp: <strong className="text-content-primary">{label}</strong></span>
        </div>
        <div className="pt-2 space-y-1.5">
          {payload.map((entry, index) => {
            const isMemGb = entry.name.toLowerCase().includes("memory (gb)");
            const formattedVal =
              entry.value !== null && entry.value !== undefined
                ? isMemGb
                  ? `${entry.value} GB`
                  : `${entry.value}%`
                : "--";

            return (
              <div key={`tooltip-${index}`} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-content-secondary capitalize">
                    {entry.name}
                  </span>
                </div>
                <span className="font-mono font-semibold text-content-primary">
                  {formattedVal}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-2 pt-1.5 border-t border-border-subtle text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
          Live Prometheus TSDB Range Result
        </div>
      </div>
    );
  }
  return null;
}

export function InfrastructureResourceCharts({
  connected,
  refreshTrigger,
}: InfrastructureResourceChartsProps) {
  const [range, setRange] = useState<"30m" | "60m" | "6h">("60m");
  const [data, setData] = useState<TimeSeriesPoint[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!connected) {
      setData(null);
      return;
    }

    let isSubscribed = true;
    setLoading(true);
    setError(null);

    fetchLiveResourceTrends(range)
      .then((points) => {
        if (!isSubscribed) return;
        if (points && points.length > 0) {
          setData(points);
        } else {
          setData(null);
        }
      })
      .catch((err) => {
        if (!isSubscribed) return;
        setError(err instanceof Error ? err.message : "Failed to load Prometheus metrics");
      })
      .finally(() => {
        if (isSubscribed) setLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [connected, range, refreshTrigger]);

  const latest = data && data.length > 0 ? data[data.length - 1] : null;

  return (
    <GlassCard className="p-5 md:p-6 space-y-5">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Infrastructure Resource Trends
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${
                connected
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                  : "bg-surface-subtle text-content-muted border-border"
              }`}
            >
              {connected ? "LIVE · PROMETHEUS QUERY_RANGE" : "DISCONNECTED"}
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-1">
            Host CPU, Host RAM, Container CPU, and Container Memory tracked over rolling time windows.
          </p>
        </div>

        {/* Time Window Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-content-muted hidden md:inline">
            Window:
          </span>
          <div className="inline-flex p-1 rounded-apple-pill bg-surface-subtle border border-border">
            {(["30m", "60m", "6h"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs font-medium rounded-apple-pill transition-all ${
                  range === r
                    ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                    : "text-content-secondary hover:text-content-primary"
                }`}
              >
                {r === "30m" ? "30 Minutes" : r === "60m" ? "1 Hour" : "6 Hours"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Telemetry Pill Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-xl bg-surface-subtle/70 border border-border-subtle text-xs">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <Cpu className="w-3.5 h-3.5 text-blue-500" />
            <span className="font-medium">Host CPU</span>
          </div>
          <span className="font-mono font-bold text-content-primary">
            {connected && latest?.cpu !== null && latest?.cpu !== undefined
              ? `${latest.cpu}%`
              : "--"}
          </span>
        </div>

        <div className="flex items-center justify-between px-2 sm:border-l border-border-subtle">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <HardDrive className="w-3.5 h-3.5 text-purple-500" />
            <span className="font-medium">Host RAM</span>
          </div>
          <span className="font-mono font-bold text-content-primary">
            {connected && latest?.memory !== null && latest?.memory !== undefined
              ? `${latest.memory}%`
              : "--"}
          </span>
        </div>

        <div className="flex items-center justify-between px-2 sm:border-l border-border-subtle">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <Layers className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-medium">Container CPU</span>
          </div>
          <span className="font-mono font-bold text-content-primary">
            {connected && latest?.containers !== null && latest?.containers !== undefined
              ? `${latest.containers}%`
              : "--"}
          </span>
        </div>

        <div className="flex items-center justify-between px-2 sm:border-l border-border-subtle">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <Database className="w-3.5 h-3.5 text-emerald-500" />
            <span className="font-medium">Container RAM</span>
          </div>
          <span className="font-mono font-bold text-content-primary">
            {connected && latest?.containerMemory !== null && latest?.containerMemory !== undefined
              ? `${latest.containerMemory} GB`
              : "--"}
          </span>
        </div>
      </div>

      {/* Chart Area */}
      <div className="w-full h-72 sm:h-80">
        {!connected ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 border border-dashed border-border rounded-xl text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-content-muted" />
            <h4 className="text-sm font-semibold text-content-primary">Prometheus Disconnected</h4>
            <p className="text-xs text-content-muted max-w-sm">
              No live telemetry curves can be rendered while Prometheus on http://localhost:9090 is unreachable.
            </p>
          </div>
        ) : loading && !data ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-content-muted">
            <RefreshCw className="w-4 h-4 animate-spin text-primary mr-2" />
            Fetching Prometheus query_range telemetry for {range}...
          </div>
        ) : error ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 border border-rose-500/20 bg-rose-500/5 rounded-xl text-center space-y-1">
            <AlertCircle className="w-6 h-6 text-rose-500" />
            <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Query Failed</h4>
            <p className="text-xs text-content-muted">{error}</p>
          </div>
        ) : !data || data.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 border border-dashed border-border rounded-xl text-center space-y-1 text-content-muted">
            <Activity className="w-6 h-6 text-content-muted" />
            <h4 className="text-sm font-medium">Awaiting Range Samples</h4>
            <p className="text-xs">
              Prometheus is actively scraping and recording time-series. Curves will render across intervals.
            </p>
          </div>
        ) : isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                opacity={0.6}
              />
              <XAxis
                dataKey="time"
                stroke="var(--text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                dy={6}
              />
              <YAxis
                stroke="var(--text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                domain={[0, 100]}
                tickFormatter={(val) => `${val}%`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                wrapperStyle={{
                  paddingTop: "12px",
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                }}
              />
              <Line
                type="monotone"
                dataKey="cpu"
                name="Host CPU Utilization"
                stroke="#0071E3"
                strokeWidth={2.5}
                dot={{ r: 2, fill: "#0071E3" }}
                activeDot={{ r: 5, stroke: "#0071E3", strokeWidth: 2 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="memory"
                name="Host Memory Utilization"
                stroke="#AF52DE"
                strokeWidth={2.5}
                dot={{ r: 2, fill: "#AF52DE" }}
                activeDot={{ r: 5, stroke: "#AF52DE", strokeWidth: 2 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="containers"
                name="Container CPU Load"
                stroke="#FF9500"
                strokeWidth={2}
                strokeDasharray="4 2"
                dot={{ r: 2, fill: "#FF9500" }}
                activeDot={{ r: 5, stroke: "#FF9500", strokeWidth: 2 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-content-muted">
            Initializing chart renderer...
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>No simulated data is blended into live telemetry charts</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          Source: LIVE PROMETHEUS
        </span>
      </div>
    </GlassCard>
  );
}
