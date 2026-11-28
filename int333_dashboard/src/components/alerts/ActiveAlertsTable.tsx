"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge, StatusType } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PrometheusAlertItem, AlertSeverity } from "@/lib/alerts/types";
import {
  Bell,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Clock,
  Server,
  FileCode,
} from "lucide-react";

interface ActiveAlertsTableProps {
  alerts: PrometheusAlertItem[];
  isLoading?: boolean;
}

export function ActiveAlertsTable({ alerts, isLoading = false }: ActiveAlertsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);

  // Filter alerts
  const filteredAlerts = alerts.filter((alert) => {
    const alertName = alert.labels.alertname || "UnknownAlert";
    const instance = alert.labels.instance || "";
    const job = alert.labels.job || "";
    const summary = alert.annotations.summary || "";
    const severity = (alert.labels.severity || "unspecified").toLowerCase();

    const matchesSearch =
      alertName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      instance.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.toLowerCase().includes(searchQuery.toLowerCase()) ||
      summary.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSeverity = severityFilter === "all" || severity === severityFilter;

    return matchesSearch && matchesSeverity;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical":
        return <StatusBadge status="critical" label="CRITICAL" pulse />;
      case "warning":
        return <StatusBadge status="warning" label="WARNING" />;
      case "info":
        return <StatusBadge status="info" label="INFO" />;
      default:
        return <StatusBadge status="unknown" label={severity.toUpperCase() || "UNKNOWN"} />;
    }
  };

  const getStateBadge = (state: string) => {
    switch (state.toLowerCase()) {
      case "firing":
        return <StatusBadge status="critical" label="FIRING" pulse />;
      case "pending":
        return <StatusBadge status="warning" label="PENDING" />;
      case "inactive":
        return <StatusBadge status="healthy" label="INACTIVE" />;
      default:
        return <StatusBadge status="unknown" label={state.toUpperCase()} />;
    }
  };

  return (
    <GlassCard>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <SectionHeader
          title="Active Firing Alerts Feed"
          subtitle="Real-time incident stream from Prometheus /api/v1/alerts"
        />

        {/* Search and Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              placeholder="Search active alerts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-surface-subtle border border-border-subtle focus:outline-none focus:border-primary/50 text-content-primary placeholder:text-content-muted"
            />
          </div>

          {/* Severity Filter Buttons */}
          <div className="flex items-center rounded-xl bg-surface-subtle p-0.5 border border-border-subtle text-xs">
            {["all", "critical", "warning"].map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                  severityFilter === sev
                    ? "bg-surface-elevated text-content-primary shadow-sm"
                    : "text-content-muted hover:text-content-secondary"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-surface-subtle animate-pulse" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="All Systems Nominal — 0 Active Alerts"
          description="Prometheus reports 0 firing alerts across host resources, Docker containers, and MovieFlow microservices. All probe health criteria and resource thresholds are within designated safety limits."
          badgeText="ALL CLEAR"
        />
      ) : filteredAlerts.length === 0 ? (
        <div className="py-8 text-center text-xs text-content-muted">
          No alerts match the selected filter criteria.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-content-muted font-medium">
                <th className="py-3 px-3">Alert Name</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3">State</th>
                <th className="py-3 px-3">Target / Instance</th>
                <th className="py-3 px-3">Active Since</th>
                <th className="py-3 px-3">Summary</th>
                <th className="py-3 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filteredAlerts.map((alert, idx) => {
                const alertKey = `${alert.labels.alertname}-${alert.labels.instance || idx}`;
                const isExpanded = expandedAlert === alertKey;

                return (
                  <React.Fragment key={alertKey}>
                    <tr
                      onClick={() => setExpandedAlert(isExpanded ? null : alertKey)}
                      className="hover:bg-surface-subtle/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3 font-semibold text-content-primary">
                        <div className="flex items-center gap-1.5">
                          <Bell className="w-3.5 h-3.5 text-status-critical" />
                          {alert.labels.alertname || "UnnamedAlert"}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {getSeverityBadge(alert.labels.severity || "unspecified")}
                      </td>
                      <td className="py-3 px-3">{getStateBadge(alert.state)}</td>
                      <td className="py-3 px-3 font-mono text-content-secondary">
                        {alert.labels.instance || alert.labels.job || "system"}
                      </td>
                      <td className="py-3 px-3 text-content-muted">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(alert.activeAt).toLocaleTimeString()}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-xs truncate text-content-secondary">
                        {alert.annotations.summary || alert.annotations.description || "No summary provided"}
                      </td>
                      <td className="py-3 px-3 text-right text-content-muted">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 ml-auto" />
                        ) : (
                          <ChevronDown className="w-4 h-4 ml-auto" />
                        )}
                      </td>
                    </tr>

                    {/* Expanded Drawer */}
                    {isExpanded && (
                      <tr className="bg-surface-subtle/30">
                        <td colSpan={7} className="p-4 space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
                              <span className="font-semibold text-content-primary block mb-1">
                                Description & Impact
                              </span>
                              <p className="text-content-secondary mb-2">
                                {alert.annotations.description || "N/A"}
                              </p>
                              {alert.annotations.impact && (
                                <p className="text-status-warning text-[11px]">
                                  <strong>Impact:</strong> {alert.annotations.impact}
                                </p>
                              )}
                            </div>

                            <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
                              <span className="font-semibold text-content-primary block mb-1">
                                Suggested Investigation
                              </span>
                              <p className="text-content-secondary font-mono text-[11px]">
                                {alert.annotations.suggested_investigation ||
                                  "Inspect service logs and Prometheus metrics."}
                              </p>
                            </div>
                          </div>

                          {/* Raw Labels & Annotations */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {Object.entries(alert.labels).map(([k, v]) => (
                              <span
                                key={k}
                                className="px-2 py-0.5 rounded-md bg-surface-subtle text-[11px] font-mono text-content-muted border border-border-subtle"
                              >
                                <strong>{k}:</strong> {v}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}
