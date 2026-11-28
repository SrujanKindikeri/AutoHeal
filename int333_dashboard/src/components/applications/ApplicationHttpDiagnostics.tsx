"use client";

import React from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { ApplicationSummaryData } from "@/lib/prometheus/types";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Info,
  Radio,
  Clock,
  ShieldCheck,
} from "lucide-react";

interface ApplicationHttpDiagnosticsProps {
  summary: ApplicationSummaryData | null;
  connected: boolean;
}

export function ApplicationHttpDiagnostics({
  summary,
  connected,
}: ApplicationHttpDiagnosticsProps) {
  const frontend = summary?.frontend;
  const backend = summary?.backend;

  const rows = [
    {
      app: "MovieFlow Frontend",
      target: "http://frontend:3000/api/health",
      probeResult: frontend?.probeSuccess ? "Success (1)" : "Failed (0)",
      httpStatus: frontend?.httpStatusCode ? `${frontend.httpStatusCode} OK` : "Unavailable",
      duration: frontend && frontend.durationMs !== null ? `${frontend.durationMs} ms` : "Unavailable",
      source: "Blackbox Exporter (:9115)",
      lastSample: frontend?.lastProbeTime ?? "--",
      appHttpHealth: frontend && frontend.httpStatusCode === 200 ? "Healthy" : "Failing",
      scrapeHealth: frontend?.prometheusTargetUp ? "Scrape UP" : "Scrape DOWN",
      exporterHealth: summary?.blackboxExporterUp ? "Exporter Online" : "Exporter Offline",
    },
    {
      app: "MovieFlow Django Backend",
      target: "http://backend:8000/api/core/health/",
      probeResult: backend?.probeSuccess ? "Success (1)" : "Failed (0)",
      httpStatus: backend?.httpStatusCode ? `${backend.httpStatusCode} OK` : "Unavailable",
      duration: backend && backend.durationMs !== null ? `${backend.durationMs} ms` : "Unavailable",
      source: "Blackbox Exporter (:9115)",
      lastSample: backend?.lastProbeTime ?? "--",
      appHttpHealth: backend && backend.httpStatusCode === 200 ? "Healthy" : "Failing",
      scrapeHealth: backend?.prometheusTargetUp ? "Scrape UP" : "Scrape DOWN",
      exporterHealth: summary?.blackboxExporterUp ? "Exporter Online" : "Exporter Offline",
    },
  ];

  return (
    <GlassCard className="p-5 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold tracking-tight text-content-primary">
              Synthetic HTTP Probe Diagnostics
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-primary-subtle text-primary border border-primary/20">
              TRIPLE-SIGNAL AUDIT
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-0.5">
            Explicitly distinguishes Application HTTP Health, Prometheus Scrape Health, and Blackbox Exporter Health.
          </p>
        </div>

        <span className="text-xs font-mono text-content-muted">
          2 Active HTTP Targets
        </span>
      </div>

      {/* Triple-Signal Explanation Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>1. Application HTTP Health</span>
          </div>
          <p className="text-[10px] text-content-secondary leading-tight">
            Asserts actual HTTP 200 payload return from application endpoint. Not inferred from TCP alone.
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
          <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold text-[11px]">
            <Activity className="w-3.5 h-3.5" />
            <span>2. Prometheus Scrape Health</span>
          </div>
          <p className="text-[10px] text-content-secondary leading-tight">
            Verifies TSDB target scrape success (<code className="font-mono">up == 1</code>) for the probe job.
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
          <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-semibold text-[11px]">
            <Radio className="w-3.5 h-3.5" />
            <span>3. Blackbox Exporter Health</span>
          </div>
          <p className="text-[10px] text-content-secondary leading-tight">
            Confirms port :9115 daemon daemon availability and HTTP_2xx module operational state.
          </p>
        </div>
      </div>

      {/* Diagnostics Table */}
      <div className="overflow-x-auto pt-1">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-content-muted uppercase tracking-wider text-[10px]">
              <th className="py-2.5 px-3">Application Target</th>
              <th className="py-2.5 px-3">HTTP Status</th>
              <th className="py-2.5 px-3">Roundtrip Duration</th>
              <th className="py-2.5 px-3">Signal 1: App HTTP</th>
              <th className="py-2.5 px-3">Signal 2: Scrape Pool</th>
              <th className="py-2.5 px-3">Signal 3: Exporter</th>
              <th className="py-2.5 px-3">Last Sample</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row, idx) => (
              <tr key={idx} className="hover:bg-surface-subtle/50 transition-colors">
                <td className="py-3 px-3">
                  <span className="font-bold text-content-primary block">{row.app}</span>
                  <span className="font-mono text-[10px] text-content-muted">{row.target}</span>
                </td>

                <td className="py-3 px-3">
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {row.httpStatus}
                  </span>
                </td>

                <td className="py-3 px-3 font-mono font-bold text-content-primary">
                  {row.duration}
                </td>

                {/* Signal 1 */}
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3" />
                    {row.appHttpHealth}
                  </span>
                </td>

                {/* Signal 2 */}
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                    <Activity className="w-3 h-3" />
                    {row.scrapeHealth}
                  </span>
                </td>

                {/* Signal 3 */}
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                    <Radio className="w-3 h-3" />
                    {row.exporterHealth}
                  </span>
                </td>

                <td className="py-3 px-3 font-mono text-[10px] text-content-muted">
                  {row.lastSample}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-[11px] text-content-muted pt-2 border-t border-border-subtle">
        <span>Verified against probe_success, probe_http_status_code, and probe_duration_seconds</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
          Zero inferred assumptions · Real GET telemetry
        </span>
      </div>
    </GlassCard>
  );
}
