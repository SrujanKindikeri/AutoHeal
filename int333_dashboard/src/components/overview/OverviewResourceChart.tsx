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
import {
  SIMULATED_RESOURCE_DATA,
  TimeRange,
  MetricPoint,
} from "@/lib/overview-data";
import { fetchLiveResourceTrends } from "@/lib/prometheus/client";
import { TimeSeriesPoint } from "@/lib/prometheus/types";
import { Activity, Clock, Cpu, HardDrive, Layers, RefreshCw, AlertCircle, Radio } from "lucide-react";

interface OverviewResourceChartProps {
  isPrometheusLive?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  label?: string;
  isLive?: boolean;
}

function CustomTooltip({ active, payload, label, isLive }: CustomTooltipProps) {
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
                {entry.value !== null && entry.value !== undefined ? `${entry.value}%` : "--"}
              </span>
            </div>
          ))}
        </div>
        <div
          className={`mt-2 pt-1.5 border-t border-border-subtle text-[10px] font-semibold ${
            isLive ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
          }`}
        >
          {isLive ? "Live Prometheus TSDB Result" : "Simulated Sample Data · INT333"}
        </div>
      </div>
    );
  }
  return null;
}

export function OverviewResourceChart({ isPrometheusLive = false }: OverviewResourceChartProps) {
  const [selectedRange, setSelectedRange] = useState<TimeRange>("60m");
  const [dataMode, setDataMode] = useState<"live" | "simulated">(isPrometheusLive ? "live" : "simulated");
  const [liveData, setLiveData] = useState<TimeSeriesPoint[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Update mode when live connection status changes
  useEffect(() => {
    if (isPrometheusLive) {
      setDataMode("live");
    } else {
      setDataMode("simulated");
    }
  }, [isPrometheusLive]);

  // Fetch live range data when in live mode
  useEffect(() => {
    if (dataMode !== "live") return;

    let isSubscribed = true;
    setLoading(true);
    setError(null);

    fetchLiveResourceTrends(selectedRange)
      .then((points) => {
        if (!isSubscribed) return;
        if (points && points.length > 0) {
          setLiveData(points);
        } else {
          setLiveData(null);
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
  }, [dataMode, selectedRange]);

  const simulatedChartData: MetricPoint[] = SIMULATED_RESOURCE_DATA[selectedRange];
  const chartPoints: TimeSeriesPoint[] =
    dataMode === "live"
      ? (liveData || [])
      : simulatedChartData.map((d) => ({
          timestamp: 0,
          time: d.time,
          cpu: d.cpu,
          memory: d.memory,
          containers: d.containers,
        }));

  const latestLive = liveData && liveData.length > 0 ? liveData[liveData.length - 1] : null;
  const latestSim = simulatedChartData[simulatedChartData.length - 1];

  const currentCpu =
    dataMode === "live"
      ? latestLive?.cpu !== null && latestLive?.cpu !== undefined
        ? `${latestLive.cpu}%`
        : "--"
      : `${latestSim.cpu}%`;

  const currentMemory =
    dataMode === "live"
      ? latestLive?.memory !== null && latestLive?.memory !== undefined
        ? `${latestLive.memory}%`
        : "--"
      : `${latestSim.memory}%`;

  const currentContainer =
    dataMode === "live"
      ? latestLive?.containers !== null && latestLive?.containers !== undefined
        ? `${latestLive.containers}%`
        : "--"
      : `${latestSim.containers}%`;

  return (
    <GlassCard className="p-5 md:p-6 space-y-5">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Infrastructure Resource Trends
            </h3>
            {dataMode === "live" ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                LIVE · PROMETHEUS
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                SIMULATED DATA
              </span>
            )}
          </div>
          <p className="text-xs text-content-secondary mt-1">
            {dataMode === "live"
              ? "Live time-series queried via Prometheus query_range endpoint from Node Exporter and cAdvisor."
              : "Simulated CPU, memory, and container runtime utilization. Demonstrates UI telemetry curves."}
          </p>
        </div>

        {/* Source Mode Toggle & Time Window Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Data Source Switcher */}
          <div className="inline-flex p-1 rounded-apple-pill bg-surface-subtle border border-border text-xs">
            <button
              type="button"
              onClick={() => setDataMode("live")}
              className={`px-3 py-1 font-medium rounded-apple-pill transition-all ${
                dataMode === "live"
                  ? "bg-surface text-emerald-600 dark:text-emerald-400 shadow-apple-subtle font-bold"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              Live TSDB
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulated")}
              className={`px-3 py-1 font-medium rounded-apple-pill transition-all ${
                dataMode === "simulated"
                  ? "bg-surface text-amber-600 dark:text-amber-400 shadow-apple-subtle font-bold"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              Simulated
            </button>
          </div>

          {/* Time Window */}
          <div className="inline-flex p-1 rounded-apple-pill bg-surface-subtle border border-border">
            {(["30m", "60m", "6h"] as TimeRange[]).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setSelectedRange(range)}
                className={`px-3 py-1 text-xs font-medium rounded-apple-pill transition-all ${
                  selectedRange === range
                    ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                    : "text-content-secondary hover:text-content-primary"
                }`}
                aria-label={`Select time range ${range}`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Telemetry Pill Bar */}
      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-surface-subtle/70 border border-border-subtle text-xs">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <Cpu className="w-3.5 h-3.5 text-blue-500" />
            <span className="font-medium">
              Host CPU ({dataMode === "live" ? "Live" : "Simulated"})
            </span>
          </div>
          <span className="font-mono font-bold text-content-primary">{currentCpu}</span>
        </div>

        <div className="flex items-center justify-between px-2 border-x border-border-subtle">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <HardDrive className="w-3.5 h-3.5 text-purple-500" />
            <span className="font-medium">
              Host Memory ({dataMode === "live" ? "Live" : "Simulated"})
            </span>
          </div>
          <span className="font-mono font-bold text-content-primary">{currentMemory}</span>
        </div>

        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5 text-content-secondary">
            <Layers className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-medium">Container Load</span>
          </div>
          <span className="font-mono font-bold text-content-primary">{currentContainer}</span>
        </div>
      </div>

      {/* Chart Area */}
      <div className="w-full h-72 sm:h-80">
        {dataMode === "live" && !isPrometheusLive ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 border border-dashed border-border rounded-xl text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-rose-500" />
            <h4 className="text-sm font-semibold text-content-primary">Prometheus Disconnected</h4>
            <p className="text-xs text-content-muted max-w-sm">
              Live metrics unavailable from http://localhost:9090. You can switch to Simulated view.
            </p>
            <button
              type="button"
              onClick={() => setDataMode("simulated")}
              className="px-3 py-1.5 rounded-apple-pill bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold"
            >
              View Simulated Baseline
            </button>
          </div>
        ) : dataMode === "live" && loading && !liveData ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-content-muted">
            <RefreshCw className="w-4 h-4 animate-spin text-primary mr-2" />
            Querying Prometheus query_range API...
          </div>
        ) : isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartPoints || []}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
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
              <Tooltip content={<CustomTooltip isLive={dataMode === "live"} />} />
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
                name="CPU Utilization"
                stroke="#0071E3"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#0071E3" }}
                activeDot={{ r: 5, stroke: "#0071E3", strokeWidth: 2 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="memory"
                name="Memory Utilization"
                stroke="#AF52DE"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#AF52DE" }}
                activeDot={{ r: 5, stroke: "#AF52DE", strokeWidth: 2 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="containers"
                name="Container Load"
                stroke="#FF9500"
                strokeWidth={2}
                strokeDasharray="4 2"
                dot={{ r: 3, fill: "#FF9500" }}
                activeDot={{ r: 5, stroke: "#FF9500", strokeWidth: 2 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-content-muted">
            <Activity className="w-4 h-4 animate-spin text-primary mr-2" />
            Initializing chart renderer...
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>
          {dataMode === "live"
            ? "Prometheus TSDB query_range • 15s-2m resolution"
            : "Simulated rolling telemetry window • 2m-20m resolution"}
        </span>
        <span
          className={`font-semibold ${
            dataMode === "live"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-amber-600 dark:text-amber-400"
          }`}
        >
          {dataMode === "live" ? "Live Prometheus Data Source" : "Demo Data Baseline"}
        </span>
      </div>
    </GlassCard>
  );
}
