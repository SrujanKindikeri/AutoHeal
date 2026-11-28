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
import { fetchApplicationLatencyTrends } from "@/lib/prometheus/client";
import { ApplicationLatencyPoint } from "@/lib/prometheus/types";
import { Activity, Clock, RefreshCw, AlertCircle, TrendingUp } from "lucide-react";

interface ApplicationResponseTimeChartProps {
  connected: boolean;
  refreshTrigger: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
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
          {payload.map((entry, index) => (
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
                {entry.value !== null && entry.value !== undefined ? `${entry.value} ms` : "--"}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 pt-1.5 border-t border-border-subtle text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
          Live Blackbox HTTP Probe Telemetry
        </div>
      </div>
    );
  }
  return null;
}

export function ApplicationResponseTimeChart({
  connected,
  refreshTrigger,
}: ApplicationResponseTimeChartProps) {
  const [range, setRange] = useState<"30m" | "60m" | "6h">("60m");
  const [data, setData] = useState<ApplicationLatencyPoint[] | null>(null);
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

    fetchApplicationLatencyTrends(range)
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
        setError(err instanceof Error ? err.message : "Failed to load latency trend");
      })
      .finally(() => {
        if (isSubscribed) setLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [connected, range, refreshTrigger]);

  // Compute stats across data points
  const frontendValues = (data || []).map((d) => d.frontendMs).filter((v): v is number => v !== null);
  const backendValues = (data || []).map((d) => d.backendMs).filter((v): v is number => v !== null);

  const frontendAvg = frontendValues.length > 0 ? Math.round((frontendValues.reduce((a, b) => a + b, 0) / frontendValues.length) * 10) / 10 : null;
  const backendAvg = backendValues.length > 0 ? Math.round((backendValues.reduce((a, b) => a + b, 0) / backendValues.length) * 10) / 10 : null;

  const frontendMax = frontendValues.length > 0 ? Math.max(...frontendValues) : null;
  const backendMax = backendValues.length > 0 ? Math.max(...backendValues) : null;

  const latestFrontend = data && data.length > 0 ? data[data.length - 1]?.frontendMs : null;
  const latestBackend = data && data.length > 0 ? data[data.length - 1]?.backendMs : null;

  return (
    <GlassCard className="p-5 md:p-6 space-y-5">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Synthetic Response Time Telemetry (ms)
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${
                connected
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                  : "bg-surface-subtle text-content-muted border-border"
              }`}
            >
              {connected ? "LIVE · PROBE_DURATION_SECONDS" : "DISCONNECTED"}
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-1">
            Real-time HTTP roundtrip duration comparing MovieFlow Frontend (:3000) and Django Backend (:8000).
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

      {/* Latency Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-2.5 rounded-xl bg-surface-subtle/70 border border-border-subtle text-xs">
        <div className="flex items-center justify-between px-2">
          <span className="text-content-secondary">Frontend Current</span>
          <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
            {latestFrontend !== null ? `${latestFrontend} ms` : "--"}
          </span>
        </div>

        <div className="flex items-center justify-between px-2 sm:border-l border-border-subtle">
          <span className="text-content-secondary">Frontend Avg / Max</span>
          <span className="font-mono font-bold text-content-primary">
            {frontendAvg !== null ? `${frontendAvg}ms / ${frontendMax}ms` : "--"}
          </span>
        </div>

        <div className="flex items-center justify-between px-2 sm:border-l border-border-subtle">
          <span className="text-content-secondary">Backend Current</span>
          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
            {latestBackend !== null ? `${latestBackend} ms` : "--"}
          </span>
        </div>

        <div className="flex items-center justify-between px-2 sm:border-l border-border-subtle">
          <span className="text-content-secondary">Backend Avg / Max</span>
          <span className="font-mono font-bold text-content-primary">
            {backendAvg !== null ? `${backendAvg}ms / ${backendMax}ms` : "--"}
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
              Unable to poll Blackbox probe range metrics from http://localhost:9090.
            </p>
          </div>
        ) : loading && !data ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-content-muted">
            <RefreshCw className="w-4 h-4 animate-spin text-primary mr-2" />
            Querying probe_duration_seconds range for {range}...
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
            <h4 className="text-sm font-medium">Awaiting Probe Samples</h4>
            <p className="text-xs">
              Blackbox Exporter is actively probing endpoints. Latency trend curve will populate over time.
            </p>
          </div>
        ) : isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
                tickFormatter={(val) => `${val}ms`}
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
                dataKey="frontendMs"
                name="Frontend (:3000/api/health)"
                stroke="#14B8A6"
                strokeWidth={2.5}
                dot={{ r: 2, fill: "#14B8A6" }}
                activeDot={{ r: 5, stroke: "#14B8A6", strokeWidth: 2 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="backendMs"
                name="Backend (:8000/api/core/health/)"
                stroke="#6366F1"
                strokeWidth={2.5}
                dot={{ r: 2, fill: "#6366F1" }}
                activeDot={{ r: 5, stroke: "#6366F1", strokeWidth: 2 }}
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
        <span>Zero simulated data is generated; metrics reflect exact Blackbox probe measurements</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          Source: probe_duration_seconds
        </span>
      </div>
    </GlassCard>
  );
}
