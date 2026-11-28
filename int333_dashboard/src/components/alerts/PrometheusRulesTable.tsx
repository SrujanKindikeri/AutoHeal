"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SystemAlertDefinition } from "@/lib/alerts/types";
import {
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Terminal,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Activity,
} from "lucide-react";

interface PrometheusRulesTableProps {
  rules: SystemAlertDefinition[];
}

export function PrometheusRulesTable({ rules }: PrometheusRulesTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [expandedRule, setExpandedRule] = useState<string | null>(null);

  const filteredRules = rules.filter((rule) => {
    const matchesSearch =
      rule.alertName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rule.expr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rule.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rule.service.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === "all" || rule.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "availability":
        return <Activity className="w-3.5 h-3.5 text-status-critical" />;
      case "resource":
        return <Cpu className="w-3.5 h-3.5 text-status-warning" />;
      case "infrastructure":
        return <Layers className="w-3.5 h-3.5 text-primary" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-content-muted" />;
    }
  };

  return (
    <GlassCard>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <SectionHeader
            title="Standardized Prometheus Alert Rules Catalog"
            subtitle="Canonical threshold definitions configured in /etc/prometheus/alert_rules.yml"
          />
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              placeholder="Search rules, expressions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-surface-subtle border border-border-subtle focus:outline-none focus:border-primary/50 text-content-primary placeholder:text-content-muted"
            />
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center rounded-xl bg-surface-subtle p-0.5 border border-border-subtle text-xs">
            {["all", "availability", "resource", "infrastructure"].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                  categoryFilter === cat
                    ? "bg-surface-elevated text-content-primary shadow-sm"
                    : "text-content-muted hover:text-content-secondary"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rules Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border-subtle text-content-muted font-medium">
              <th className="py-3 px-3">Rule Identifier</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3">Severity</th>
              <th className="py-3 px-3">Window (For)</th>
              <th className="py-3 px-3">PromQL Expression</th>
              <th className="py-3 px-3">Target Scope</th>
              <th className="py-3 px-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {filteredRules.map((rule) => {
              const isExpanded = expandedRule === rule.id;

              return (
                <React.Fragment key={rule.id}>
                  <tr
                    onClick={() => setExpandedRule(isExpanded ? null : rule.id)}
                    className="hover:bg-surface-subtle/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-3 font-semibold text-content-primary">
                      <div className="flex items-center gap-1.5">
                        {getCategoryIcon(rule.category)}
                        {rule.alertName}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-subtle border border-border-subtle text-content-secondary">
                        {rule.category}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge
                        status={rule.severity === "critical" ? "critical" : "warning"}
                        label={rule.severity.toUpperCase()}
                      />
                    </td>
                    <td className="py-3 px-3 font-mono text-content-muted">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {rule.forDuration}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-xs font-mono text-[11px] truncate text-content-secondary">
                      {rule.expr}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-surface-subtle font-mono text-[11px] text-content-muted border border-border-subtle">
                        {rule.service}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right text-content-muted">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 ml-auto" />
                      ) : (
                        <ChevronDown className="w-4 h-4 ml-auto" />
                      )}
                    </td>
                  </tr>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <tr className="bg-surface-subtle/30">
                      <td colSpan={7} className="p-4 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          {/* Summary & Description */}
                          <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle md:col-span-1">
                            <span className="font-semibold text-content-primary block mb-1">
                              Summary & Trigger
                            </span>
                            <p className="text-content-primary font-medium text-xs mb-1">
                              {rule.summary}
                            </p>
                            <p className="text-content-secondary text-[11px] leading-relaxed">
                              {rule.description}
                            </p>
                          </div>

                          {/* Impact Analysis */}
                          <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle md:col-span-1">
                            <span className="font-semibold text-status-warning block mb-1 flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Operational Impact
                            </span>
                            <p className="text-content-secondary text-[11px] leading-relaxed">
                              {rule.impact}
                            </p>
                          </div>

                          {/* Suggested Investigation */}
                          <div className="p-3 rounded-xl bg-surface-elevated/70 border border-border-subtle md:col-span-1">
                            <span className="font-semibold text-content-primary block mb-1 flex items-center gap-1">
                              <Terminal className="w-3.5 h-3.5 text-primary" />
                              Remediation Playbook
                            </span>
                            <code className="text-content-primary bg-surface-subtle px-2 py-1 rounded block font-mono text-[11px] border border-border-subtle overflow-x-auto">
                              {rule.suggestedInvestigation}
                            </code>
                          </div>
                        </div>

                        {/* Full PromQL Expression Display */}
                        <div className="p-2.5 rounded-xl bg-surface-elevated/50 border border-border-subtle flex items-center justify-between text-xs font-mono">
                          <span className="text-content-muted">Full Expression:</span>
                          <span className="text-primary font-medium">{rule.expr}</span>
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
    </GlassCard>
  );
}
