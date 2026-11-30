import { describe, it, expect, vi, beforeEach } from 'vitest';
import fastify, { type FastifyInstance } from 'fastify';
import { recipesRoutes } from './recipes.routes.js';
import { registerAuthPlugin } from '../../plugins/auth.js';
import { recipesService } from './recipes.service.js';
import { forYouService } from './for-you.service.js';
import { authService } from '../auth/auth.service.js';
import * as firebaseConfig from '../../config/firebase.js';

import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

vi.mock('../../config/firebase.js', () => ({
  getFirebaseAuth: vi.fn(),
  getDb: vi.fn(),
}));

vi.mock('./recipes.service.js', () => ({
  recipesService: {
    list: vi.fn(),
    listByCreator: vi.fn(),
    matchByIngredients: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    getNextStep: vi.fn(),
  },
}));

vi.mock('./for-you.service.js', () => ({
  forYouService: {
    getForYouFeed: vi.fn(),
  },
}));

vi.mock('../auth/auth.service.js', () => ({
  authService: {
    getOrCreateProfile: vi.fn(),
  },
}));

describe('Recipes Routes Integration (Fastify Inject)', () => {
  let app: FastifyInstance;

  const mockFirebaseAuth = {
    verifyIdToken: vi.fn(),
  };

  const sampleRecipe = {
    id: 'recipe-101',
    title: 'Moqueca Baiana Vegana',
    titleLower: 'moqueca baiana vegana',
    description: 'Tradicional moqueca com palmito e leite de coco fresco.',
    ingredients: [
      { name: 'Palmito pupunha', quantity: '400g' },
      { name: 'Leite de coco', quantity: '200ml' },
    ],
    steps: [
      { order: 0, instruction: 'Corte os legumes em rodelas médias.', estimatedTimeMinutes: 10 },
      { order: 1, instruction: 'Cozinhe em fogo brando por 15 minutos.', estimatedTimeMinutes: 15 },
    ],
    tags: ['vegano', 'brasileira', 'sem-gluten'],
    allergens: [],
    textureTags: [],
    difficultyLevel: 'INTERMEDIATE',
    estimatedTimeMinutes: 25,
    servings: 4,
    imageUrl: 'https://storage.tempera.app/moqueca.jpg',
    videoUrl: null,
    nutrition: { calories: '320kcal', protein: '6g', carbs: '28g', fat: '22g', fiber: '5g' },
    isOfficial: true,
    authorName: 'Chef Tempera',
    createdBy: 'system_admin',
    matchScore: 0.95,
    recommendationReason: 'Ideal para o seu jantar leve.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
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

    await app.register(recipesRoutes, { prefix: '/recipes' });
    await app.ready();
  });

  describe('GET /recipes (Guest Mode & Listagem)', () => {
    it('deve permitir acesso sem token de autenticação (modo visitante) e retornar 200', async () => {
      vi.mocked(recipesService.list).mockResolvedValueOnce({
        items: [sampleRecipe as any],
        nextCursor: null,
      });

      const response = await app.inject({
        method: 'GET',
        url: '/recipes',
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.items).toHaveLength(1);
      expect(json.items[0].id).toBe('recipe-101');
      expect(recipesService.list).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 20 }),
        null
      );
    });

    it('deve retornar 400 com erro de validação caso os parâmetros de query sejam inválidos', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/recipes?limit=invalido',
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });

  describe('GET /recipes/for-you (Feed ForYou Recomendado)', () => {
    it('deve retornar status 200 e recomendações contextuais para visitantes', async () => {
      vi.mocked(forYouService.getForYouFeed).mockResolvedValueOnce({
        timePeriod: 'dinner',
        timeLabel: 'Jantar Prático e Reconfortante',
        items: [sampleRecipe as any],
      });

      const response = await app.inject({
        method: 'GET',
        url: '/recipes/for-you?clientHour=19',
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.timePeriod).toBe('dinner');
      expect(json.items).toHaveLength(1);
      expect(forYouService.getForYouFeed).toHaveBeenCalledWith(
        expect.objectContaining({ clientHour: 19, limit: 20 }),
        null
      );
    });
  });

  describe('GET /recipes/:id', () => {
    it('deve retornar 200 com os dados completos da receita quando encontrada', async () => {
      vi.mocked(recipesService.getById).mockResolvedValueOnce(sampleRecipe as any);

      const response = await app.inject({
        method: 'GET',
        url: '/recipes/recipe-101',
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        id: 'recipe-101',
        title: 'Moqueca Baiana Vegana',
      });
    });

    it('deve retornar 404 quando o ID da receita não existir', async () => {
      vi.mocked(recipesService.getById).mockResolvedValueOnce(null);

      const response = await app.inject({
        method: 'GET',
        url: '/recipes/recipe-inexistente',
      });

      expect(response.statusCode).toBe(404);
      expect(response.json()).toHaveProperty('code', 'RECIPE_NOT_FOUND');
    });
  });

  describe('GET /recipes/:id/next-step (Hands-free Voice/Gesture step navigation)', () => {
    it('deve retornar o passo indicado com status 200', async () => {
      vi.mocked(recipesService.getNextStep).mockResolvedValueOnce({
        finished: false,
        step: sampleRecipe.steps[0],
        totalSteps: 2,
      });

      const response = await app.inject({
        method: 'GET',
        url: '/recipes/recipe-101/next-step?currentStep=-1',
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        finished: false,
        step: sampleRecipe.steps[0],
        totalSteps: 2,
      });
    });
  });

  describe('POST /recipes (Proteção de Criação)', () => {
    it('deve rejeitar com 401 requisições sem credenciais de autenticação', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/recipes',
        payload: {
          title: 'Bolo de Cenoura',
        },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toHaveProperty('code', 'AUTH_TOKEN_MISSING');
    });

    it('deve validar corpo da requisição e retornar 400 se faltarem campos obrigatórios', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-cook-456',
        email: 'cozinheiro@tempera.app',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/recipes',
        headers: {
          authorization: 'Bearer valid-token',
        },
        payload: {
          // Ausentes: description, ingredients, steps
          title: 'Receita Incompleta',
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('code', 'VALIDATION_ERROR');
    });

    it('deve cadastrar com sucesso e retornar 201 quando autenticado e com payload válido', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-cook-456',
        email: 'cozinheiro@tempera.app',
      });

      vi.mocked(authService.getOrCreateProfile).mockResolvedValueOnce({
        uid: 'user-cook-456',
        displayName: 'Cozinheiro Amador',
      } as any);

      vi.mocked(recipesService.create).mockResolvedValueOnce({
        ...sampleRecipe,
        id: 'new-recipe-created',
      } as any);

      const response = await app.inject({
        method: 'POST',
        url: '/recipes',
        headers: {
          authorization: 'Bearer valid-token',
        },
        payload: {
          title: 'Moqueca Baiana Vegana',
          description: 'Tradicional moqueca com palmito e leite de coco fresco.',
          ingredients: [
            { name: 'Palmito pupunha', quantity: '400g' },
            { name: 'Leite de coco', quantity: '200ml' },
          ],
          steps: [
            { order: 0, instruction: 'Corte os legumes em rodelas médias.', estimatedTimeMinutes: 10 },
          ],
          tags: ['vegano'],
          allergens: [],
          textureTags: [],
          difficultyLevel: 'BEGINNER',
          estimatedTimeMinutes: 25,
          servings: 4,
          imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c',
        },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toHaveProperty('id', 'new-recipe-created');
      expect(recipesService.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Moqueca Baiana Vegana' }),
        'user-cook-456',
        false,
        'Cozinheiro Amador'
      );
    });

    it('deve aceitar vídeo principal, vídeos nos passos e campos de mídia nullable ao criar receita', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-cook-456',
        email: 'cozinheiro@tempera.app',
      });

      vi.mocked(authService.getOrCreateProfile).mockResolvedValueOnce({
        uid: 'user-cook-456',
        displayName: 'Chef Vídeo',
      } as any);

      const videoRecipe = {
        ...sampleRecipe,
        id: 'recipe-video-01',
        videoUrl: 'http://localhost:3333/api/media/tempera/recipes/demo.mp4',
        steps: [
          {
            order: 1,
            instruction: 'Pique os legumes em cubos.',
            estimatedTimeMinutes: 5,
            videoUrl: 'http://localhost:3333/api/media/tempera/steps/passo1.mp4',
          },
          {
            order: 2,
            instruction: 'Refogue em fogo baixo.',
            estimatedTimeMinutes: 10,
            videoUrl: null,
          },
        ],
      };

      vi.mocked(recipesService.create).mockResolvedValueOnce(videoRecipe as any);

      const response = await app.inject({
        method: 'POST',
        url: '/recipes',
        headers: {
          authorization: 'Bearer valid-token',
        },
        payload: {
          title: 'Panqueca Funcional com Vídeo',
          description: 'Receita passo a passo com vídeo demonstrativo.',
          ingredients: [{ name: 'Aveia', quantity: '1 xícara' }],
          steps: videoRecipe.steps,
          imageUrl: null,
          videoUrl: videoRecipe.videoUrl,
          videos: ['http://localhost:3333/api/media/tempera/recipes/extra.mp4'],
        },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toHaveProperty('videoUrl', videoRecipe.videoUrl);
      expect(recipesService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          imageUrl: null,
          videoUrl: videoRecipe.videoUrl,
          steps: expect.arrayContaining([
            expect.objectContaining({
              order: 1,
              videoUrl: 'http://localhost:3333/api/media/tempera/steps/passo1.mp4',
            }),
          ]),
        }),
        'user-cook-456',
        false,
        'Chef Vídeo'
      );
    });

    it('deve rejeitar com 400 criação de receita sem nenhuma imagem ou vídeo', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-cook-456',
        email: 'cozinheiro@tempera.app',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/recipes',
        headers: {
          authorization: 'Bearer valid-token',
        },
        payload: {
          title: 'Receita Sem Mídia',
          description: 'Tentativa de publicar sem foto e sem vídeo.',
          ingredients: [{ name: 'Arroz', quantity: '1 xícara' }],
          steps: [{ order: 1, instruction: 'Cozinhe com água.', estimatedTimeMinutes: 15 }],
          imageUrl: null,
          images: [],
          videoUrl: null,
          videos: [],
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('code', 'VALIDATION_ERROR');
      expect(recipesService.create).not.toHaveBeenCalled();
    });
  });

  describe('GET /recipes/mine & POST /recipes/match-ingredients', () => {
    it('deve retornar as receitas criadas pelo usuário autenticado em GET /recipes/mine', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({ uid: 'author-123' } as any);
      vi.mocked(recipesService.listByCreator).mockResolvedValueOnce([sampleRecipe as any]);

      const response = await app.inject({
        method: 'GET',
        url: '/recipes/mine',
        headers: {
          authorization: 'Bearer valid-token',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().items).toHaveLength(1);
      expect(recipesService.listByCreator).toHaveBeenCalledWith('author-123');
    });

    it('deve buscar receitas reais do banco em POST /recipes/match-ingredients', async () => {
      vi.mocked(recipesService.matchByIngredients).mockResolvedValueOnce({
        matchedFromDatabase: true,
        searchedIngredients: ['Palmito', 'Leite de coco'],
        items: [
          {
            ...(sampleRecipe as any),
            matchedIngredients: ['Palmito pupunha', 'Leite de coco'],
            missingIngredients: [],
            matchPercentage: 100,
            matchedCount: 2,
          },
        ],
      });

      const response = await app.inject({
        method: 'POST',
        url: '/recipes/match-ingredients',
        payload: {
          ingredients: ['Palmito', 'Leite de coco'],
        },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.matchedFromDatabase).toBe(true);
      expect(json.items).toHaveLength(1);
      expect(json.items[0].matchPercentage).toBe(100);
    });
  });
});
