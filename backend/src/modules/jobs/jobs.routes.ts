import type { FastifyInstance } from 'fastify';
import {
  createJobHandler,
  getJobStatusHandler,
  listJobsHandler,
} from './jobs.controller.js';

const jobSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    userId: { type: 'string' },
    type: { type: 'string' },
    status: { type: 'string', enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] },
    payload: { type: 'object', additionalProperties: true },
    result: { type: 'object', nullable: true, additionalProperties: true },
    error: { type: 'string', nullable: true },
    attempts: { type: 'number' },
    maxAttempts: { type: 'number' },
    createdAt: { type: 'string' },
    startedAt: { type: 'string', nullable: true },
    completedAt: { type: 'string', nullable: true },
    durationMs: { type: 'number', nullable: true },
  },
};

export async function jobsRoutes(app: FastifyInstance) {
  // Rotas de fila de tarefas assíncronas
  app.addHook('onRequest', app.authenticate);

  app.post('/', {
    schema: {
      tags: ['Jobs'],
      summary: 'Enfileira uma nova tarefa assincrona em background (Retorna 202 Accepted)',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['type'],
        properties: {
          type: {
            type: 'string',
            enum: ['OPTIMIZE_RECIPE_MEDIA', 'PRECOMPUTE_FOR_YOU', 'GENERATE_NUTRITION_REPORT', 'CLEANUP_EXPIRED_DATA', 'CUSTOM_TASK'],
          },
          payload: { type: 'object', additionalProperties: true },
          maxAttempts: { type: 'number', default: 3 },
        },
      },
      response: {
        202: jobSchema,
      },
    },
  }, createJobHandler);

  app.get('/:id', {
    schema: {
      tags: ['Jobs'],
      summary: 'Consulta o status e resultado de uma tarefa assincrona',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      response: {
        200: jobSchema,
      },
    },
  }, getJobStatusHandler);

  app.get('/', {
    schema: {
      tags: ['Jobs'],
      summary: 'Lista as tarefas assincronas recentes',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            total: { type: 'number' },
            jobs: { type: 'array', items: jobSchema },
          },
        },
      },
    },
  }, listJobsHandler);
}
