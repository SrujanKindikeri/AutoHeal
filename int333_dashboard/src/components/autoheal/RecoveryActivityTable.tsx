"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { RecoveryHistoryItem } from "@/lib/autoheal/types";
import {
  History,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Clock,
  Terminal,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

interface RecoveryActivityTableProps {
  history: RecoveryHistoryItem[];
  isLoading?: boolean;
}

export function RecoveryActivityTable({
  history,
  isLoading = false,
}: RecoveryActivityTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const filteredHistory = history.filter((item) => {
    const matchesSearch =
      item.incident_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.details.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || item.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case "SIMULATED":
      case "SUCCESS":
        return <StatusBadge status="healthy" label={status} />;
      case "SKIPPED_COOLDOWN":
        return <StatusBadge status="warning" label="COOLDOWN" />;
      case "SKIPPED_LOW_CONFIDENCE":
        return <StatusBadge status="warning" label="LOW CONFIDENCE" />;
      case "SKIPPED_FORBIDDEN_SERVICE":
        return <StatusBadge status="critical" label="FORBIDDEN TARGET" />;
      case "FAILED":
      case "TIMEOUT":
        return <StatusBadge status="critical" label={status} />;
      default:
        return <StatusBadge status="info" label={status} />;
    }
  };

  return (
    <GlassCard>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <SectionHeader
            title="AutoHeal Execution History Log"
            subtitle={`Live incident remediation records retrieved from SQLite persistent store (${history.length} records)`}
          />
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              placeholder="Search records, UUIDs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-surface-subtle border border-border-subtle focus:outline-none focus:border-primary/50 text-content-primary placeholder:text-content-muted"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center rounded-xl bg-surface-subtle p-0.5 border border-border-subtle text-xs">
            {["all", "simulated", "skipped_cooldown", "failed"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                  statusFilter === st
                    ? "bg-surface-elevated text-content-primary shadow-sm"
                    : "text-content-muted hover:text-content-secondary"
                }`}
              >
                {st.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-xl bg-surface-subtle animate-pulse" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <EmptyState
          icon={History}
          title="No recovery history data available from the current API."
          description="The AutoHeal service has not recorded any recovery attempts in the database yet."
          badgeText="EMPTY LOG"
        />
      ) : filteredHistory.length === 0 ? (
        <div className="py-8 text-center text-xs text-content-muted">
          No recovery events match the selected filter criteria.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-content-muted font-medium">
                <th className="py-3 px-3">#ID</th>
                <th className="py-3 px-3">Service</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Mode</th>
                <th className="py-3 px-3">Outcome Status</th>
                <th className="py-3 px-3">Timestamp</th>
                <th className="py-3 px-3">Diagnostic Details</th>
                <th className="py-3 px-3 text-right">Trace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filteredHistory.slice(0, 25).map((item) => {
                const isExpanded = expandedId === item.id;

                return (
                  <React.Fragment key={item.id}>
                    <tr
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="hover:bg-surface-subtle/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3 font-mono text-content-muted">#{item.id}</td>
                      <td className="py-3 px-3 font-semibold text-content-primary capitalize">
                        {item.service}
                      </td>
                      <td className="py-3 px-3 font-mono text-content-secondary">{item.action}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-surface-subtle text-[11px] font-mono text-content-muted border border-border-subtle">
                          {item.execution_mode}
                        </span>
                      </td>
                      <td className="py-3 px-3">{getStatusBadge(item.status)}</td>
                      <td className="py-3 px-3 text-content-muted font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(item.start_time).toLocaleTimeString()}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-xs truncate text-content-secondary">
                        {item.details || "N/A"}
                      </td>
                      <td className="py-3 px-3 text-right text-content-muted">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 ml-auto" />
                        ) : (
                          <ChevronDown className="w-4 h-4 ml-auto" />
                        )}
                      </td>
                    </tr>

                    {/* Expandable Trace Drawer */}
                    {isExpanded && (
                      <tr className="bg-surface-subtle/30">
                        <td colSpan={8} className="p-4 space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
                              <span className="font-semibold text-content-primary block mb-1">
                                Execution Metadata
                              </span>
                              <div className="space-y-1 font-mono text-[11px] text-content-secondary">
                                <div>
                                  <strong>Incident UUID:</strong> {item.incident_id}
                                </div>
                                <div>
                                  <strong>Exit Code:</strong> {item.exit_code}
                                </div>
                                <div>
                                  <strong>Duration:</strong> {item.duration}s
                                </div>
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle">
                              <span className="font-semibold text-content-primary block mb-1">
                                Evaluation Reason
                              </span>
                              <p className="text-content-secondary text-[11px] leading-relaxed">
                                {item.details}
                              </p>
                            </div>
                          </div>

                          {/* Raw Output Snippet if available */}
                          {item.output_snippet && (
                            <div className="p-3 rounded-xl bg-surface-elevated/90 border border-border-subtle font-mono text-[11px] text-content-primary overflow-x-auto">
                              <span className="text-content-muted block mb-1 font-sans text-xs">
                                Command Stdout / Trace:
                              </span>
                              <pre className="whitespace-pre-wrap">{item.output_snippet}</pre>
                            </div>
                          )}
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
