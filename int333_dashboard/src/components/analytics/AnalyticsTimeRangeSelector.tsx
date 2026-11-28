import React from "react";
import { AnalyticsTimeRange } from "@/lib/analytics/types";
import { Clock, RefreshCw } from "lucide-react";

interface AnalyticsTimeRangeSelectorProps {
  selectedRange: AnalyticsTimeRange;
  onSelectRange: (range: AnalyticsTimeRange) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  lastUpdated?: string;
}

const TIME_RANGES: { value: AnalyticsTimeRange; label: string }[] = [
  { value: "15m", label: "Last 15m" },
  { value: "30m", label: "Last 30m" },
  { value: "1h", label: "Last 1h" },
  { value: "3h", label: "Last 3h" },
  { value: "6h", label: "Last 6h" },
  { value: "24h", label: "Last 24h" },
];

export function AnalyticsTimeRangeSelector({
  selectedRange,
  onSelectRange,
  onRefresh,
  isRefreshing = false,
  lastUpdated,
}: AnalyticsTimeRangeSelectorProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-2xl bg-surface-subtle/70 border border-border-subtle">
      {/* Range Pills */}
      <div className="flex items-center gap-1 overflow-x-auto p-1 bg-surface-elevated/60 rounded-xl border border-border-subtle/50 text-xs">
        <span className="text-content-muted px-2 py-1 flex items-center gap-1 font-medium">
          <Clock className="w-3.5 h-3.5" />
          Range:
        </span>
        {TIME_RANGES.map((r) => {
          const isSelected = selectedRange === r.value;
          return (
            <button
              key={r.value}
              onClick={() => onSelectRange(r.value)}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-content-secondary hover:text-content-primary hover:bg-surface-subtle"
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>

      {/* Refresh & Timestamp */}
      <div className="flex items-center gap-2 self-start sm:self-auto">
        {lastUpdated && (
          <span className="text-[11px] text-content-muted font-mono hidden md:inline">
            Updated {lastUpdated}
          </span>
        )}

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-surface-elevated hover:bg-surface-subtle text-content-primary border border-border-subtle shadow-sm transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh Data
        </button>
      </div>
    </div>
  );
}
