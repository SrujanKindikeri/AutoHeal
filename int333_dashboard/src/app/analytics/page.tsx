"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { AnalyticsSummaryCards } from "@/components/analytics/AnalyticsSummaryCards";
import { AnalyticsTimeRangeSelector } from "@/components/analytics/AnalyticsTimeRangeSelector";
import { InfrastructureAnalyticsChart } from "@/components/analytics/InfrastructureAnalyticsChart";
import { ApplicationPerformanceComparisonChart } from "@/components/analytics/ApplicationPerformanceComparisonChart";
import { ServiceReliabilityPanel } from "@/components/analytics/ServiceReliabilityPanel";
import { AnalyticsInsightsPanel } from "@/components/analytics/AnalyticsInsightsPanel";
import { AnalyticsDiagnosticsPanel } from "@/components/analytics/AnalyticsDiagnosticsPanel";
import { fetchAnalyticsData } from "@/lib/analytics/client";
import { CombinedAnalyticsPayload, AnalyticsTimeRange } from "@/lib/analytics/types";
import { BarChart3, TrendingUp, ShieldCheck } from "lucide-react";

export default function AnalyticsPage() {
  const [data, setData] = useState<CombinedAnalyticsPayload | null>(null);
  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>("1h");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadData = useCallback(
    async (selectedRange: AnalyticsTimeRange, isManual = false) => {
      if (isManual) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      try {
        const payload = await fetchAnalyticsData(selectedRange);
        setData(payload);
      } catch (err) {
        console.error("Failed to load Analytics data:", err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadData(timeRange, false);
  }, [timeRange, loadData]);

  const handleSelectRange = (range: AnalyticsTimeRange) => {
    setTimeRange(range);
  };

  return (
    <div className="space-y-8">
      {/* Top Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          title="Analytics & Observability Insights"
          subtitle="Long-term telemetry trendlines, application probe response time comparison, service reliability, and data-driven insights."
          badge={
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-status-healthy/15 text-status-healthy border border-status-healthy/30 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-healthy opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-healthy" />
              </span>
              LIVE ANALYTICS · READ-ONLY
            </span>
          }
        />
      </div>

      {/* Global Time Range Selector Toolbar */}
      <AnalyticsTimeRangeSelector
        selectedRange={timeRange}
        onSelectRange={handleSelectRange}
        onRefresh={() => loadData(timeRange, true)}
        isRefreshing={isRefreshing}
        lastUpdated={data?.lastUpdated}
      />

      {/* 1. Analytics KPI Summary Cards */}
      {data && (
        <AnalyticsSummaryCards
          kpis={data.kpis}
          timeRange={timeRange}
          isLoading={isLoading}
        />
      )}

      {/* 2. Infrastructure Resource Utilization Time-Series Chart */}
      {data && (
        <InfrastructureAnalyticsChart
          data={data.resourceTrends}
          timeRange={timeRange}
          isLoading={isLoading}
        />
      )}

      {/* 3. Application Performance Comparison (Frontend vs Backend) */}
      {data && (
        <ApplicationPerformanceComparisonChart
          data={data.latencyTrends}
          timeRange={timeRange}
          isLoading={isLoading}
        />
      )}

      {/* 4. Service Reliability & Availability Analysis */}
      {data && (
        <ServiceReliabilityPanel kpis={data.kpis} timeRange={timeRange} />
      )}

      {/* 5. Objective Operational Insights */}
      {data && <AnalyticsInsightsPanel insights={data.insights} />}

      {/* 6. Diagnostics & Data Quality Transparency */}
      <AnalyticsDiagnosticsPanel />
    </div>
  );
}
