export interface LatencyPercentiles {
  p50: number;
  p95: number;
  p99: number;
  avg: number;
}

export interface RouteUsageStat {
  method: string;
  route: string;
  count: number;
  errorCount: number;
  avgLatencyMs: number;
}

export interface TrafficTimelinePoint {
  timestamp: string;
  requests: number;
  errors: number;
  avgLatencyMs: number;
}

export interface AdminMetricsSummary {
  uptimeSeconds: number;
  timestamp: string;
  memoryUsage: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  http: {
    totalRequests: number;
    status2xx: number;
    status3xx: number;
    status4xx: number;
    status5xx: number;
    requestsPerSecond: number;
    latencyMs: LatencyPercentiles;
    topRoutes: RouteUsageStat[];
    timeline: TrafficTimelinePoint[];
  };
  users: {
    activeLast5m: number;
  };
  security: {
    totalBlocked: number;
    byReason: Record<string, number>;
  };
  ai: {
    totalOperations: number;
    successRatePercent: number;
    avgDurationMs: number;
    byProvider: Record<string, number>;
  };
  jobs: {
    totalJobs: number;
    completed: number;
    failed: number;
    avgDurationMs: number;
    byType: Record<string, number>;
  };
}

export class MetricsCollector {
  private httpRequests = new Map<string, number>();
  private httpLatenciesMs: number[] = [];
  private routeStats = new Map<string, { method: string; route: string; count: number; errorCount: number; totalDurationMs: number }>();
  private trafficBuckets = new Map<number, { requests: number; errors: number; totalLatencyMs: number }>();
  private activeUsers = new Map<string, number>();
  private securityEvents = new Map<string, number>();
  private aiOperations = new Map<string, number>();
  private aiLatenciesMs: number[] = [];
  private jobExecutions = new Map<string, number>();
  private jobLatenciesMs: number[] = [];

  private readonly maxLatencySamples = 1000; // Ring buffer de amostras de latência
  private readonly bucketSizeMs = 2000; // Buckets de 2 segundos para série temporal ao vivo
  private readonly timelineBucketsCount = 30; // Últimos 60 segundos
  private readonly activeUserWindowMs = 5 * 60 * 1000; // 5 minutos

  /**
   * Registra a conclusão de uma requisição HTTP.
   */
  recordHttpRequest(method: string, route: string, statusCode: number, durationSeconds: number, nowMs: number = Date.now()) {
    const upperMethod = method.toUpperCase();
    const sanitizedRoute = route || 'unknown';
    const key = `${upperMethod}:${sanitizedRoute}:${statusCode}`;
    this.httpRequests.set(key, (this.httpRequests.get(key) || 0) + 1);

    const durationMs = durationSeconds * 1000;
    this.httpLatenciesMs.push(durationMs);
    if (this.httpLatenciesMs.length > this.maxLatencySamples) {
      this.httpLatenciesMs.shift();
    }

    const isError = statusCode >= 400;
    const routeKey = `${upperMethod}:${sanitizedRoute}`;
    const currentRouteStat = this.routeStats.get(routeKey) || {
      method: upperMethod,
      route: sanitizedRoute,
      count: 0,
      errorCount: 0,
      totalDurationMs: 0,
    };
    currentRouteStat.count += 1;
    if (isError) currentRouteStat.errorCount += 1;
    currentRouteStat.totalDurationMs += durationMs;
    this.routeStats.set(routeKey, currentRouteStat);

    const bucketId = Math.floor(nowMs / this.bucketSizeMs) * this.bucketSizeMs;
    const bucket = this.trafficBuckets.get(bucketId) || { requests: 0, errors: 0, totalLatencyMs: 0 };
    bucket.requests += 1;
    if (isError) bucket.errors += 1;
    bucket.totalLatencyMs += durationMs;
    this.trafficBuckets.set(bucketId, bucket);

    this.pruneTrafficBuckets(nowMs);
  }

  /**
   * Registra atividade recente de um usuário autenticado.
   */
  recordActiveUser(uid: string, nowMs: number = Date.now()) {
    if (!uid) return;
    this.activeUsers.set(uid, nowMs);
  }

  private pruneTrafficBuckets(nowMs: number) {
    const cutoff = nowMs - this.timelineBucketsCount * this.bucketSizeMs * 2;
    for (const bucketId of this.trafficBuckets.keys()) {
      if (bucketId < cutoff) {
        this.trafficBuckets.delete(bucketId);
      }
    }
  }

  private countActiveUsers(nowMs: number): number {
    const cutoff = nowMs - this.activeUserWindowMs;
    for (const [uid, lastSeen] of this.activeUsers.entries()) {
      if (lastSeen < cutoff) {
        this.activeUsers.delete(uid);
      }
    }
    return this.activeUsers.size;
  }

  /**
   * Registra um bloqueio ou anomalia pelo Security Shield ou Rate Limiting.
   */
  recordSecurityEvent(reason: string) {
    const key = reason.toLowerCase().replace(/\s+/g, '_');
    this.securityEvents.set(key, (this.securityEvents.get(key) || 0) + 1);
  }

  /**
   * Registra uma chamada ao subsistema de IA (Ollama/Gemini).
   */
  recordAiOperation(provider: string, operation: string, status: 'success' | 'error', durationMs: number) {
    const key = `${provider}:${operation}:${status}`;
    this.aiOperations.set(key, (this.aiOperations.get(key) || 0) + 1);

    this.aiLatenciesMs.push(durationMs);
    if (this.aiLatenciesMs.length > this.maxLatencySamples) {
      this.aiLatenciesMs.shift();
    }
  }

  /**
   * Registra a execução de um job assíncrono em background.
   */
  recordJobExecution(type: string, status: 'completed' | 'failed', durationMs: number) {
    const key = `${type}:${status}`;
    this.jobExecutions.set(key, (this.jobExecutions.get(key) || 0) + 1);

    this.jobLatenciesMs.push(durationMs);
    if (this.jobLatenciesMs.length > this.maxLatencySamples) {
      this.jobLatenciesMs.shift();
    }
  }

  /**
   * Calcula percentis de latência (p50, p95, p99 e média).
   */
  private calculatePercentiles(samples: number[]): LatencyPercentiles {
    if (samples.length === 0) {
      return { p50: 0, p95: 0, p99: 0, avg: 0 };
    }

    const sorted = [...samples].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, val) => acc + val, 0);

    const getIndex = (p: number) => Math.min(sorted.length - 1, Math.floor(sorted.length * p));

    return {
      p50: Number((sorted[getIndex(0.50)] || 0).toFixed(2)),
      p95: Number((sorted[getIndex(0.95)] || 0).toFixed(2)),
      p99: Number((sorted[getIndex(0.99)] || 0).toFixed(2)),
      avg: Number((sum / sorted.length).toFixed(2)),
    };
  }

  /**
   * Retorna o resumo consolidado de métricas em formato JSON para o painel Admin.
   */
  getAdminMetricsSummary(): AdminMetricsSummary {
    const mem = process.memoryUsage();
    let totalRequests = 0;
    let status2xx = 0;
    let status3xx = 0;
    let status4xx = 0;
    let status5xx = 0;

    this.httpRequests.forEach((count, key) => {
      totalRequests += count;
      const parts = key.split(':');
      const status = Number(parts[2] || 0);

      if (status >= 200 && status < 300) status2xx += count;
      else if (status >= 300 && status < 400) status3xx += count;
      else if (status >= 400 && status < 500) status4xx += count;
      else if (status >= 500) status5xx += count;
    });

    let totalBlocked = 0;
    const securityByReason: Record<string, number> = {};
    this.securityEvents.forEach((count, reason) => {
      totalBlocked += count;
      securityByReason[reason] = count;
    });

    let totalAi = 0;
    let totalAiSuccess = 0;
    const aiByProvider: Record<string, number> = {};

    this.aiOperations.forEach((count, key) => {
      totalAi += count;
      const [provider, , status] = key.split(':');
      if (status === 'success') totalAiSuccess += count;
      aiByProvider[provider] = (aiByProvider[provider] || 0) + count;
    });

    const aiLatencies = this.calculatePercentiles(this.aiLatenciesMs);

    let totalJobs = 0;
    let jobsCompleted = 0;
    let jobsFailed = 0;
    const jobsByType: Record<string, number> = {};

    this.jobExecutions.forEach((count, key) => {
      totalJobs += count;
      const [type, status] = key.split(':');
      if (status === 'completed') jobsCompleted += count;
      else if (status === 'failed') jobsFailed += count;
      jobsByType[type] = (jobsByType[type] || 0) + count;
    });

    const jobLatencies = this.calculatePercentiles(this.jobLatenciesMs);

    const nowMs = Date.now();
    const currentBucketId = Math.floor(nowMs / this.bucketSizeMs) * this.bucketSizeMs;
    const timeline: TrafficTimelinePoint[] = [];
    let recent10sRequests = 0;

    for (let i = this.timelineBucketsCount - 1; i >= 0; i -= 1) {
      const bucketId = currentBucketId - i * this.bucketSizeMs;
      const bucket = this.trafficBuckets.get(bucketId);
      const requests = bucket?.requests || 0;
      const errors = bucket?.errors || 0;
      const avgLatencyMs = bucket && bucket.requests > 0 ? Number((bucket.totalLatencyMs / bucket.requests).toFixed(2)) : 0;

      if (i < 5) {
        recent10sRequests += requests;
      }

      timeline.push({
        timestamp: new Date(bucketId).toISOString(),
        requests,
        errors,
        avgLatencyMs,
      });
    }

    const topRoutes: RouteUsageStat[] = Array.from(this.routeStats.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((stat) => ({
        method: stat.method,
        route: stat.route,
        count: stat.count,
        errorCount: stat.errorCount,
        avgLatencyMs: stat.count > 0 ? Number((stat.totalDurationMs / stat.count).toFixed(2)) : 0,
      }));

    return {
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date(nowMs).toISOString(),
      memoryUsage: {
        rssMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
        heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
        heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(2)),
      },
      http: {
        totalRequests,
        status2xx,
        status3xx,
        status4xx,
        status5xx,
        requestsPerSecond: Number((recent10sRequests / 10).toFixed(2)),
        latencyMs: this.calculatePercentiles(this.httpLatenciesMs),
        topRoutes,
        timeline,
      },
      users: {
        activeLast5m: this.countActiveUsers(nowMs),
      },
      security: {
        totalBlocked,
        byReason: securityByReason,
      },
      ai: {
        totalOperations: totalAi,
        successRatePercent: totalAi > 0 ? Number(((totalAiSuccess / totalAi) * 100).toFixed(1)) : 100,
        avgDurationMs: aiLatencies.avg,
        byProvider: aiByProvider,
      },
      jobs: {
        totalJobs,
        completed: jobsCompleted,
        failed: jobsFailed,
        avgDurationMs: jobLatencies.avg,
        byType: jobsByType,
      },
    };
  }

  /**
   * Exporta todas as métricas no formato padrão universal Prometheus / OpenMetrics.
   */
  getPrometheusFormat(): string {
    const mem = process.memoryUsage();
    const lines: string[] = [
      '# HELP process_uptime_seconds Tempo de atividade do processo em segundos',
      '# TYPE process_uptime_seconds gauge',
      `process_uptime_seconds ${process.uptime().toFixed(2)}`,
      '',
      '# HELP process_resident_memory_bytes Memoria residente (RSS) em bytes',
      '# TYPE process_resident_memory_bytes gauge',
      `process_resident_memory_bytes ${mem.rss}`,
      '',
      '# HELP process_heap_used_bytes Memoria Heap utilizada em bytes',
      '# TYPE process_heap_used_bytes gauge',
      `process_heap_used_bytes ${mem.heapUsed}`,
      '',
      '# HELP http_requests_total Total de requisicoes HTTP processadas',
      '# TYPE http_requests_total counter',
    ];

    if (this.httpRequests.size === 0) {
      lines.push('http_requests_total{method="GET",route="/health",status="200"} 0');
    } else {
      this.httpRequests.forEach((count, key) => {
        const [method, route, status] = key.split(':');
        lines.push(`http_requests_total{method="${method}",route="${route}",status="${status}"} ${count}`);
      });
    }

    lines.push(
      '',
      '# HELP security_blocked_events_total Total de eventos e ataques bloqueados pelo Security Shield',
      '# TYPE security_blocked_events_total counter'
    );

    if (this.securityEvents.size === 0) {
      lines.push('security_blocked_events_total{reason="none"} 0');
    } else {
      this.securityEvents.forEach((count, reason) => {
        lines.push(`security_blocked_events_total{reason="${reason}"} ${count}`);
      });
    }

    lines.push(
      '',
      '# HELP ai_operations_total Total de operacoes de IA executadas',
      '# TYPE ai_operations_total counter'
    );

    if (this.aiOperations.size === 0) {
      lines.push('ai_operations_total{provider="none",operation="none",status="none"} 0');
    } else {
      this.aiOperations.forEach((count, key) => {
        const [provider, operation, status] = key.split(':');
        lines.push(`ai_operations_total{provider="${provider}",operation="${operation}",status="${status}"} ${count}`);
      });
    }

    lines.push(
      '',
      '# HELP background_jobs_total Total de tarefas assincronas em background',
      '# TYPE background_jobs_total counter'
    );

    if (this.jobExecutions.size === 0) {
      lines.push('background_jobs_total{type="none",status="none"} 0');
    } else {
      this.jobExecutions.forEach((count, key) => {
        const [type, status] = key.split(':');
        lines.push(`background_jobs_total{type="${type}",status="${status}"} ${count}`);
      });
    }

    lines.push('');
    return lines.join('\n');
  }

  /**
   * Reseta os contadores para testes unitários.
   */
  reset() {
    this.httpRequests.clear();
    this.httpLatenciesMs = [];
    this.routeStats.clear();
    this.trafficBuckets.clear();
    this.activeUsers.clear();
    this.securityEvents.clear();
    this.aiOperations.clear();
    this.aiLatenciesMs = [];
    this.jobExecutions.clear();
    this.jobLatenciesMs = [];
  }
}

export const metricsCollector = new MetricsCollector();
