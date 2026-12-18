import { describe, it, expect } from 'vitest';
import { parseNodeExporterMetrics } from './hostMetrics.service.js';

const SAMPLE_EXPORTER_OUTPUT = `
# HELP node_cpu_seconds_total Seconds the CPUs spent in each mode.
# TYPE node_cpu_seconds_total counter
node_cpu_seconds_total{cpu="0",mode="idle"} 900
node_cpu_seconds_total{cpu="0",mode="user"} 80
node_cpu_seconds_total{cpu="0",mode="system"} 20
node_cpu_seconds_total{cpu="1",mode="idle"} 900
node_cpu_seconds_total{cpu="1",mode="user"} 80
node_cpu_seconds_total{cpu="1",mode="system"} 20
node_memory_MemTotal_bytes 8589934592
node_memory_MemAvailable_bytes 5368709120
node_load1 0.52
node_load5 0.44
node_load15 0.31
node_boot_time_seconds 1797600000
node_uname_info{machine="x86_64",nodename="tempera"} 1
node_filesystem_size_bytes{device="/dev/root",fstype="ext4",mountpoint="/"} 30064771072
node_filesystem_avail_bytes{device="/dev/root",fstype="ext4",mountpoint="/"} 6442450944
`;

describe('HostMetricsService (Parser Prometheus node_exporter)', () => {
  it('deve fazer parse de RAM, disco, hostname, load e uptime da VPS', () => {
    const nowMs = 1797603600 * 1000; // 1 hora depois do boot
    const { metrics, cpuSample } = parseNodeExporterMetrics(SAMPLE_EXPORTER_OUTPUT, null, nowMs);

    expect(metrics.source).toBe('node-exporter');
    expect(metrics.hostname).toBe('tempera');
    expect(metrics.uptimeSeconds).toBe(3600);
    expect(metrics.cpu.cores).toBe(2);
    expect(metrics.cpu.loadAvg1m).toBe(0.52);
    expect(metrics.memory.totalMb).toBe(8192);
    expect(metrics.memory.availableMb).toBe(5120);
    expect(metrics.memory.usedMb).toBe(3072);
    expect(metrics.memory.usagePercent).toBe(37.5);
    expect(metrics.disk).not.toBeNull();
    expect(metrics.disk?.totalGb).toBe(28);
    expect(metrics.disk?.availableGb).toBe(6);
    expect(metrics.disk?.usedGb).toBe(22);
    expect(cpuSample.totalSeconds).toBe(2000);
    expect(cpuSample.idleSeconds).toBe(1800);
  });

  it('deve calcular percentual exato de CPU entre duas amostras consecutivas', () => {
    const first = parseNodeExporterMetrics(SAMPLE_EXPORTER_OUTPUT, null, 1797603600 * 1000);

    // Simula +10s totais nos 2 cores, sendo +6s em idle e +4s ativos (40% CPU)
    const secondText = SAMPLE_EXPORTER_OUTPUT
      .replace('node_cpu_seconds_total{cpu="0",mode="idle"} 900', 'node_cpu_seconds_total{cpu="0",mode="idle"} 903')
      .replace('node_cpu_seconds_total{cpu="0",mode="user"} 80', 'node_cpu_seconds_total{cpu="0",mode="user"} 82')
      .replace('node_cpu_seconds_total{cpu="1",mode="idle"} 900', 'node_cpu_seconds_total{cpu="1",mode="idle"} 903')
      .replace('node_cpu_seconds_total{cpu="1",mode="user"} 80', 'node_cpu_seconds_total{cpu="1",mode="user"} 82');

    const second = parseNodeExporterMetrics(secondText, first.cpuSample, 1797603605 * 1000);
    expect(second.metrics.cpu.usagePercent).toBe(40);
  });
});
