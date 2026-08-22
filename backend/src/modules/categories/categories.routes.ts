import type { FastifyInstance } from 'fastify';
import { listCategoriesHandler } from './categories.controller.js';

export async function categoriesRoutes(app: FastifyInstance) {
  app.get('/', {
    schema: {
      tags: ['Categories'],
      summary: 'Retorna a lista de categorias populares e gastronômicas do Tempera',
      response: {
        200: {
          description: 'Lista de categorias',
          type: 'object',
          properties: {
            total: { type: 'number' },
            categories: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  tag: { type: 'string' },
                  description: { type: 'string' },
                  color: { type: 'string' },
                  img: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, listCategoriesHandler);
}
