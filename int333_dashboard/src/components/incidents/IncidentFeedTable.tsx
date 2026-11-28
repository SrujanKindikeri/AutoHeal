"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { CorrelatedIncident } from "@/lib/incidents/types";
import {
  Search,
  Filter,
  ShieldAlert,
  Flame,
  CheckCircle2,
  Clock,
  ChevronRight,
  Fingerprint,
} from "lucide-react";

interface IncidentFeedTableProps {
  correlatedIncidents: CorrelatedIncident[];
  selectedIncidentId: string | null;
  onSelectIncident: (incident: CorrelatedIncident) => void;
  isLoading?: boolean;
}

export function IncidentFeedTable({
  correlatedIncidents,
  selectedIncidentId,
  onSelectIncident,
  isLoading = false,
}: IncidentFeedTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  const filtered = correlatedIncidents.filter((item) => {
    const inc = item.incident;
    const matchesSearch =
      inc.incident_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.alert_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.reason.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesService =
      serviceFilter === "all" || inc.service.toLowerCase() === serviceFilter.toLowerCase();
    const matchesStatus =
      statusFilter === "all" || inc.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesSeverity =
      severityFilter === "all" || inc.severity.toLowerCase() === severityFilter.toLowerCase();

    return matchesSearch && matchesService && matchesStatus && matchesSeverity;
  });

  return (
    <GlassCard>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <SectionHeader
            title="Unified Incident Registry & Audit Feed"
            subtitle={`Persistent incidents from AutoHeal SQLite store (${correlatedIncidents.length} verified records)`}
          />
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative min-w-[180px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              placeholder="Search incidents, UUIDs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-surface-subtle border border-border-subtle focus:outline-none focus:border-primary/50 text-content-primary placeholder:text-content-muted"
            />
          </div>

          {/* Service Filter */}
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-content-primary focus:outline-none cursor-pointer"
          >
            <option value="all">All Services</option>
            <option value="backend">Backend</option>
            <option value="frontend">Frontend</option>
            <option value="infrastructure">Infrastructure</option>
            <option value="monitoring">Monitoring</option>
            <option value="host">Host</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-content-primary focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="firing">Firing (Active)</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-surface-subtle animate-pulse" />
          ))}
        </div>
      ) : correlatedIncidents.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No incident records found"
          description="The AutoHeal incident store returned zero incident entries."
          badgeText="EMPTY LOG"
        />
      ) : filtered.length === 0 ? (
        <div className="py-8 text-center text-xs text-content-muted">
          No incidents match the active search or filter criteria.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-content-muted font-medium">
                <th className="py-3 px-3">Service</th>
                <th className="py-3 px-3">Alert Trigger</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Recommendation</th>
                <th className="py-3 px-3">Remediation</th>
                <th className="py-3 px-3">Received Time</th>
                <th className="py-3 px-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {filtered.map((item) => {
                const inc = item.incident;
                const isSelected = selectedIncidentId === inc.incident_id;
                const isFiring = inc.status.toLowerCase() === "firing";

                return (
                  <tr
                    key={inc.incident_id}
                    onClick={() => onSelectIncident(item)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-primary/10 border-l-2 border-primary"
                        : "hover:bg-surface-subtle/60"
                    }`}
                  >
                    <td className="py-3 px-3 font-semibold text-content-primary uppercase font-mono">
                      {inc.service}
                    </td>
                    <td className="py-3 px-3 font-medium text-content-primary">
                      {inc.alert_name}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge
                        status={inc.severity === "critical" ? "critical" : "warning"}
                        label={inc.severity.toUpperCase()}
                      />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge
                        status={isFiring ? "critical" : "healthy"}
                        label={inc.status.toUpperCase()}
                        pulse={isFiring}
                      />
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-content-secondary max-w-[160px] truncate">
                      {inc.recommended_action}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-surface-subtle font-mono text-[10px] text-content-muted border border-border-subtle">
                        {inc.recovery_status}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-content-muted">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(inc.received_time).toLocaleTimeString()}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <ChevronRight
                        className={`w-4 h-4 ml-auto transition-transform ${
                          isSelected ? "text-primary translate-x-1" : "text-content-muted"
                        }`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}
