import { describe, it, expect, vi, beforeEach } from 'vitest';
import fastify, { type FastifyInstance } from 'fastify';
import { mealPlannerRoutes } from './meal-planner.routes.js';
import { registerAuthPlugin } from '../../plugins/auth.js';
import { mealPlannerService } from './meal-planner.service.js';
import { authService } from '../auth/auth.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

vi.mock('../../config/firebase.js', () => ({
  getFirebaseAuth: vi.fn(),
  getDb: vi.fn(),
}));

vi.mock('./meal-planner.service.js', () => ({
  mealPlannerService: {
    getWeeklyPlan: vi.fn(),
    setSlot: vi.fn(),
    removeSlot: vi.fn(),
    generateAiPlan: vi.fn(),
    exportToShoppingList: vi.fn(),
  },
}));

vi.mock('../auth/auth.service.js', () => ({
  authService: {
    getOrCreateProfile: vi.fn(),
  },
}));

describe('Meal Planner Routes Integration (Fastify Inject)', () => {
  let app: FastifyInstance;

  const mockFirebaseAuth = {
    verifyIdToken: vi.fn(),
  };

  const sampleWeeklyPlan = {
    monday: {
      breakfast: null,
      lunch: {
        recipeId: 'rec-1',
        recipeTitle: 'Omelete de Ervas',
        recipeImageUrl: null,
        estimatedTimeMinutes: 10,
        isCustom: false,
        notes: null,
        updatedAt: new Date().toISOString(),
      },
      snack: null,
      dinner: null,
    },
    tuesday: { breakfast: null, lunch: null, snack: null, dinner: null },
    wednesday: { breakfast: null, lunch: null, snack: null, dinner: null },
    thursday: { breakfast: null, lunch: null, snack: null, dinner: null },
    friday: { breakfast: null, lunch: null, snack: null, dinner: null },
    saturday: { breakfast: null, lunch: null, snack: null, dinner: null },
    sunday: { breakfast: null, lunch: null, snack: null, dinner: null },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue(mockFirebaseAuth as any);

    app = fastify({ logger: false });
    await app.register(registerAuthPlugin);

    app.setErrorHandler((error, request, reply) => {
      if (error instanceof AppError) {
        return reply.status(error.statusCode).send(error.toJSON());
      }
      if ('statusCode' in error && typeof error.statusCode === 'number') {
        let code = ErrorCode.BAD_REQUEST;
        if (error.statusCode === 429) {
          code = ErrorCode.RATE_LIMIT_EXCEEDED;
        } else if (error.validation || (error as { code?: string }).code === 'FST_ERR_VALIDATION') {
          code = ErrorCode.VALIDATION_ERROR;
        }
        const appError = new AppError(error.statusCode, code, error.message);
        return reply.status(error.statusCode).send(appError.toJSON());
      }
      return reply.status(500).send({ statusCode: 500, message: 'Internal Server Error' });
    });

    await app.register(mealPlannerRoutes, { prefix: '/meal-planner' });
    await app.ready();
  });

  describe('GET /meal-planner', () => {
    it('deve retornar 401 para requisição sem token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/meal-planner',
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toHaveProperty('code', 'AUTH_TOKEN_MISSING');
    });

    it('deve retornar a agenda semanal com status 200 quando autenticado', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-planner-123',
      });

      vi.mocked(mealPlannerService.getWeeklyPlan).mockResolvedValueOnce(sampleWeeklyPlan as any);

      const response = await app.inject({
        method: 'GET',
        url: '/meal-planner',
        headers: {
          authorization: 'Bearer token-123',
        },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.monday.lunch.recipeTitle).toBe('Omelete de Ervas');
      expect(mealPlannerService.getWeeklyPlan).toHaveBeenCalledWith('user-planner-123');
    });
  });

  describe('POST /meal-planner/slot', () => {
    it('deve retornar 401 sem token', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/meal-planner/slot',
        payload: {
          dayOfWeek: 'monday',
          slot: 'lunch',
          customTitle: 'Salada Refrescante',
        },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toHaveProperty('code', 'AUTH_TOKEN_MISSING');
    });

    it('deve retornar 400 se o dayOfWeek for inválido', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-planner-123',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/meal-planner/slot',
        headers: {
          authorization: 'Bearer token-123',
        },
        payload: {
          dayOfWeek: 'invalid_day',
          slot: 'lunch',
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('code', 'VALIDATION_ERROR');
    });

    it('deve agendar refeição com sucesso e retornar 200 quando válido', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-planner-123',
      });

      vi.mocked(mealPlannerService.setSlot).mockResolvedValueOnce(sampleWeeklyPlan as any);

      const response = await app.inject({
        method: 'POST',
        url: '/meal-planner/slot',
        headers: {
          authorization: 'Bearer token-123',
        },
        payload: {
          dayOfWeek: 'monday',
          slot: 'lunch',
          recipeId: 'rec-1',
          customTitle: 'Omelete de Ervas',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(mealPlannerService.setSlot).toHaveBeenCalledWith(
        'user-planner-123',
        expect.objectContaining({
          dayOfWeek: 'monday',
          slot: 'lunch',
        })
      );
    });
  });

  describe('POST /meal-planner/export-shopping-list', () => {
    it('deve exportar ingredientes para lista de compras com status 200', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-planner-123',
      });

      vi.mocked(mealPlannerService.exportToShoppingList).mockResolvedValueOnce({
        addedItemsCount: 8,
        message: '8 ingredientes do plano semanal foram adicionados à sua lista!',
      } as any);

      const response = await app.inject({
        method: 'POST',
        url: '/meal-planner/to-shopping-list',
        headers: {
          authorization: 'Bearer token-123',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toHaveProperty('addedItemsCount', 8);
      expect(mealPlannerService.exportToShoppingList).toHaveBeenCalledWith('user-planner-123');
    });
  });
});
