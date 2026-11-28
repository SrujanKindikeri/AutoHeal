/**
 * PromQL Query Catalog
 * Uses verified metric names discovered from Node Exporter, cAdvisor, and Blackbox Exporter.
 */

export const PROM_QUERIES = {
  // Host CPU utilization percentage over 1-minute rate
  CPU_USAGE: "100 - (avg(rate(node_cpu_seconds_total{mode='idle'}[1m])) * 100)",

  // Host CPU core count
  CPU_CORES: "count(count by (cpu) (node_cpu_seconds_total))",

  // Host CPU idle percentage
  CPU_IDLE_PERCENT: "avg(rate(node_cpu_seconds_total{mode='idle'}[1m])) * 100",

  // Host CPU user percentage
  CPU_USER_PERCENT: "avg(rate(node_cpu_seconds_total{mode='user'}[1m])) * 100",

  // Host CPU system percentage
  CPU_SYSTEM_PERCENT: "avg(rate(node_cpu_seconds_total{mode='system'}[1m])) * 100",

  // Host Memory Total in bytes
  MEM_TOTAL: "node_memory_MemTotal_bytes",

  // Host Memory Available in bytes
  MEM_AVAILABLE: "node_memory_MemAvailable_bytes",

  // Host Memory Free in bytes
  MEM_FREE: "node_memory_MemFree_bytes",

  // Host Memory Usage calculated percentage
  MEM_USAGE_PERCENT: "(node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes) / node_memory_MemTotal_bytes * 100",

  // Host Memory Used in bytes
  MEM_USED_BYTES: "node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes",

  // Host Boot Time timestamp
  HOST_BOOT_TIME: "node_boot_time_seconds",

  // cAdvisor container CPU load rate in cores
  CONTAINER_CPU_CORES: "sum(rate(container_cpu_usage_seconds_total[1m]))",

  // cAdvisor container CPU load rate (normalized to percentage)
  CONTAINER_CPU_RATE: "sum(rate(container_cpu_usage_seconds_total[1m])) * 100",

  // cAdvisor container memory working set in bytes
  CONTAINER_MEM_WORKING_SET: "sum(container_memory_working_set_bytes)",

  // cAdvisor container spec memory limit in bytes
  CONTAINER_MEM_LIMIT: "sum(container_spec_memory_limit_bytes)",

  // Scrape Target UP/DOWN vector
  TARGETS_UP: "up",

  // Blackbox HTTP probe success vector (1 = healthy HTTP 2xx, 0 = failed)
  PROBE_SUCCESS: "probe_success{job='blackbox-http'}",

  // Blackbox HTTP probe total duration in seconds
  PROBE_DURATION_SECONDS: "probe_duration_seconds{job='blackbox-http'}",

  // Blackbox HTTP probe HTTP status code (e.g. 200)
  PROBE_HTTP_STATUS_CODE: "probe_http_status_code{job='blackbox-http'}",

  // Blackbox HTTP probe detailed duration breakdown by phase (connect, processing, resolve, transfer, tls)
  PROBE_HTTP_DURATION_PHASES: "probe_http_duration_seconds{job='blackbox-http'}",

  // Blackbox HTTP probe availability percentage over 30m
  PROBE_AVAILABILITY_PERCENT_30M: "avg_over_time(probe_success{job='blackbox-http'}[30m]) * 100",
} as const;

export type PromQueryKey = keyof typeof PROM_QUERIES;
