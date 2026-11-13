import type { FastifyInstance } from 'fastify';
import {
  recordCookingHandler,
  listHistoryHandler,
  getHistoryStatsHandler,
  deleteHistoryHandler,
} from './history.controller.js';

const historyItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    recipeId: { type: 'string' },
    recipeTitle: { type: 'string' },
    recipeImageUrl: { type: 'string', nullable: true },
    cookedImageUrl: { type: 'string', nullable: true },
    notes: { type: 'string', nullable: true },
    timeSpentMinutes: { type: 'number', nullable: true },
    usedHandsFree: { type: 'boolean' },
    tags: { type: 'array', items: { type: 'string' } },
    cookedAt: { type: 'string' },
    createdAt: { type: 'string' },
  },
};

const historyStatsSchema = {
  type: 'object',
  properties: {
    totalCooked: { type: 'number' },
    cookedThisMonth: { type: 'number' },
    topTags: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tag: { type: 'string' },
          count: { type: 'number' },
        },
      },
    },
    recentPhotos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          recipeTitle: { type: 'string' },
          photoUrl: { type: 'string' },
          cookedAt: { type: 'string' },
        },
      },
    },
  },
};

export async function historyRoutes(app: FastifyInstance) {
  // Todas as rotas de histórico exigem autenticação
  app.addHook('onRequest', app.authenticate);

  app.get('/', {
    schema: {
      tags: ['History'],
      summary: 'Lista o histórico de receitas preparadas pelo usuário',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', default: 20 },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            items: { type: 'array', items: historyItemSchema },
            total: { type: 'number' },
          },
        },
      },
    },
  }, listHistoryHandler);

  app.get('/stats', {
    schema: {
      tags: ['History'],
      summary: 'Obtém estatísticas de preparo pessoal e a galeria Meus Pratos',
      security: [{ bearerAuth: [] }],
      response: { 200: historyStatsSchema },
    },
  }, getHistoryStatsHandler);

  app.post('/', {
    schema: {
      tags: ['History'],
      summary: 'Registra o preparo de uma receita concluída (com foto e notas)',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['recipeId'],
        properties: {
          recipeId: { type: 'string' },
          cookedImageUrl: { type: 'string' },
          notes: { type: 'string' },
          timeSpentMinutes: { type: 'number' },
          usedHandsFree: { type: 'boolean' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            historyItem: historyItemSchema,
            gamification: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
  }, recordCookingHandler);

  app.delete('/:id', {
    schema: {
      tags: ['History'],
      summary: 'Remove um item do histórico de preparo',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      response: { 204: { type: 'null' } },
    },
  }, deleteHistoryHandler);
}
