export interface PrometheusSuccessResponse<T> {
  status: "success";
  data: T;
}

export interface PrometheusErrorResponse {
  status: "error";
  errorType: string;
  error: string;
}

export type PrometheusResponse<T> = PrometheusSuccessResponse<T> | PrometheusErrorResponse;

export interface VectorMetricResult {
  metric: Record<string, string>;
  value: [number, string]; // [timestamp, string_value]
}

export interface MatrixMetricResult {
  metric: Record<string, string>;
  values: [number, string][]; // array of [timestamp, string_value]
}

export interface VectorQueryData {
  resultType: "vector";
  result: VectorMetricResult[];
}

export interface MatrixQueryData {
  resultType: "matrix";
  result: MatrixMetricResult[];
}

export interface PrometheusTarget {
  discoveredLabels: Record<string, string>;
  labels: Record<string, string>;
  scrapePool: string;
  scrapeUrl: string;
  globalUrl: string;
  lastError: string;
  lastScrape: string;
  lastScrapeDuration: number;
  health: "up" | "down" | "unknown";
  scrapeInterval: string;
  scrapeTimeout: string;
}

export interface PrometheusTargetsData {
  activeTargets: PrometheusTarget[];
  droppedTargets: unknown[];
  droppedTargetCounts: Record<string, number>;
}

export interface HostLiveMetrics {
  cpuUsagePercent: number | null;
  memoryUsagePercent: number | null;
  memoryTotalBytes: number | null;
  memoryUsedBytes: number | null;
  containerCpuPercent: number | null;
  containerMemoryBytes: number | null;
  lastUpdated: string;
}

export interface DetailedHostMetrics {
  cpuUsagePercent: number | null;
  cpuIdlePercent: number | null;
  cpuUserPercent: number | null;
  cpuSystemPercent: number | null;
  cpuCoreCount: number | null;
  memoryTotalBytes: number | null;
  memoryAvailableBytes: number | null;
  memoryUsedBytes: number | null;
  memoryFreeBytes: number | null;
  memoryUsagePercent: number | null;
  hostBootTime: number | null;
  hostUptimeSeconds: number | null;
  containerCpuCores: number | null;
  containerCpuPercent: number | null;
  containerMemoryWorkingSetBytes: number | null;
  containerMemoryLimitBytes: number | null;
  containerMemoryPercent: number | null;
  nodeExporterStatus: "up" | "down" | "unknown";
  cadvisorStatus: "up" | "down" | "unknown";
  lastUpdated: string;
}

export interface ContainerObservedItem {
  id: string;
  name: string;
  cgroup: string;
  cpuUsagePercent: number | null;
  cpuCores: number | null;
  memoryWorkingSetBytes: number | null;
  memoryLimitBytes: number | null;
  memoryPercent: number | null;
  status: "active" | "idle" | "unavailable";
  metricAvailability: string;
  note: string;
}

export interface ApplicationHealthItem {
  id: "frontend" | "backend";
  name: string;
  targetUrl: string;
  status: "up" | "down" | "unknown";
  probeSuccess: boolean;
  httpStatusCode: number | null;
  durationMs: number | null;
  dnsLookupMs: number | null;
  connectMs: number | null;
  processingMs: number | null;
  transferMs: number | null;
  availabilityPercent: number | null;
  lastProbeTime: string;
  scrapeDurationMs: number | null;
  prometheusTargetUp: boolean;
}

export interface ApplicationSummaryData {
  frontend: ApplicationHealthItem | null;
  backend: ApplicationHealthItem | null;
  blackboxExporterUp: boolean;
  allHealthy: boolean;
  lastUpdated: string;
}

export interface ApplicationLatencyPoint {
  timestamp: number;
  time: string;
  frontendMs: number | null;
  backendMs: number | null;
}

export interface TargetSummary {
  total: number;
  up: number;
  down: number;
  unknown: number;
  healthPercentage: number;
  targets: PrometheusTarget[];
}

export interface TimeSeriesPoint {
  timestamp: number;
  time: string;
  cpu: number | null;
  memory: number | null;
  containers: number | null;
  containerMemory?: number | null;
}
