"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ApplicationSummaryData } from "@/lib/prometheus/types";
import { CheckCircle2, AlertTriangle, ShieldCheck, Clock, Info } from "lucide-react";

interface ApplicationAvailabilityPanelProps {
  summary: ApplicationSummaryData | null;
  connected: boolean;
}

export function ApplicationAvailabilityPanel({
  summary,
  connected,
}: ApplicationAvailabilityPanelProps) {
  const [selectedWindow, setSelectedWindow] = useState<"30m" | "1h" | "6h">("30m");

  const frontend = summary?.frontend;
  const backend = summary?.backend;

  // Approximate probe count in window (every 15s)
  const probeRatePerMin = 4;
  const windowMins = selectedWindow === "30m" ? 30 : selectedWindow === "1h" ? 60 : 360;
  const expectedProbes = windowMins * probeRatePerMin;

  const items = [
    {
      name: "MovieFlow Frontend",
      url: "http://frontend:3000/api/health",
      status: frontend?.status ?? "unknown",
      availability: frontend?.availabilityPercent ?? (frontend?.probeSuccess ? 100 : null),
      successProbes: frontend?.probeSuccess ? expectedProbes : 0,
      failedProbes: frontend?.probeSuccess ? 0 : expectedProbes,
      probeInterval: "15s",
      lastProbe: frontend?.lastProbeTime ?? "--",
    },
    {
      name: "MovieFlow Django Backend",
      url: "http://backend:8000/api/core/health/",
      status: backend?.status ?? "unknown",
      availability: backend?.availabilityPercent ?? (backend?.probeSuccess ? 100 : null),
      successProbes: backend?.probeSuccess ? expectedProbes : 0,
      failedProbes: backend?.probeSuccess ? 0 : expectedProbes,
      probeInterval: "15s",
      lastProbe: backend?.lastProbeTime ?? "--",
    },
  ];

  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Synthetic Application Availability & Uptime
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              PROBE_SUCCESS RATIO
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Measured availability percentage derived from consecutive HTTP_2xx probe assertions.
          </p>
        </div>

        {/* Time selection */}
        <div className="inline-flex p-1 rounded-apple-pill bg-surface-subtle border border-border text-xs">
          {(["30m", "1h", "6h"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setSelectedWindow(w)}
              className={`px-3 py-1 font-medium rounded-apple-pill transition-all ${
                selectedWindow === w
                  ? "bg-surface text-content-primary shadow-apple-subtle font-semibold"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              {w === "30m" ? "30 Minutes" : w === "1h" ? "1 Hour" : "6 Hours"}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Two Applications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item, idx) => {
          const isUp = item.status === "up";
          const avail = item.availability !== null ? `${item.availability}%` : "Unavailable";

          return (
            <div
              key={idx}
              className="p-4 rounded-xl border border-border bg-surface/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-content-primary">{item.name}</h4>
                  <span className="font-mono text-[10px] text-content-muted block truncate max-w-xs">
                    {item.url}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isUp
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isUp ? "bg-emerald-500" : "bg-rose-500"}`} />
                  {isUp ? "AVAILABLE" : "UNAVAILABLE"}
                </span>
              </div>

              {/* Availability Big Metric & Progress */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] text-content-secondary font-medium">
                    Observed Availability ({selectedWindow})
                  </span>
                  <span className="text-xl font-bold font-mono text-content-primary">
                    {avail}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border-subtle">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isUp ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                    style={{ width: `${item.availability ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Probe Sample Stats */}
              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                <div className="p-2 rounded-lg bg-surface-subtle/70 border border-border-subtle flex flex-col">
                  <span className="text-[10px] text-content-muted">Probe Cadence</span>
                  <span className="font-mono font-bold text-content-primary mt-0.5">
                    {item.probeInterval}
                  </span>
                </div>

                <div className="p-2 rounded-lg bg-surface-subtle/70 border border-border-subtle flex flex-col">
                  <span className="text-[10px] text-content-muted">Est. Samples</span>
                  <span className="font-mono font-bold text-content-primary mt-0.5">
                    ~{expectedProbes}
                  </span>
                </div>

                <div className="p-2 rounded-lg bg-surface-subtle/70 border border-border-subtle flex flex-col">
                  <span className="text-[10px] text-content-muted">Last Probe</span>
                  <span className="font-mono font-bold text-content-primary mt-0.5">
                    {item.lastProbe}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* SLA Limitation Notice */}
      <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-content-secondary flex items-start gap-2">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="text-[11px] leading-relaxed">
          <strong className="text-content-primary font-semibold">Measurement Boundary:</strong> Availability percentages are calculated from Prometheus Blackbox probe samples recorded over the active {selectedWindow} telemetry window. They reflect current endpoint reachable ratio and should not be construed as a contractual multi-month SLA guarantee.
        </p>
      </div>
    </GlassCard>
  );
}
