import { describe, it, expect, beforeEach } from 'vitest';
import { MetricsCollector } from './metrics.collector.js';

describe('MetricsCollector (Motor de Telemetria e Observabilidade)', () => {
  let collector: MetricsCollector;

  beforeEach(() => {
    collector = new MetricsCollector();
  });

  it('deve registrar requisições HTTP e calcular percentis de latência', () => {
    collector.recordHttpRequest('GET', '/api/recipes', 200, 0.05); // 50ms
    collector.recordHttpRequest('GET', '/api/recipes', 200, 0.10); // 100ms
    collector.recordHttpRequest('POST', '/api/recipes', 201, 0.20); // 200ms
    collector.recordHttpRequest('GET', '/api/recipes', 404, 0.01); // 10ms

    const summary = collector.getAdminMetricsSummary();
    expect(summary.http.totalRequests).toBe(4);
    expect(summary.http.status2xx).toBe(3);
    expect(summary.http.status4xx).toBe(1);
    expect(summary.http.status5xx).toBe(0);
    expect(summary.http.latencyMs.p50).toBeGreaterThan(0);
    expect(summary.http.latencyMs.avg).toBeGreaterThan(0);
  });

  it('deve registrar eventos de segurança do Security Shield', () => {
    collector.recordSecurityEvent('Prompt Injection');
    collector.recordSecurityEvent('Prompt Injection');
    collector.recordSecurityEvent('Prototype Pollution');
    collector.recordSecurityEvent('Rate Limit Exceeded');

    const summary = collector.getAdminMetricsSummary();
    expect(summary.security.totalBlocked).toBe(4);
    expect(summary.security.byReason['prompt_injection']).toBe(2);
    expect(summary.security.byReason['prototype_pollution']).toBe(1);
  });

  it('deve registrar operações de IA e calcular taxa de sucesso', () => {
    collector.recordAiOperation('ollama', 'fridge', 'success', 800);
    collector.recordAiOperation('ollama', 'fridge', 'success', 600);
    collector.recordAiOperation('gemini', 'tips', 'error', 1200);

    const summary = collector.getAdminMetricsSummary();
    expect(summary.ai.totalOperations).toBe(3);
    expect(summary.ai.successRatePercent).toBeCloseTo(66.7, 1);
    expect(summary.ai.byProvider['ollama']).toBe(2);
    expect(summary.ai.byProvider['gemini']).toBe(1);
    expect(summary.ai.avgDurationMs).toBeGreaterThan(0);
  });

  it('deve gerar métricas no formato padrão universal Prometheus / OpenMetrics', () => {
    collector.recordHttpRequest('GET', '/api/recipes', 200, 0.04);
    collector.recordSecurityEvent('rate_limit');
    collector.recordAiOperation('ollama', 'fridge', 'success', 500);

    const prometheusText = collector.getPrometheusFormat();

    expect(prometheusText).toContain('# HELP process_uptime_seconds');
    expect(prometheusText).toContain('# HELP http_requests_total');
    expect(prometheusText).toContain('http_requests_total{method="GET",route="/api/recipes",status="200"} 1');
    expect(prometheusText).toContain('# HELP security_blocked_events_total');
    expect(prometheusText).toContain('security_blocked_events_total{reason="rate_limit"} 1');
    expect(prometheusText).toContain('# HELP ai_operations_total');
    expect(prometheusText).toContain('ai_operations_total{provider="ollama",operation="fridge",status="success"} 1');
  });

  it('deve calcular topRoutes, timeline ao vivo, req/s e usuários ativos', () => {
    const now = Date.now();
    collector.recordHttpRequest('GET', '/api/recipes', 200, 0.04, now - 1000);
    collector.recordHttpRequest('GET', '/api/recipes', 200, 0.06, now);
    collector.recordHttpRequest('POST', '/api/ai/fridge', 500, 0.25, now);
    collector.recordActiveUser('user-1', now - 1000);
    collector.recordActiveUser('user-2', now);
    collector.recordActiveUser('user-old', now - 10 * 60 * 1000);

    const summary = collector.getAdminMetricsSummary();
    expect(summary.http.requestsPerSecond).toBeCloseTo(0.3, 1);
    expect(summary.http.topRoutes[0]).toMatchObject({
      method: 'GET',
      route: '/api/recipes',
      count: 2,
      errorCount: 0,
    });
    expect(summary.http.topRoutes[1]).toMatchObject({
      method: 'POST',
      route: '/api/ai/fridge',
      count: 1,
      errorCount: 1,
    });
    expect(summary.http.timeline).toHaveLength(30);
    expect(summary.users.activeLast5m).toBe(2);
  });
});
