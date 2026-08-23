import { describe, it, expect } from 'vitest';
import fastify from 'fastify';
import { registerMetrics } from './metrics.js';

describe('Metrics Plugin (Fastify Prometheus Endpoint)', () => {
  it('deve responder em /metrics com formato de texto do Prometheus e registrar requisições', async () => {
    const app = fastify();
    await app.register(registerMetrics);

    app.get('/api/test-route', async () => ({ ok: true }));

    // Fazer uma requisição para ser registrada
    const res1 = await app.inject({ method: 'GET', url: '/api/test-route' });
    expect(res1.statusCode).toBe(200);

    // Consultar o endpoint /metrics
    const metricsRes = await app.inject({ method: 'GET', url: '/metrics' });
    expect(metricsRes.statusCode).toBe(200);
    expect(metricsRes.headers['content-type']).toContain('text/plain');

    const body = metricsRes.payload;
    expect(body).toContain('# HELP http_requests_total');
    expect(body).toContain('# HELP process_uptime_seconds');
    expect(body).toContain('http_requests_total{method="GET",route="/api/test-route",status="200"} 1');
  });
});
