"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrometheusTarget } from "@/lib/prometheus/types";
import { Target, CheckCircle2, XCircle, AlertCircle, Clock, ExternalLink } from "lucide-react";

interface MonitoringTargetTableProps {
  targets: PrometheusTarget[];
  connected: boolean;
  loading: boolean;
}

export function MonitoringTargetTable({
  targets,
  connected,
  loading,
}: MonitoringTargetTableProps) {
  const [filter, setFilter] = useState<"all" | "up" | "down">("all");

  const filtered = targets.filter((t) => {
    if (filter === "up") return t.health === "up";
    if (filter === "down") return t.health !== "up";
    return true;
  });

  const upCount = targets.filter((t) => t.health === "up").length;
  const downCount = targets.filter((t) => t.health !== "up").length;

  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header with Title and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Prometheus Scrape Target Matrix
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${
                connected
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                  : "bg-surface-subtle text-content-muted border-border"
              }`}
            >
              {connected ? `${targets.length} LIVE TARGETS` : "TARGETS OFFLINE"}
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Real-time scrape pool status, response latency, and error states directly from Prometheus API.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto p-1 rounded-apple-pill bg-surface-subtle border border-border">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 text-xs font-medium rounded-apple-pill transition-all ${
              filter === "all"
                ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            All ({targets.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("up")}
            className={`px-2.5 py-1 text-xs font-medium rounded-apple-pill transition-all ${
              filter === "up"
                ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            UP ({upCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("down")}
            className={`px-2.5 py-1 text-xs font-medium rounded-apple-pill transition-all ${
              filter === "down"
                ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            DOWN ({downCount})
          </button>
        </div>
      </div>

      {/* Target Table */}
      {!connected ? (
        <div className="p-8 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-content-muted mx-auto" />
          <h4 className="text-sm font-semibold text-content-primary">Targets Unavailable</h4>
          <p className="text-xs text-content-muted max-w-md mx-auto">
            Unable to poll scrape targets because the Prometheus server at http://localhost:9090 is disconnected.
          </p>
        </div>
      ) : loading && targets.length === 0 ? (
        <div className="p-8 text-center text-xs text-content-muted">
          Loading scrape target matrix...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-6 text-center text-xs text-content-muted">
          No scrape targets match the selected filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-content-muted uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Job / Pool</th>
                <th className="py-2.5 px-3">Instance / Endpoint</th>
                <th className="py-2.5 px-3">Last Scrape</th>
                <th className="py-2.5 px-3">Scrape Duration</th>
                <th className="py-2.5 px-3">Diagnostic / Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filtered.map((target, idx) => {
                const isUp = target.health === "up";
                const lastScrapeTime = target.lastScrape
                  ? new Date(target.lastScrape).toLocaleTimeString()
                  : "--";
                const durationMs = target.lastScrapeDuration
                  ? `${Math.round(target.lastScrapeDuration * 1000)}ms`
                  : "<1ms";

                return (
                  <tr
                    key={idx}
                    className="hover:bg-surface-subtle/50 transition-colors"
                  >
                    {/* Status */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isUp
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isUp ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        {isUp ? "UP" : "DOWN"}
                      </span>
                    </td>

                    {/* Job / Pool */}
                    <td className="py-3 px-3">
                      <span className="font-semibold text-content-primary">
                        {target.scrapePool || target.labels?.job || "unknown"}
                      </span>
                      <span className="block text-[10px] text-content-muted">
                        interval: {target.scrapeInterval || "15s"}
                      </span>
                    </td>

                    {/* Instance */}
                    <td className="py-3 px-3 font-mono text-[11px] text-content-secondary">
                      <div className="max-w-[240px] truncate" title={target.scrapeUrl}>
                        {target.labels?.instance || target.scrapeUrl}
                      </div>
                    </td>

                    {/* Last Scrape */}
                    <td className="py-3 px-3 text-content-muted font-mono">
                      {lastScrapeTime}
                    </td>

                    {/* Duration */}
                    <td className="py-3 px-3 font-mono font-medium text-content-primary">
                      {durationMs}
                    </td>

                    {/* Error / Diagnostic */}
                    <td className="py-3 px-3">
                      {target.lastError ? (
                        <span
                          className="text-[10px] text-rose-600 dark:text-rose-400 font-mono block max-w-xs truncate"
                          title={target.lastError}
                        >
                          {target.lastError}
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          OK (200)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Target discovery via /api/v1/targets (Live Prometheus API)</span>
        <span className="font-medium text-primary">
          Dynamic count: {targets.length} targets configured
        </span>
      </div>
    </GlassCard>
  );
}
