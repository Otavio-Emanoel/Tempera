import type { FastifyInstance } from 'fastify';
import {
  getShoppingListHandler,
  addShoppingItemHandler,
  addRecipeToShoppingListHandler,
  updateShoppingItemHandler,
  deleteShoppingItemHandler,
  clearCheckedItemsHandler,
  clearAllItemsHandler,
} from './shopping-list.controller.js';

const shoppingItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    quantity: { type: 'string' },
    category: {
      type: 'string',
      enum: ['produce', 'butchery', 'dairy', 'pantry', 'spices', 'bakery', 'other'],
    },
    checked: { type: 'boolean' },
    sourceRecipeId: { type: 'string', nullable: true },
    sourceRecipeTitle: { type: 'string', nullable: true },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
};

const shoppingListSummarySchema = {
  type: 'object',
  properties: {
    totalItems: { type: 'number' },
    checkedItems: { type: 'number' },
    pendingItems: { type: 'number' },
    items: { type: 'array', items: shoppingItemSchema },
    groupedByCategory: {
      type: 'object',
      properties: {
        produce: { type: 'array', items: shoppingItemSchema },
        butchery: { type: 'array', items: shoppingItemSchema },
        dairy: { type: 'array', items: shoppingItemSchema },
        pantry: { type: 'array', items: shoppingItemSchema },
        spices: { type: 'array', items: shoppingItemSchema },
        bakery: { type: 'array', items: shoppingItemSchema },
        other: { type: 'array', items: shoppingItemSchema },
      },
    },
  },
};

export async function shoppingListRoutes(app: FastifyInstance) {
  // Todas as rotas da lista de compras exigem autenticação do usuário
  app.addHook('onRequest', app.authenticate);

  app.get('/', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Obtém a lista de compras do usuário agrupada por setores de mercado',
      security: [{ bearerAuth: [] }],
      response: { 200: shoppingListSummarySchema },
    },
  }, getShoppingListHandler);

  app.post('/', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Adiciona um item avulso à lista de compras (com autocategorização)',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['name', 'quantity'],
        properties: {
          name: { type: 'string' },
          quantity: { type: 'string' },
          category: {
            type: 'string',
            enum: ['produce', 'butchery', 'dairy', 'pantry', 'spices', 'bakery', 'other'],
          },
        },
      },
      response: { 201: shoppingItemSchema },
    },
  }, addShoppingItemHandler);

  app.post('/add-recipe', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Adiciona todos os ingredientes de uma receita na lista de compras com 1 clique',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['recipeId'],
        properties: {
          recipeId: { type: 'string' },
          recipeTitle: { type: 'string' },
          selectedIngredients: { type: 'array', items: { type: 'string' } },
          ingredients: {
            type: 'array',
            items: {
              type: 'object',
              required: ['name', 'quantity'],
              properties: {
                name: { type: 'string' },
                quantity: { type: 'string' },
              },
            },
          },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            addedCount: { type: 'number' },
            items: { type: 'array', items: shoppingItemSchema },
          },
        },
      },
    },
  }, addRecipeToShoppingListHandler);

  app.patch('/:id', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Atualiza um item da lista de compras (ex: marcar como comprado)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      body: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          quantity: { type: 'string' },
          category: {
            type: 'string',
            enum: ['produce', 'butchery', 'dairy', 'pantry', 'spices', 'bakery', 'other'],
          },
          checked: { type: 'boolean' },
        },
      },
      response: { 200: shoppingItemSchema },
    },
  }, updateShoppingItemHandler);

  app.delete('/clear-checked', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Remove todos os itens já marcados como comprados da lista',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: { deletedCount: { type: 'number' } },
        },
      },
    },
  }, clearCheckedItemsHandler);

  app.delete('/clear-all', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Limpa a lista de compras inteira do usuário',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: { deletedCount: { type: 'number' } },
        },
      },
    },
  }, clearAllItemsHandler);

  app.delete('/:id', {
    schema: {
      tags: ['Shopping List'],
      summary: 'Remove um item específico da lista de compras',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      response: { 204: { type: 'null' } },
    },
  }, deleteShoppingItemHandler);
}
