import {
  PrometheusResponse,
  VectorQueryData,
  MatrixQueryData,
  PrometheusTargetsData,
  HostLiveMetrics,
  DetailedHostMetrics,
  ContainerObservedItem,
  ApplicationHealthItem,
  ApplicationSummaryData,
  ApplicationLatencyPoint,
  TargetSummary,
  TimeSeriesPoint,
} from "./types";
import { PROM_QUERIES } from "./queries";

export interface PrometheusConnectionState {
  connected: boolean;
  endpoint: string;
  version?: string;
  latencyMs?: number;
  error?: string;
  timestamp?: string;
}

export async function fetchPrometheusStatus(): Promise<PrometheusConnectionState> {
  try {
    const res = await fetch("/api/prometheus/status", { cache: "no-store" });
    if (!res.ok) {
      return {
        connected: false,
        endpoint: "http://localhost:9090",
        error: `HTTP ${res.status}`,
      };
    }
    return await res.json();
  } catch (err) {
    return {
      connected: false,
      endpoint: "http://localhost:9090",
      error: err instanceof Error ? err.message : "Failed to fetch status",
    };
  }
}

export async function fetchPrometheusQuery(
  query: string
): Promise<PrometheusResponse<VectorQueryData>> {
  const url = `/api/prometheus/query?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { cache: "no-store" });
  return await res.json();
}

export async function fetchPrometheusQueryRange(
  query: string,
  start: number,
  end: number,
  step: string
): Promise<PrometheusResponse<MatrixQueryData>> {
  const url = `/api/prometheus/query_range?query=${encodeURIComponent(
    query
  )}&start=${start}&end=${end}&step=${step}`;
  const res = await fetch(url, { cache: "no-store" });
  return await res.json();
}

export async function fetchPrometheusTargets(): Promise<PrometheusResponse<PrometheusTargetsData>> {
  const res = await fetch("/api/prometheus/targets", { cache: "no-store" });
  return await res.json();
}

/**
 * Fetch all host and container live telemetry metrics in parallel.
 */
export async function fetchLiveHostMetrics(): Promise<HostLiveMetrics> {
  const [cpuRes, memPercentRes, memTotalRes, memUsedRes, containerCpuRes, containerMemRes] =
    await Promise.allSettled([
      fetchPrometheusQuery(PROM_QUERIES.CPU_USAGE),
      fetchPrometheusQuery(PROM_QUERIES.MEM_USAGE_PERCENT),
      fetchPrometheusQuery(PROM_QUERIES.MEM_TOTAL),
      fetchPrometheusQuery(PROM_QUERIES.MEM_USED_BYTES),
      fetchPrometheusQuery(PROM_QUERIES.CONTAINER_CPU_RATE),
      fetchPrometheusQuery(PROM_QUERIES.CONTAINER_MEM_WORKING_SET),
    ]);

  const parseVectorValue = (
    settled: PromiseSettledResult<PrometheusResponse<VectorQueryData>>
  ): number | null => {
    if (settled.status === "fulfilled" && settled.value.status === "success") {
      const results = settled.value.data?.result;
      if (results && results.length > 0 && results[0]?.value?.[1]) {
        const parsed = parseFloat(results[0].value[1]);
        return isNaN(parsed) ? null : Math.round(parsed * 10) / 10;
      }
    }
    return null;
  };

  const parseRawNumber = (
    settled: PromiseSettledResult<PrometheusResponse<VectorQueryData>>
  ): number | null => {
    if (settled.status === "fulfilled" && settled.value.status === "success") {
      const results = settled.value.data?.result;
      if (results && results.length > 0 && results[0]?.value?.[1]) {
        const parsed = parseFloat(results[0].value[1]);
        return isNaN(parsed) ? null : parsed;
      }
    }
    return null;
  };

  return {
    cpuUsagePercent: parseVectorValue(cpuRes),
    memoryUsagePercent: parseVectorValue(memPercentRes),
    memoryTotalBytes: parseRawNumber(memTotalRes),
    memoryUsedBytes: parseRawNumber(memUsedRes),
    containerCpuPercent: parseVectorValue(containerCpuRes),
    containerMemoryBytes: parseRawNumber(containerMemRes),
    lastUpdated: new Date().toLocaleTimeString(),
  };
}

/**
 * Fetch comprehensive host and container infrastructure metrics.
 */
export async function fetchDetailedHostMetrics(): Promise<DetailedHostMetrics> {
  const [
    cpuRes,
    coresRes,
    idleRes,
    userRes,
    systemRes,
    memTotalRes,
    memAvailRes,
    memUsedRes,
    memFreeRes,
    memPercentRes,
    bootTimeRes,
    containerCoresRes,
    containerCpuPercentRes,
    containerMemRes,
    containerLimitRes,
    targetsRes,
  ] = await Promise.allSettled([
    fetchPrometheusQuery(PROM_QUERIES.CPU_USAGE),
    fetchPrometheusQuery(PROM_QUERIES.CPU_CORES),
    fetchPrometheusQuery(PROM_QUERIES.CPU_IDLE_PERCENT),
    fetchPrometheusQuery(PROM_QUERIES.CPU_USER_PERCENT),
    fetchPrometheusQuery(PROM_QUERIES.CPU_SYSTEM_PERCENT),
    fetchPrometheusQuery(PROM_QUERIES.MEM_TOTAL),
    fetchPrometheusQuery(PROM_QUERIES.MEM_AVAILABLE),
    fetchPrometheusQuery(PROM_QUERIES.MEM_USED_BYTES),
    fetchPrometheusQuery(PROM_QUERIES.MEM_FREE),
    fetchPrometheusQuery(PROM_QUERIES.MEM_USAGE_PERCENT),
    fetchPrometheusQuery(PROM_QUERIES.HOST_BOOT_TIME),
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_CPU_CORES),
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_CPU_RATE),
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_MEM_WORKING_SET),
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_MEM_LIMIT),
    fetchPrometheusTargets(),
  ]);

  const parseNumber = (
    settled: PromiseSettledResult<PrometheusResponse<VectorQueryData>>
  ): number | null => {
    if (settled.status === "fulfilled" && settled.value.status === "success") {
      const results = settled.value.data?.result;
      if (results && results.length > 0 && results[0]?.value?.[1]) {
        const parsed = parseFloat(results[0].value[1]);
        return isNaN(parsed) ? null : Math.round(parsed * 10) / 10;
      }
    }
    return null;
  };

  const parseRaw = (
    settled: PromiseSettledResult<PrometheusResponse<VectorQueryData>>
  ): number | null => {
    if (settled.status === "fulfilled" && settled.value.status === "success") {
      const results = settled.value.data?.result;
      if (results && results.length > 0 && results[0]?.value?.[1]) {
        const parsed = parseFloat(results[0].value[1]);
        return isNaN(parsed) ? null : parsed;
      }
    }
    return null;
  };

  const bootTime = parseRaw(bootTimeRes);
  const nowSec = Math.floor(Date.now() / 1000);
  const uptimeSeconds = bootTime ? Math.max(0, nowSec - bootTime) : null;

  let nodeExporterStatus: "up" | "down" | "unknown" = "unknown";
  let cadvisorStatus: "up" | "down" | "unknown" = "unknown";

  if (targetsRes.status === "fulfilled" && targetsRes.value.status === "success") {
    const targets = targetsRes.value.data?.activeTargets || [];
    const nodeTarget = targets.find((t) => t.labels?.job === "node-exporter");
    if (nodeTarget) nodeExporterStatus = nodeTarget.health;

    const cadvisorTarget = targets.find((t) => t.labels?.job === "cadvisor");
    if (cadvisorTarget) cadvisorStatus = cadvisorTarget.health;
  }

  const containerMemWorking = parseRaw(containerMemRes);
  const containerLimit = parseRaw(containerLimitRes);
  const containerMemPercent =
    containerMemWorking && containerLimit && containerLimit > 0
      ? Math.round((containerMemWorking / containerLimit) * 1000) / 10
      : null;

  return {
    cpuUsagePercent: parseNumber(cpuRes),
    cpuIdlePercent: parseNumber(idleRes),
    cpuUserPercent: parseNumber(userRes),
    cpuSystemPercent: parseNumber(systemRes),
    cpuCoreCount: parseRaw(coresRes),
    memoryTotalBytes: parseRaw(memTotalRes),
    memoryAvailableBytes: parseRaw(memAvailRes),
    memoryUsedBytes: parseRaw(memUsedRes),
    memoryFreeBytes: parseRaw(memFreeRes),
    memoryUsagePercent: parseNumber(memPercentRes),
    hostBootTime: bootTime,
    hostUptimeSeconds: uptimeSeconds,
    containerCpuCores: parseRaw(containerCoresRes),
    containerCpuPercent: parseNumber(containerCpuPercentRes),
    containerMemoryWorkingSetBytes: containerMemWorking,
    containerMemoryLimitBytes: containerLimit,
    containerMemoryPercent: containerMemPercent,
    nodeExporterStatus,
    cadvisorStatus,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}

/**
 * Returns workloads observed through actual cAdvisor metrics.
 */
export async function fetchObservedContainers(): Promise<ContainerObservedItem[]> {
  const [cpuRes, memRes, limitRes] = await Promise.allSettled([
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_CPU_RATE),
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_MEM_WORKING_SET),
    fetchPrometheusQuery(PROM_QUERIES.CONTAINER_MEM_LIMIT),
  ]);

  const parseValue = (
    settled: PromiseSettledResult<PrometheusResponse<VectorQueryData>>
  ): number | null => {
    if (settled.status === "fulfilled" && settled.value.status === "success") {
      const results = settled.value.data?.result;
      if (results && results.length > 0 && results[0]?.value?.[1]) {
        const val = parseFloat(results[0].value[1]);
        return isNaN(val) ? null : val;
      }
    }
    return null;
  };

  const cpuPercent = parseValue(cpuRes);
  const memBytes = parseValue(memRes);
  const limitBytes = parseValue(limitRes);

  const items: ContainerObservedItem[] = [];

  if (memBytes !== null || cpuPercent !== null) {
    items.push({
      id: "root-runtime",
      name: "Root Container Runtime (cAdvisor cgroup /)",
      cgroup: "/",
      cpuUsagePercent: cpuPercent !== null ? Math.round(cpuPercent * 10) / 10 : null,
      cpuCores: cpuPercent !== null ? Math.round((cpuPercent / 100) * 100) / 100 : null,
      memoryWorkingSetBytes: memBytes,
      memoryLimitBytes: limitBytes,
      memoryPercent:
        memBytes !== null && limitBytes && limitBytes > 0
          ? Math.round((memBytes / limitBytes) * 1000) / 10
          : null,
      status: "active",
      metricAvailability: "LIVE — cAdvisor (Root cgroup)",
      note: "Aggregated Docker runtime workload measured at top-level cgroup",
    });
  }

  return items;
}

/**
 * Fetches and aggregates Prometheus Target information.
 */
export async function fetchTargetSummary(): Promise<TargetSummary | null> {
  try {
    const res = await fetchPrometheusTargets();
    if (res.status !== "success" || !res.data) {
      return null;
    }

    const activeTargets = res.data.activeTargets || [];
    const upCount = activeTargets.filter((t) => t.health === "up").length;
    const downCount = activeTargets.filter((t) => t.health === "down").length;
    const unknownCount = activeTargets.length - upCount - downCount;
    const healthPercentage =
      activeTargets.length > 0
        ? Math.round((upCount / activeTargets.length) * 100)
        : 0;

    return {
      total: activeTargets.length,
      up: upCount,
      down: downCount,
      unknown: unknownCount,
      healthPercentage,
      targets: activeTargets,
    };
  } catch (err) {
    return null;
  }
}

/**
 * Fetches live Blackbox application health for MovieFlow frontend and Django backend.
 */
export async function fetchApplicationHealthData(): Promise<ApplicationSummaryData> {
  const [successRes, durationRes, statusCodeRes, phasesRes, availRes, targetsRes] =
    await Promise.allSettled([
      fetchPrometheusQuery(PROM_QUERIES.PROBE_SUCCESS),
      fetchPrometheusQuery(PROM_QUERIES.PROBE_DURATION_SECONDS),
      fetchPrometheusQuery(PROM_QUERIES.PROBE_HTTP_STATUS_CODE),
      fetchPrometheusQuery(PROM_QUERIES.PROBE_HTTP_DURATION_PHASES),
      fetchPrometheusQuery(PROM_QUERIES.PROBE_AVAILABILITY_PERCENT_30M),
      fetchPrometheusTargets(),
    ]);

  const getMetricResults = (
    settled: PromiseSettledResult<PrometheusResponse<VectorQueryData>>
  ): VectorQueryData["result"] => {
    if (settled.status === "fulfilled" && settled.value.status === "success") {
      return settled.value.data?.result || [];
    }
    return [];
  };

  const successList = getMetricResults(successRes);
  const durationList = getMetricResults(durationRes);
  const statusList = getMetricResults(statusCodeRes);
  const phasesList = getMetricResults(phasesRes);
  const availList = getMetricResults(availRes);

  let blackboxExporterUp = false;
  let frontendTarget: (typeof targetsRes extends PromiseSettledResult<infer R> ? R extends PrometheusResponse<PrometheusTargetsData> ? PrometheusTargetsData["activeTargets"][0] : never : never) | undefined;
  let backendTarget: (typeof targetsRes extends PromiseSettledResult<infer R> ? R extends PrometheusResponse<PrometheusTargetsData> ? PrometheusTargetsData["activeTargets"][0] : never : never) | undefined;

  if (targetsRes.status === "fulfilled" && targetsRes.value.status === "success") {
    const targets = targetsRes.value.data?.activeTargets || [];
    const bbTarget = targets.find((t) => t.labels?.job === "blackbox-exporter");
    if (bbTarget && bbTarget.health === "up") blackboxExporterUp = true;

    frontendTarget = targets.find(
      (t) => t.labels?.instance === "http://frontend:3000/api/health" || t.scrapeUrl?.includes("frontend:3000")
    );
    backendTarget = targets.find(
      (t) => t.labels?.instance === "http://backend:8000/api/core/health/" || t.scrapeUrl?.includes("backend:8000")
    );
  }

  const parseTargetMetric = (
    instanceSubstring: string,
    id: "frontend" | "backend",
    name: string,
    targetUrl: string,
    targetInfo?: typeof frontendTarget
  ): ApplicationHealthItem => {
    const successItem = successList.find((r) => r.metric?.instance?.includes(instanceSubstring));
    const durationItem = durationList.find((r) => r.metric?.instance?.includes(instanceSubstring));
    const statusItem = statusList.find((r) => r.metric?.instance?.includes(instanceSubstring));
    const availItem = availList.find((r) => r.metric?.instance?.includes(instanceSubstring));

    const isSuccess = successItem?.value?.[1] === "1";
    const statusCode = statusItem?.value?.[1] ? parseInt(statusItem.value[1], 10) : null;
    const durationSec = durationItem?.value?.[1] ? parseFloat(durationItem.value[1]) : null;
    const durationMs = durationSec !== null && !isNaN(durationSec) ? Math.round(durationSec * 1000 * 10) / 10 : null;
    const availPercent = availItem?.value?.[1] ? Math.round(parseFloat(availItem.value[1]) * 10) / 10 : null;

    // Phases
    const phases = phasesList.filter((r) => r.metric?.instance?.includes(instanceSubstring));
    const getPhaseMs = (phaseName: string): number | null => {
      const p = phases.find((r) => r.metric?.phase === phaseName);
      if (p?.value?.[1]) {
        const val = parseFloat(p.value[1]);
        return isNaN(val) ? null : Math.round(val * 1000 * 10) / 10;
      }
      return null;
    };

    const status: "up" | "down" | "unknown" =
      successItem !== undefined
        ? isSuccess && statusCode === 200
          ? "up"
          : "down"
        : targetInfo
        ? targetInfo.health === "up"
          ? "up"
          : "down"
        : "unknown";

    const lastProbeTime = targetInfo?.lastScrape
      ? new Date(targetInfo.lastScrape).toLocaleTimeString()
      : new Date().toLocaleTimeString();

    const scrapeDurationMs = targetInfo?.lastScrapeDuration
      ? Math.round(targetInfo.lastScrapeDuration * 1000)
      : null;

    return {
      id,
      name,
      targetUrl,
      status,
      probeSuccess: isSuccess,
      httpStatusCode: statusCode,
      durationMs,
      dnsLookupMs: getPhaseMs("resolve"),
      connectMs: getPhaseMs("connect"),
      processingMs: getPhaseMs("processing"),
      transferMs: getPhaseMs("transfer"),
      availabilityPercent: availPercent,
      lastProbeTime,
      scrapeDurationMs,
      prometheusTargetUp: targetInfo?.health === "up",
    };
  };

  const frontend = parseTargetMetric(
    "frontend:3000",
    "frontend",
    "MovieFlow Frontend",
    "http://frontend:3000/api/health",
    frontendTarget
  );

  const backend = parseTargetMetric(
    "backend:8000",
    "backend",
    "MovieFlow Django Backend",
    "http://backend:8000/api/core/health/",
    backendTarget
  );

  const allHealthy = frontend.status === "up" && backend.status === "up";

  return {
    frontend,
    backend,
    blackboxExporterUp,
    allHealthy,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}

/**
 * Fetches time-series response latency comparison for Frontend and Backend.
 */
export async function fetchApplicationLatencyTrends(
  range: "30m" | "60m" | "6h"
): Promise<ApplicationLatencyPoint[] | null> {
  const now = Math.floor(Date.now() / 1000);
  let durationSeconds = 3600; // default 60m
  let step = "15s";

  if (range === "30m") {
    durationSeconds = 1800;
    step = "15s";
  } else if (range === "60m") {
    durationSeconds = 3600;
    step = "30s";
  } else if (range === "6h") {
    durationSeconds = 21600;
    step = "2m";
  }

  const start = now - durationSeconds;

  try {
    const res = await fetchPrometheusQueryRange(
      PROM_QUERIES.PROBE_DURATION_SECONDS,
      start,
      now,
      step
    );

    if (res.status !== "success" || !res.data) {
      return null;
    }

    const seriesList = res.data.result || [];
    const frontendSeries = seriesList.find((s) => s.metric?.instance?.includes("frontend:3000"));
    const backendSeries = seriesList.find((s) => s.metric?.instance?.includes("backend:8000"));

    const timeMap = new Map<number, ApplicationLatencyPoint>();

    const formatTimeLabel = (timestampSec: number): string => {
      const d = new Date(timestampSec * 1000);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    };

    frontendSeries?.values?.forEach(([ts, val]) => {
      const parsedSec = parseFloat(val);
      const ms = isNaN(parsedSec) ? null : Math.round(parsedSec * 1000 * 10) / 10;
      timeMap.set(ts, {
        timestamp: ts,
        time: formatTimeLabel(ts),
        frontendMs: ms,
        backendMs: null,
      });
    });

    backendSeries?.values?.forEach(([ts, val]) => {
      const parsedSec = parseFloat(val);
      const ms = isNaN(parsedSec) ? null : Math.round(parsedSec * 1000 * 10) / 10;
      const existing = timeMap.get(ts);
      if (existing) {
        existing.backendMs = ms;
      } else {
        timeMap.set(ts, {
          timestamp: ts,
          time: formatTimeLabel(ts),
          frontendMs: null,
          backendMs: ms,
        });
      }
    });

    const sorted = Array.from(timeMap.values()).sort((a, b) => a.timestamp - b.timestamp);
    return sorted;
  } catch (err) {
    return null;
  }
}

/**
 * Fetches range time-series for CPU, Memory, Container CPU, and Container Memory.
 */
export async function fetchLiveResourceTrends(
  range: "30m" | "60m" | "6h"
): Promise<TimeSeriesPoint[] | null> {
  const now = Math.floor(Date.now() / 1000);
  let durationSeconds = 3600; // default 60m
  let step = "15s";

  if (range === "30m") {
    durationSeconds = 1800;
    step = "15s";
  } else if (range === "60m") {
    durationSeconds = 3600;
    step = "30s";
  } else if (range === "6h") {
    durationSeconds = 21600;
    step = "2m";
  }

  const start = now - durationSeconds;

  try {
    const [cpuRangeRes, memRangeRes, containerRangeRes, containerMemRangeRes] =
      await Promise.allSettled([
        fetchPrometheusQueryRange(PROM_QUERIES.CPU_USAGE, start, now, step),
        fetchPrometheusQueryRange(PROM_QUERIES.MEM_USAGE_PERCENT, start, now, step),
        fetchPrometheusQueryRange(PROM_QUERIES.CONTAINER_CPU_RATE, start, now, step),
        fetchPrometheusQueryRange(PROM_QUERIES.CONTAINER_MEM_WORKING_SET, start, now, step),
      ]);

    const getMatrixValues = (
      settled: PromiseSettledResult<PrometheusResponse<MatrixQueryData>>
    ): [number, string][] => {
      if (settled.status === "fulfilled" && settled.value.status === "success") {
        return settled.value.data?.result?.[0]?.values || [];
      }
      return [];
    };

    const cpuPoints = getMatrixValues(cpuRangeRes);
    const memPoints = getMatrixValues(memRangeRes);
    const containerPoints = getMatrixValues(containerRangeRes);
    const containerMemPoints = getMatrixValues(containerMemRangeRes);

    if (cpuPoints.length === 0 && memPoints.length === 0 && containerPoints.length === 0) {
      return null;
    }

    const timeMap = new Map<number, TimeSeriesPoint>();

    const formatTimeLabel = (timestampSec: number): string => {
      const d = new Date(timestampSec * 1000);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    };

    cpuPoints.forEach(([ts, val]) => {
      const parsed = parseFloat(val);
      const rounded = isNaN(parsed) ? null : Math.round(parsed * 10) / 10;
      timeMap.set(ts, {
        timestamp: ts,
        time: formatTimeLabel(ts),
        cpu: rounded,
        memory: null,
        containers: null,
        containerMemory: null,
      });
    });

    memPoints.forEach(([ts, val]) => {
      const parsed = parseFloat(val);
      const rounded = isNaN(parsed) ? null : Math.round(parsed * 10) / 10;
      const existing = timeMap.get(ts);
      if (existing) {
        existing.memory = rounded;
      } else {
        timeMap.set(ts, {
          timestamp: ts,
          time: formatTimeLabel(ts),
          cpu: null,
          memory: rounded,
          containers: null,
          containerMemory: null,
        });
      }
    });

    containerPoints.forEach(([ts, val]) => {
      const parsed = parseFloat(val);
      const rounded = isNaN(parsed) ? null : Math.round(parsed * 10) / 10;
      const existing = timeMap.get(ts);
      if (existing) {
        existing.containers = rounded;
      } else {
        timeMap.set(ts, {
          timestamp: ts,
          time: formatTimeLabel(ts),
          cpu: null,
          memory: null,
          containers: rounded,
          containerMemory: null,
        });
      }
    });

    containerMemPoints.forEach(([ts, val]) => {
      const parsed = parseFloat(val);
      const inGb = isNaN(parsed) ? null : Math.round((parsed / (1024 * 1024 * 1024)) * 100) / 100;
      const existing = timeMap.get(ts);
      if (existing) {
        existing.containerMemory = inGb;
      } else {
        timeMap.set(ts, {
          timestamp: ts,
          time: formatTimeLabel(ts),
          cpu: null,
          memory: null,
          containers: null,
          containerMemory: inGb,
        });
      }
    });

    const sorted = Array.from(timeMap.values()).sort((a, b) => a.timestamp - b.timestamp);
    return sorted;
  } catch (err) {
    return null;
  }
}
