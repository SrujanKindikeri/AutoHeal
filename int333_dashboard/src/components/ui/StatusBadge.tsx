import React from "react";
import { cn } from "@/lib/utils";

export type StatusType = "healthy" | "warning" | "critical" | "info" | "unknown";

interface StatusBadgeProps {
  status: StatusType;
  label: string;
  pulse?: boolean;
  className?: string;
}

export function StatusBadge({ status, label, pulse = false, className }: StatusBadgeProps) {
  const styles = {
    healthy: "bg-status-healthy/15 text-status-healthy border-status-healthy/30",
    warning: "bg-status-warning/15 text-status-warning border-status-warning/30",
    critical: "bg-status-critical/15 text-status-critical border-status-critical/30",
    info: "bg-status-info/15 text-status-info border-status-info/30",
    unknown: "bg-status-unknown/15 text-status-unknown border-status-unknown/30",
  };

  const dotStyles = {
    healthy: "bg-status-healthy",
    warning: "bg-status-warning",
    critical: "bg-status-critical",
    info: "bg-status-info",
    unknown: "bg-status-unknown",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors",
        styles[status],
        className
      )}
    >
      <span className="relative flex h-2 w-2">
        {pulse && (
          <span
            className={cn(
              "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
              dotStyles[status]
            )}
          />
        )}
        <span className={cn("relative inline-flex rounded-full h-2 w-2", dotStyles[status])} />
      </span>
      {label}
    </span>
  );
}
