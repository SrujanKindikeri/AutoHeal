import React from "react";
import { GlassCard } from "./GlassCard";
import { StatusBadge, StatusType } from "./StatusBadge";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string;
  status?: StatusType;
  statusLabel?: string;
  icon?: LucideIcon;
  subtitle?: string;
  badgeText?: string;
  className?: string;
}

export function MetricCard({
  title,
  value,
  status = "unknown",
  statusLabel,
  icon: Icon,
  subtitle,
  badgeText,
  className,
}: MetricCardProps) {
  return (
    <GlassCard className={cn("flex flex-col justify-between space-y-4", className)}>
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-content-secondary">
          {title}
        </span>
        {Icon && (
          <div className="p-2 rounded-xl bg-surface-subtle text-content-secondary border border-border-subtle">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div>
        <div className="text-2xl font-bold tracking-tight text-content-primary">
          {value}
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-content-muted">
            {subtitle}
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
        {statusLabel ? (
          <StatusBadge status={status} label={statusLabel} />
        ) : badgeText ? (
          <span className="text-xs font-medium text-content-secondary px-2 py-0.5 rounded-full bg-surface-subtle border border-border-subtle">
            {badgeText}
          </span>
        ) : (
          <span className="text-xs text-content-muted">Phase 2 Placeholder</span>
        )}
      </div>
    </GlassCard>
  );
}
