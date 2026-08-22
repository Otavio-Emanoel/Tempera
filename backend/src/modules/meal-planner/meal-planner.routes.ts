import type { FastifyInstance } from 'fastify';
import {
  getWeeklyPlanHandler,
  setMealSlotHandler,
  removeMealSlotHandler,
  generateAiPlanHandler,
  exportToShoppingListHandler,
} from './meal-planner.controller.js';

const plannedMealSchema = {
  type: 'object',
  nullable: true,
  properties: {
    recipeId: { type: 'string', nullable: true },
    recipeTitle: { type: 'string' },
    recipeImageUrl: { type: 'string', nullable: true },
    estimatedTimeMinutes: { type: 'number', nullable: true },
    isCustom: { type: 'boolean' },
    notes: { type: 'string', nullable: true },
    updatedAt: { type: 'string' },
  },
};

const dayPlanSchema = {
  type: 'object',
  properties: {
    breakfast: plannedMealSchema,
    lunch: plannedMealSchema,
    snack: plannedMealSchema,
    dinner: plannedMealSchema,
  },
};

const weeklyPlanSchema = {
  type: 'object',
  properties: {
    monday: dayPlanSchema,
    tuesday: dayPlanSchema,
    wednesday: dayPlanSchema,
    thursday: dayPlanSchema,
    friday: dayPlanSchema,
    saturday: dayPlanSchema,
    sunday: dayPlanSchema,
  },
};

export async function mealPlannerRoutes(app: FastifyInstance) {
  // Todas as rotas do planejador semanal exigem autenticação
  app.addHook('onRequest', app.authenticate);

  app.get('/', {
    schema: {
      tags: ['Meal Planner'],
      summary: 'Obtém a agenda semanal completa de refeições do usuário',
      security: [{ bearerAuth: [] }],
      response: { 200: weeklyPlanSchema },
    },
  }, getWeeklyPlanHandler);

  app.post('/slot', {
    schema: {
      tags: ['Meal Planner'],
      summary: 'Agenda uma receita ou prato customizado em um dia e horário específicos',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['dayOfWeek', 'slot'],
        properties: {
          dayOfWeek: {
            type: 'string',
            enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
          },
          slot: {
            type: 'string',
            enum: ['breakfast', 'lunch', 'snack', 'dinner'],
          },
          recipeId: { type: 'string' },
          customTitle: { type: 'string' },
          notes: { type: 'string' },
        },
      },
      response: { 200: weeklyPlanSchema },
    },
  }, setMealSlotHandler);

  app.delete('/slot', {
    schema: {
      tags: ['Meal Planner'],
      summary: 'Desmarca a refeição de um dia e horário específicos',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['dayOfWeek', 'slot'],
        properties: {
          dayOfWeek: {
            type: 'string',
            enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
          },
          slot: {
            type: 'string',
            enum: ['breakfast', 'lunch', 'snack', 'dinner'],
          },
        },
      },
      response: { 200: weeklyPlanSchema },
    },
  }, removeMealSlotHandler);

  app.post('/generate-ai-plan', {
    schema: {
      tags: ['Meal Planner'],
      summary: 'Gera um cardápio semanal completo de 7 dias com IA adaptado ao perfil do usuário',
      security: [{ bearerAuth: [] }],
      response: { 200: weeklyPlanSchema },
    },
  }, generateAiPlanHandler);

  app.post('/to-shopping-list', {
    schema: {
      tags: ['Meal Planner'],
      summary: 'Transfere todos os ingredientes do cardápio semanal direto para a Lista de Compras',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            addedItemsCount: { type: 'number' },
            recipesCount: { type: 'number' },
          },
        },
      },
    },
  }, exportToShoppingListHandler);
}
