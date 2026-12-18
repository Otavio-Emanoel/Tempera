import os from 'node:os';
import { env } from '../../config/env.js';

export interface HostServerMetrics {
  source: 'node-exporter' | 'container-fallback';
  hostname: string;
  uptimeSeconds: number;
  cpu: {
    usagePercent: number;
    cores: number;
    loadAvg1m: number;
    loadAvg5m: number;
    loadAvg15m: number;
  };
  memory: {
    totalMb: number;
    usedMb: number;
    availableMb: number;
    usagePercent: number;
  };
  disk: {
    mountpoint: string;
    totalGb: number;
    usedGb: number;
    availableGb: number;
    usagePercent: number;
  } | null;
}

export interface CpuSample {
  idleSeconds: number;
  totalSeconds: number;
}

const EXCLUDED_CPU_MODES = new Set(['guest', 'guest_nice']);
const IDLE_CPU_MODES = new Set(['idle', 'iowait']);

function parseLabels(rawLabels?: string): Record<string, string> {
  if (!rawLabels) return {};
  const labels: Record<string, string> = {};
  const regex = /([a-zA-Z_][a-zA-Z0-9_]*)="((?:\\.|[^"\\])*)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawLabels)) !== null) {
    labels[match[1]] = match[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return labels;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Faz o parse de métricas no formato Prometheus geradas pelo node_exporter.
 */
export function parseNodeExporterMetrics(
  prometheusText: string,
  previousCpuSample: CpuSample | null,
  nowMs: number = Date.now()
): { metrics: HostServerMetrics; cpuSample: CpuSample } {
  const cpuCores = new Set<string>();
  let cpuIdleSeconds = 0;
  let cpuTotalSeconds = 0;

  let memTotalBytes = 0;
  let memAvailableBytes = 0;
  let memFreeBytes = 0;
  let memBuffersBytes = 0;
  let memCachedBytes = 0;

  let load1 = 0;
  let load5 = 0;
  let load15 = 0;
  let bootTimeSeconds = 0;
  let hostname = os.hostname();

  const rootDiskCandidates: Array<{ fstype: string; size: number; avail: number }> = [];
  let rootAvailFallback = 0;
  let rootSizeFallback = 0;

  for (const rawLine of prometheusText.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const match = line.match(/^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{([^}]*)\})?\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?|[+-]?Inf|NaN)/);
    if (!match) continue;

    const [, metricName, rawLabels, rawValue] = match;
    const value = Number(rawValue);
    if (!Number.isFinite(value)) continue;

    const labels = parseLabels(rawLabels);

    switch (metricName) {
      case 'node_cpu_seconds_total': {
        if (labels.cpu) cpuCores.add(labels.cpu);
        const mode = labels.mode || '';
        if (!EXCLUDED_CPU_MODES.has(mode)) {
          cpuTotalSeconds += value;
          if (IDLE_CPU_MODES.has(mode)) {
            cpuIdleSeconds += value;
          }
        }
        break;
      }
      case 'node_memory_MemTotal_bytes':
        memTotalBytes = value;
        break;
      case 'node_memory_MemAvailable_bytes':
        memAvailableBytes = value;
        break;
      case 'node_memory_MemFree_bytes':
        memFreeBytes = value;
        break;
      case 'node_memory_Buffers_bytes':
        memBuffersBytes = value;
        break;
      case 'node_memory_Cached_bytes':
        memCachedBytes = value;
        break;
      case 'node_load1':
        load1 = value;
        break;
      case 'node_load5':
        load5 = value;
        break;
      case 'node_load15':
        load15 = value;
        break;
      case 'node_boot_time_seconds':
        bootTimeSeconds = value;
        break;
      case 'node_uname_info':
        if (labels.nodename) hostname = labels.nodename;
        break;
      case 'node_filesystem_size_bytes':
        if (labels.mountpoint === '/') {
          rootSizeFallback = Math.max(rootSizeFallback, value);
          const existing = rootDiskCandidates.find((c) => c.fstype === (labels.fstype || ''));
          if (existing) existing.size = value;
          else rootDiskCandidates.push({ fstype: labels.fstype || '', size: value, avail: 0 });
        }
        break;
      case 'node_filesystem_avail_bytes':
        if (labels.mountpoint === '/') {
          rootAvailFallback = Math.max(rootAvailFallback, value);
          const existing = rootDiskCandidates.find((c) => c.fstype === (labels.fstype || ''));
          if (existing) existing.avail = value;
          else rootDiskCandidates.push({ fstype: labels.fstype || '', size: 0, avail: value });
        }
        break;
    }
  }

  const cores = Math.max(cpuCores.size, 1);
  let cpuUsagePercent = 0;

  if (previousCpuSample) {
    const totalDelta = cpuTotalSeconds - previousCpuSample.totalSeconds;
    const idleDelta = cpuIdleSeconds - previousCpuSample.idleSeconds;
    if (totalDelta > 0) {
      cpuUsagePercent = Math.min(100, Math.max(0, ((totalDelta - idleDelta) / totalDelta) * 100));
    }
  } else if (load1 > 0) {
    cpuUsagePercent = Math.min(100, Math.max(0, (load1 / cores) * 100));
  }

  const effectiveAvailBytes =
    memAvailableBytes > 0 ? memAvailableBytes : memFreeBytes + memBuffersBytes + memCachedBytes;
  const memUsedBytes = Math.max(0, memTotalBytes - effectiveAvailBytes);
  const memUsagePercent = memTotalBytes > 0 ? (memUsedBytes / memTotalBytes) * 100 : 0;

  const preferredDisk =
    rootDiskCandidates.find((c) => c.fstype !== 'rootfs' && c.size > 0) ||
    rootDiskCandidates.find((c) => c.size > 0);
  const diskSizeBytes = preferredDisk?.size || rootSizeFallback;
  const diskAvailBytes = preferredDisk?.avail || rootAvailFallback;
  const diskUsedBytes = Math.max(0, diskSizeBytes - diskAvailBytes);

  const uptimeSeconds = bootTimeSeconds > 0 ? Math.max(0, Math.floor(nowMs / 1000 - bootTimeSeconds)) : 0;

  return {
    cpuSample: { idleSeconds: cpuIdleSeconds, totalSeconds: cpuTotalSeconds },
    metrics: {
      source: 'node-exporter',
      hostname,
      uptimeSeconds,
      cpu: {
        usagePercent: roundTo(cpuUsagePercent, 1),
        cores,
        loadAvg1m: roundTo(load1, 2),
        loadAvg5m: roundTo(load5, 2),
        loadAvg15m: roundTo(load15, 2),
      },
      memory: {
        totalMb: roundTo(memTotalBytes / (1024 * 1024), 0),
        usedMb: roundTo(memUsedBytes / (1024 * 1024), 0),
        availableMb: roundTo(effectiveAvailBytes / (1024 * 1024), 0),
        usagePercent: roundTo(memUsagePercent, 1),
      },
      disk:
        diskSizeBytes > 0
          ? {
              mountpoint: '/',
              totalGb: roundTo(diskSizeBytes / (1024 * 1024 * 1024), 2),
              usedGb: roundTo(diskUsedBytes / (1024 * 1024 * 1024), 2),
              availableGb: roundTo(diskAvailBytes / (1024 * 1024 * 1024), 2),
              usagePercent: roundTo((diskUsedBytes / diskSizeBytes) * 100, 1),
            }
          : null,
    },
  };
}

export class HostMetricsService {
  private previousCpuSample: CpuSample | null = null;
  private previousOsCpuSample: CpuSample | null = null;

  private getContainerFallbackMetrics(): HostServerMetrics {
    const cpus = os.cpus();
    let idleMs = 0;
    let totalMs = 0;
    for (const cpu of cpus) {
      idleMs += cpu.times.idle;
      totalMs += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
    }

    const currentSample: CpuSample = { idleSeconds: idleMs / 1000, totalSeconds: totalMs / 1000 };
    const [load1 = 0, load5 = 0, load15 = 0] = os.loadavg();
    const cores = Math.max(cpus.length, 1);

    let cpuUsagePercent = Math.min(100, (load1 / cores) * 100);
    if (this.previousOsCpuSample) {
      const totalDelta = currentSample.totalSeconds - this.previousOsCpuSample.totalSeconds;
      const idleDelta = currentSample.idleSeconds - this.previousOsCpuSample.idleSeconds;
      if (totalDelta > 0) {
        cpuUsagePercent = Math.min(100, Math.max(0, ((totalDelta - idleDelta) / totalDelta) * 100));
      }
    }
    this.previousOsCpuSample = currentSample;

    const totalBytes = os.totalmem();
    const freeBytes = os.freemem();
    const usedBytes = Math.max(0, totalBytes - freeBytes);

    return {
      source: 'container-fallback',
      hostname: os.hostname(),
      uptimeSeconds: Math.floor(os.uptime()),
      cpu: {
        usagePercent: roundTo(cpuUsagePercent, 1),
        cores,
        loadAvg1m: roundTo(load1, 2),
        loadAvg5m: roundTo(load5, 2),
        loadAvg15m: roundTo(load15, 2),
      },
      memory: {
        totalMb: roundTo(totalBytes / (1024 * 1024), 0),
        usedMb: roundTo(usedBytes / (1024 * 1024), 0),
        availableMb: roundTo(freeBytes / (1024 * 1024), 0),
        usagePercent: totalBytes > 0 ? roundTo((usedBytes / totalBytes) * 100, 1) : 0,
      },
      disk: null,
    };
  }

  async getHostMetrics(): Promise<HostServerMetrics> {
    if (!env.HOST_METRICS_URL) {
      return this.getContainerFallbackMetrics();
    }

    try {
      const response = await fetch(env.HOST_METRICS_URL, {
        signal: AbortSignal.timeout(1500),
      });

      if (!response.ok) {
        return this.getContainerFallbackMetrics();
      }

      const text = await response.text();
      const parsed = parseNodeExporterMetrics(text, this.previousCpuSample, Date.now());
      this.previousCpuSample = parsed.cpuSample;
      return parsed.metrics;
    } catch {
      return this.getContainerFallbackMetrics();
    }
  }

  reset() {
    this.previousCpuSample = null;
    this.previousOsCpuSample = null;
  }
}

export const hostMetricsService = new HostMetricsService();
