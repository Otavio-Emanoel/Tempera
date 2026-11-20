import type { FastifyInstance } from 'fastify';
import { completeRecipeHandler, listAchievementsHandler } from './gamification.controller.js';

export async function gamificationRoutes(app: FastifyInstance) {
  // Rotas de Gamificação protegidas
  app.addHook('onRequest', app.authenticate);

  // Lista todas as conquistas do usuário
  app.get('/achievements', {
    schema: {
      tags: ['Gamification'],
      summary: 'Retorna a lista de conquistas e troféus do usuário autenticado',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          description: 'Lista de conquistas e pontuação',
          type: 'object',
          properties: {
            total: { type: 'number' },
            unlockedCount: { type: 'number' },
            points: { type: 'number' },
            level: { type: 'number' },
            levelTitle: { type: 'string' },
            currentLevelMinPoints: { type: 'number' },
            nextLevelPoints: { type: 'number', nullable: true },
            levelProgressPercent: { type: 'number' },
            completedRecipesCount: { type: 'number' },
            achievements: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  icon: { type: 'string' },
                  category: { type: 'string' },
                  points: { type: 'number' },
                  unlocked: { type: 'boolean' },
                },
              },
            },
          },
        },
      },
    },
  }, listAchievementsHandler);

  // Registra conclusão de receita e avalia troféus
  app.post('/recipes/:id/complete', {
    schema: {
      tags: ['Gamification'],
      summary: 'Registra a conclusão de uma receita pelo usuário e desbloqueia troféus/conquistas',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      body: {
        type: 'object',
        properties: {
          usedHandsFree: { type: 'boolean', description: 'Se o usuário utilizou gestos/voz' },
          notes: { type: 'string', description: 'Observações opcionais do preparo' },
        },
      },
      response: {
        200: {
          description: 'Receita concluída e novas conquistas desbloqueadas',
          type: 'object',
          properties: {
            recipeId: { type: 'string' },
            completedRecipesCount: { type: 'number' },
            pointsEarned: { type: 'number' },
            totalPoints: { type: 'number' },
            level: { type: 'number' },
            levelTitle: { type: 'string' },
            newAchievementsUnlocked: { type: 'array', items: { type: 'object', additionalProperties: true } },
            totalAchievementsUnlocked: { type: 'number' },
            nanoFeedbackMessage: { type: 'string' },
          },
        },
      },
    },
  }, completeRecipeHandler);
}
