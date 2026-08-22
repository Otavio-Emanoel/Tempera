import type { FastifyInstance } from 'fastify';
import {
  toggleFavoriteHandler,
  listFavoritesHandler,
  getFavoriteStatusHandler,
} from './favorites.controller.js';

export async function favoritesRoutes(app: FastifyInstance) {
  // Todas as rotas de favoritos exigem autenticação do usuário
  app.addHook('onRequest', app.authenticate);

  // Listar favoritos do usuário autenticado
  app.get('/', {
    schema: {
      tags: ['Favorites'],
      summary: 'Lista todas as receitas favoritadas pelo usuário logado',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          description: 'Lista de receitas favoritas',
          type: 'object',
          properties: {
            total: { type: 'number' },
            items: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
        },
      },
    },
  }, listFavoritesHandler);

  // Alternar favorito (adiciona ou remove)
  app.post('/:id', {
    schema: {
      tags: ['Favorites'],
      summary: 'Alterna status de favorito de uma receita (Adiciona se não for favorita, remove se for)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          description: 'Resultado da alteração de favorito',
          type: 'object',
          properties: {
            recipeId: { type: 'string' },
            isFavorite: { type: 'boolean' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, toggleFavoriteHandler);

  // Checar se receita está favoritada
  app.get('/:id/status', {
    schema: {
      tags: ['Favorites'],
      summary: 'Verifica se a receita está favoritada pelo usuário logado',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            recipeId: { type: 'string' },
            isFavorite: { type: 'boolean' },
          },
        },
      },
    },
  }, getFavoriteStatusHandler);
}
