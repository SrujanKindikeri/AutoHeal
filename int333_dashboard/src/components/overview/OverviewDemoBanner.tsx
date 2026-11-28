"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, ShieldAlert, Clock, Sparkles, CheckCircle2, Activity } from "lucide-react";
import { PrometheusConnectionState } from "@/lib/prometheus/client";

interface OverviewDemoBannerProps {
  connection?: PrometheusConnectionState;
}

export function OverviewDemoBanner({ connection }: OverviewDemoBannerProps) {
  const [lastRefreshed, setLastRefreshed] = useState("Just now");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setLastRefreshed(now.toLocaleTimeString());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const isPrometheusLive = connection?.connected;

  return (
    <div
      className={`relative overflow-hidden rounded-apple-card border p-4 sm:p-5 shadow-apple-subtle backdrop-blur-md transition-all duration-300 ${
        isPrometheusLive
          ? "border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent"
          : "border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent"
      }`}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Left: Indicator & Description */}
        <div className="flex items-start gap-3">
          <div
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              isPrometheusLive
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400"
            }`}
          >
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isPrometheusLive ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-3 w-3 ${
                  isPrometheusLive ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
            {isPrometheusLive ? (
              <Activity className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              {isPrometheusLive ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3" />
                  LIVE · PROMETHEUS INTEGRATED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  <Sparkles className="w-3 h-3" />
                  DEMO MODE · PROMETHEUS DISCONNECTED
                </span>
              )}

              <span className="text-xs font-medium text-content-secondary hidden md:inline">
                {isPrometheusLive
                  ? "• Live Host Telemetry & Scrape Targets Active"
                  : "• Safe Simulated Environment"}
              </span>
            </div>

            <p className="text-xs text-content-secondary leading-relaxed">
              {isPrometheusLive ? (
                <>
                  Host metrics and monitoring scrape targets are actively queried from{" "}
                  <strong className="text-content-primary font-semibold">
                    Prometheus (http://localhost:9090)
                  </strong>
                  . Application services, incident records, and recovery engine remain in safely labeled demo mode.
                </>
              ) : (
                <>
                  Monitoring overview & telemetry displayed on this page are strictly{" "}
                  <strong className="text-content-primary font-semibold">simulated sample values</strong>{" "}
                  for UI demonstration. No live metrics or operational recovery actions are triggered.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right: Simulation State & Timestamp */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end border-t sm:border-t-0 border-border pt-2 sm:pt-0 shrink-0 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-apple-pill bg-surface/80 border border-border text-content-secondary shadow-sm">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="font-medium text-content-primary">Update:</span>
            <span className="font-mono text-[11px] text-content-muted">{lastRefreshed}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-apple-pill bg-surface/80 border border-border text-content-secondary shadow-sm">
            <ShieldAlert
              className={`w-3.5 h-3.5 ${
                isPrometheusLive ? "text-emerald-500" : "text-amber-500"
              }`}
            />
            <span className="font-medium text-content-primary">Prometheus:</span>
            <span
              className={`font-semibold text-[11px] ${
                isPrometheusLive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {isPrometheusLive ? "CONNECTED" : "OFFLINE"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
