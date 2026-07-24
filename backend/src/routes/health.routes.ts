import type { FastifyInstance } from 'fastify';
import { healthCheckHandler } from '../controllers/health.controller.js';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', {
    schema: {
      tags: ['Health'],
      summary: 'Verifica se a API está operando corretamente',
      response: {
        200: {
          description: 'API operando com sucesso',
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' },
            message: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  }, healthCheckHandler);
}
