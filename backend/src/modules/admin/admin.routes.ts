import type { FastifyInstance } from 'fastify';
import {
  listUsersHandler,
  updateUserRoleHandler,
  getSystemMetricsHandler,
  streamSystemMetricsHandler,
} from './admin.controller.js';

export async function adminRoutes(app: FastifyInstance) {
  // Aplicar obrigatoriamente a verificação de Autenticação + Permissão de Admin
  app.addHook('onRequest', app.authenticate);
  app.addHook('onRequest', app.requireAdmin);
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('Cache-Control', 'no-store');
    return payload;
  });

  // GET /api/admin/users
  app.get('/users', {
    schema: {
      tags: ['Admin'],
      summary: 'Lista os usuários cadastrados no sistema (Requer Admin)',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          description: 'Lista de usuários',
          type: 'object',
          properties: {
            total: { type: 'number' },
            users: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  uid: { type: 'string' },
                  email: { type: 'string' },
                  displayName: { type: 'string', nullable: true },
                  role: { type: 'string', enum: ['USER', 'ADMIN'] },
                  culinaryLiteracyLevel: { type: 'string' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, listUsersHandler);

  // PATCH /api/admin/users/:uid/role
  app.patch('/users/:uid/role', {
    schema: {
      tags: ['Admin'],
      summary: 'Altera a permissão (role) de um usuário (Requer Admin)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          uid: { type: 'string' },
        },
      },
      body: {
        type: 'object',
        required: ['role'],
        properties: {
          role: { type: 'string', enum: ['USER', 'ADMIN'] },
        },
      },
      response: {
        200: {
          description: 'Permissão alterada com sucesso',
          type: 'object',
          properties: {
            uid: { type: 'string' },
            email: { type: 'string' },
            displayName: { type: 'string', nullable: true },
            role: { type: 'string', enum: ['USER', 'ADMIN'] },
            updatedAt: { type: 'string' },
          },
        },
      },
    },
  }, updateUserRoleHandler);

  // GET /api/admin/metrics
  app.get('/metrics', {
    schema: {
      tags: ['Admin'],
      summary: 'Obtém resumo consolidado de telemetria, latência e segurança em tempo real (Requer Admin)',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          additionalProperties: true,
        },
      },
    },
  }, getSystemMetricsHandler);

  // GET /api/admin/metrics/stream (SSE em tempo real)
  app.get('/metrics/stream', {
    schema: {
      tags: ['Admin'],
      summary: 'Stream SSE em tempo real com telemetria da API e métricas da VPS (Requer Admin)',
      security: [{ bearerAuth: [] }],
    },
  }, streamSystemMetricsHandler);
}
