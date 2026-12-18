import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { metricsCollector } from '../modules/metrics/metrics.collector.js';

declare module 'fastify' {
  interface FastifyRequest {
    startTime?: bigint;
  }
}

const metricsPlugin: FastifyPluginAsync = async (app: FastifyInstance) => {
  // 1. Marcar início da requisição com precisão de nanossegundos
  app.addHook('onRequest', async (request: FastifyRequest) => {
    request.startTime = process.hrtime.bigint();
  });

  // 2. Medir latência na resposta e registrar no coletor de métricas
  app.addHook('onResponse', async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.user?.uid) {
      metricsCollector.recordActiveUser(request.user.uid);
    }

    if (request.startTime) {
      const route = request.routeOptions?.url || request.url.split('?')[0] || 'unknown';
      if (route === '/metrics' || route === '/api/admin/metrics/stream') {
        return;
      }
      const elapsedNanoseconds = process.hrtime.bigint() - request.startTime;
      const durationSeconds = Number(elapsedNanoseconds) / 1e9;
      metricsCollector.recordHttpRequest(request.method, route, reply.statusCode, durationSeconds);
    }
  });

  // 3. Rota pública de exportação de métricas Prometheus (/metrics)
  app.get('/metrics', {
    schema: {
      tags: ['Observability'],
      summary: 'Exporta metricas do sistema em formato universal Prometheus / OpenMetrics',
      response: {
        200: {
          type: 'string',
        },
      },
    },
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const prometheusText = metricsCollector.getPrometheusFormat();
    return reply
      .header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
      .status(200)
      .send(prometheusText);
  });
};

export const registerMetrics = fp(metricsPlugin, {
  name: 'metrics-plugin',
});
