"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ApplicationSummaryData } from "@/lib/prometheus/types";
import { AppWindow, Server, ArrowRight, Zap, CheckCircle2 } from "lucide-react";

interface ApplicationComparisonPanelProps {
  summary: ApplicationSummaryData | null;
  connected: boolean;
}

export function ApplicationComparisonPanel({
  summary,
  connected,
}: ApplicationComparisonPanelProps) {
  const frontend = summary?.frontend;
  const backend = summary?.backend;

  const fLatency = frontend?.durationMs ?? null;
  const bLatency = backend?.durationMs ?? null;

  const diffMs = fLatency !== null && bLatency !== null ? Math.round(Math.abs(bLatency - fLatency) * 10) / 10 : null;

  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Frontend vs Backend Performance Comparison
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-primary-subtle text-primary border border-primary/20">
              TIER LATENCY MATRIX
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Side-by-side performance contrast between React presentation tier and Django API logic tier.
          </p>
        </div>

        <span className="text-xs font-mono text-content-muted">
          Active Comparison Matrix
        </span>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Frontend Card */}
        <div className="p-4 rounded-xl border border-border bg-surface/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                <AppWindow className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-content-primary">MovieFlow Frontend</h4>
                <span className="text-[10px] text-content-muted">Client & Rendering Tier (:3000)</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
              {fLatency !== null ? `${fLatency} ms` : "Unavailable"}
            </span>
          </div>

          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-border-subtle">
              <span className="text-content-secondary">Availability Ratio</span>
              <span className="font-mono font-bold text-content-primary">
                {frontend?.availabilityPercent ?? (frontend?.probeSuccess ? "100.0%" : "--")}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border-subtle">
              <span className="text-content-secondary">HTTP Status</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {frontend?.httpStatusCode ? `${frontend.httpStatusCode} OK` : "--"}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border-subtle">
              <span className="text-content-secondary">Server Processing Phase</span>
              <span className="font-mono font-bold text-primary">
                {frontend?.processingMs !== null ? `${frontend?.processingMs} ms` : "--"}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-content-secondary">TCP Connect Phase</span>
              <span className="font-mono text-content-muted">
                {frontend?.connectMs !== null ? `${frontend?.connectMs} ms` : "--"}
              </span>
            </div>
          </div>
        </div>

        {/* Backend Card */}
        <div className="p-4 rounded-xl border border-border bg-surface/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-content-primary">MovieFlow Django Backend</h4>
                <span className="text-[10px] text-content-muted">REST API & Database Layer (:8000)</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {bLatency !== null ? `${bLatency} ms` : "Unavailable"}
            </span>
          </div>

          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-border-subtle">
              <span className="text-content-secondary">Availability Ratio</span>
              <span className="font-mono font-bold text-content-primary">
                {backend?.availabilityPercent ?? (backend?.probeSuccess ? "100.0%" : "--")}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border-subtle">
              <span className="text-content-secondary">HTTP Status</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {backend?.httpStatusCode ? `${backend.httpStatusCode} OK` : "--"}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border-subtle">
              <span className="text-content-secondary">Server Processing Phase</span>
              <span className="font-mono font-bold text-primary">
                {backend?.processingMs !== null ? `${backend?.processingMs} ms` : "--"}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-content-secondary">TCP Connect Phase</span>
              <span className="font-mono text-content-muted">
                {backend?.connectMs !== null ? `${backend?.connectMs} ms` : "--"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Latency Offset Insight */}
      {diffMs !== null && (
        <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 text-content-secondary">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Backend WSGI response includes ORM queries to PostgreSQL and Redis cache validation, resulting in a{" "}
              <strong className="text-content-primary font-semibold">+{diffMs}ms</strong> processing delta compared to static edge frontend.
            </span>
          </div>
          <span className="font-mono font-bold text-xs text-primary shrink-0 ml-2">
            Δ {diffMs}ms
          </span>
        </div>
      )}
    </GlassCard>
  );
}
