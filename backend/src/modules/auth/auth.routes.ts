import type { FastifyInstance } from 'fastify';
import { getMeHandler, updateMeHandler } from './auth.controller.js';

export async function authRoutes(app: FastifyInstance) {
  // Aplicar hook preHandler para exigir autenticação em todas as rotas deste grupo
  app.addHook('onRequest', app.authenticate);

  // GET /api/auth/me
  app.get('/me', {
    schema: {
      tags: ['Auth'],
      summary: 'Retorna o perfil e preferências do usuário logado',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          description: 'Perfil do usuário',
          type: 'object',
          properties: {
            uid: { type: 'string' },
            email: { type: 'string' },
            displayName: { type: 'string', nullable: true },
            photoURL: { type: 'string', nullable: true },
            dietaryRestrictions: { type: 'array', items: { type: 'string' } },
            textureAversions: { type: 'array', items: { type: 'string' } },
            accessibilitySettings: {
              type: 'object',
              properties: {
                voiceControlEnabled: { type: 'boolean' },
                gestureControlEnabled: { type: 'boolean' },
                highContrastMode: { type: 'boolean' },
                largeFont: { type: 'boolean' },
              },
            },
            createdAt: { type: 'string' },
            updatedAt: { type: 'string' },
          },
        },
      },
    },
  }, getMeHandler);

  // PUT /api/auth/me
  app.put('/me', {
    schema: {
      tags: ['Auth'],
      summary: 'Atualiza as preferências e perfil do usuário logado',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        properties: {
          displayName: { type: 'string' },
          photoURL: { type: 'string', nullable: true },
          dietaryRestrictions: { type: 'array', items: { type: 'string' } },
          textureAversions: { type: 'array', items: { type: 'string' } },
          accessibilitySettings: {
            type: 'object',
            properties: {
              voiceControlEnabled: { type: 'boolean' },
              gestureControlEnabled: { type: 'boolean' },
              highContrastMode: { type: 'boolean' },
              largeFont: { type: 'boolean' },
            },
          },
        },
      },
      response: {
        200: {
          description: 'Perfil atualizado com sucesso',
          type: 'object',
          properties: {
            uid: { type: 'string' },
            email: { type: 'string' },
            displayName: { type: 'string', nullable: true },
            photoURL: { type: 'string', nullable: true },
            dietaryRestrictions: { type: 'array', items: { type: 'string' } },
            textureAversions: { type: 'array', items: { type: 'string' } },
            accessibilitySettings: {
              type: 'object',
              properties: {
                voiceControlEnabled: { type: 'boolean' },
                gestureControlEnabled: { type: 'boolean' },
                highContrastMode: { type: 'boolean' },
                largeFont: { type: 'boolean' },
              },
            },
            createdAt: { type: 'string' },
            updatedAt: { type: 'string' },
          },
        },
      },
    },
  }, updateMeHandler);
}
