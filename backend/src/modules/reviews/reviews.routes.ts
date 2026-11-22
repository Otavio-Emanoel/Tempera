import type { FastifyInstance } from 'fastify';
import {
  createOrUpdateReviewHandler,
  getReviewsSummaryHandler,
  getMyReviewHandler,
  deleteReviewHandler,
  updateReviewHandler,
} from './reviews.controller.js';

const reviewResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    recipeId: { type: 'string' },
    userId: { type: 'string' },
    userDisplayName: { type: 'string' },
    userPhotoURL: { type: 'string', nullable: true },
    rating: { type: 'number' },
    comment: { type: 'string', nullable: true },
    inclusiveTags: { type: 'array', items: { type: 'string' } },
    photoUrl: { type: 'string', nullable: true },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
};

const reviewsSummarySchema = {
  type: 'object',
  properties: {
    recipeId: { type: 'string' },
    averageRating: { type: 'number' },
    totalReviews: { type: 'number' },
    starsBreakdown: {
      type: 'object',
      properties: {
        1: { type: 'number' },
        2: { type: 'number' },
        3: { type: 'number' },
        4: { type: 'number' },
        5: { type: 'number' },
      },
    },
    topInclusiveTags: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tag: { type: 'string' },
          label: { type: 'string' },
          count: { type: 'number' },
        },
      },
    },
    reviews: { type: 'array', items: reviewResponseSchema },
  },
};

export async function reviewsRoutes(app: FastifyInstance) {
  // 1. Obter resumo e lista de avaliações da receita
  app.get('/:id/reviews', {
    schema: {
      tags: ['Reviews'],
      summary: 'Obtém as avaliações, média de estrelas e destaques inclusivos de uma receita',
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', default: 20 },
        },
      },
      response: { 200: reviewsSummarySchema },
    },
  }, getReviewsSummaryHandler);

  // 2. Obter a avaliação do usuário logado nesta receita
  app.get('/:id/reviews/me', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Reviews'],
      summary: 'Obtém a avaliação do usuário autenticado para a receita',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      response: { 200: reviewResponseSchema },
    },
  }, getMyReviewHandler);

  // 3. Criar ou editar avaliação para a receita
  app.post('/:id/reviews', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Reviews'],
      summary: 'Avalia uma receita com nota de 1 a 5 estrelas, comentário e tags inclusivas',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      body: {
        type: 'object',
        required: ['rating'],
        properties: {
          rating: { type: 'number', minimum: 1, maximum: 5 },
          comment: { type: 'string' },
          inclusiveTags: {
            type: 'array',
            items: {
              type: 'string',
              enum: [
                'CLEAR_FOR_BEGINNERS',
                'SOFT_EASY_TEXTURE',
                'CRISPY_TEXTURE',
                'LACTOSE_FREE_FRIENDLY',
                'GLUTEN_FREE_FRIENDLY',
                'LOW_SODIUM',
                'MOTOR_ACCESSIBLE',
                'QUICK_AND_EASY',
                'zero-lactose',
                'sem-lactose',
                'sem-gluten',
                'textura-macia',
                'textura-crocante',
                'facil-iniciante',
                'baixo-sodio',
                'acessivel-gestos',
              ],
            },
          },
          photoUrl: { type: 'string' },
        },
      },
      response: { 201: reviewResponseSchema },
    },
  }, createOrUpdateReviewHandler);

  // 4. Atualizar avaliação específica (próprio autor ou Admin)
  app.put('/:id/reviews/:targetUserId', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Reviews'],
      summary: 'Atualiza a avaliação da receita (próprio autor ou Admin)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          targetUserId: { type: 'string' },
        },
      },
      body: {
        type: 'object',
        properties: {
          rating: { type: 'number', minimum: 1, maximum: 5 },
          comment: { type: 'string' },
          inclusiveTags: { type: 'array', items: { type: 'string' } },
          photoUrl: { type: 'string' },
        },
      },
      response: { 200: reviewResponseSchema },
    },
  }, updateReviewHandler);

  // 5. Remover avaliação da receita
  app.delete('/:id/reviews', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Reviews'],
      summary: 'Remove a avaliação da receita (próprio autor ou Admin)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      querystring: {
        type: 'object',
        properties: {
          userId: { type: 'string', description: 'UID do usuário a ser moderado (apenas Admin)' },
        },
      },
      response: { 204: { type: 'null' } },
    },
  }, deleteReviewHandler);
}
