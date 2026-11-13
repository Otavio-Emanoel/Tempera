import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MealPlannerService, createEmptyWeeklyPlan } from './meal-planner.service.js';
import { DayOfWeek, MealSlot } from './meal-planner.schema.js';
import { recipesService } from '../recipes/recipes.service.js';
import { forYouService } from '../recipes/for-you.service.js';
import { shoppingListService } from '../shopping-list/shopping-list.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../auth/auth.schema.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../recipes/recipes.service.js', () => ({
  recipesService: {
    getById: vi.fn(),
  },
}));

vi.mock('../recipes/for-you.service.js', () => ({
  forYouService: {
    getForYouFeed: vi.fn(),
  },
}));

vi.mock('../shopping-list/shopping-list.service.js', () => ({
  shoppingListService: {
    addRecipeIngredients: vi.fn(),
  },
}));

describe('MealPlannerService (Planejador Semanal de Refeições)', () => {
  let mealPlannerService: MealPlannerService;
  let mockPlannerDoc: any;
  let mockUsersCollection: any;
  let mockDb: any;

  const mockUser: UserProfile = {
    uid: 'u1',
    email: 'chef@tempera.com.br',
    displayName: 'Chef Maria',
    photoURL: null,
    birthDate: null,
    role: UserRole.USER,
    culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
    diseases: [],
    diets: [],
    dietaryRestrictions: [],
    textureAversions: [],
    favoriteIngredients: [],
    completedRecipesCount: 0,
    achievements: [],
    accessibilitySettings: {
      voiceControlEnabled: false,
      gestureControlEnabled: false,
      highContrastMode: false,
      largeFont: false,
    },
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  };

  const mockRecipe = {
    id: 'r-1',
    title: 'Omelete de Tomate',
    imageUrl: 'https://images.tempera.com/omelete.jpg',
    estimatedTimeMinutes: 15,
    tags: ['cafe-da-manha', 'rapido'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mealPlannerService = new MealPlannerService();

    mockPlannerDoc = {
      id: 'current_week',
      exists: true,
      data: vi.fn().mockReturnValue(createEmptyWeeklyPlan()),
      set: vi.fn().mockResolvedValue(undefined),
      get: vi.fn(),
    };
    mockPlannerDoc.get.mockResolvedValue(mockPlannerDoc);

    mockUsersCollection = {
      doc: vi.fn().mockReturnValue({
        collection: vi.fn().mockReturnValue({
          doc: vi.fn().mockReturnValue(mockPlannerDoc),
        }),
      }),
    };

    mockDb = {
      collection: vi.fn().mockReturnValue(mockUsersCollection),
    };

    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('getWeeklyPlan', () => {
    it('deve retornar plano vazio de 7 dias se não houver plano salvo', async () => {
      mockPlannerDoc.exists = false;
      const plan = await mealPlannerService.getWeeklyPlan('u1');

      expect(plan.monday).toBeDefined();
      expect(plan.sunday).toBeDefined();
      expect(plan.monday.lunch).toBeNull();
    });
  });

  describe('setSlot', () => {
    it('deve agendar uma receita existente no almoço de segunda-feira', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue(mockRecipe as any);

      const plan = await mealPlannerService.setSlot('u1', {
        dayOfWeek: DayOfWeek.MONDAY,
        slot: MealSlot.LUNCH,
        recipeId: 'r-1',
        notes: 'Comer com salada verde',
      });

      expect(recipesService.getById).toHaveBeenCalledWith('r-1', 'u1');
      expect(plan.monday.lunch?.recipeTitle).toBe('Omelete de Tomate');
      expect(plan.monday.lunch?.isCustom).toBe(false);
      expect(mockPlannerDoc.set).toHaveBeenCalled();
    });

    it('deve agendar um prato customizado no jantar de sexta-feira', async () => {
      const plan = await mealPlannerService.setSlot('u1', {
        dayOfWeek: DayOfWeek.FRIDAY,
        slot: MealSlot.DINNER,
        customTitle: 'Jantar fora com amigos',
      });

      expect(plan.friday.dinner?.recipeTitle).toBe('Jantar fora com amigos');
      expect(plan.friday.dinner?.isCustom).toBe(true);
    });

    it('deve lançar 404 se a receita não existir', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue(null);

      await expect(
        mealPlannerService.setSlot('u1', {
          dayOfWeek: DayOfWeek.MONDAY,
          slot: MealSlot.LUNCH,
          recipeId: 'non-existent',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('removeSlot', () => {
    it('deve remover a refeição do slot', async () => {
      const plan = await mealPlannerService.removeSlot('u1', {
        dayOfWeek: DayOfWeek.MONDAY,
        slot: MealSlot.LUNCH,
      });

      expect(plan.monday.lunch).toBeNull();
      expect(mockPlannerDoc.set).toHaveBeenCalled();
    });
  });

  describe('generateAiPlan', () => {
    it('deve gerar cardápio semanal completo com receitas elegíveis do ForYou', async () => {
      vi.mocked(forYouService.getForYouFeed).mockResolvedValue({
        timePeriod: 'lunch',
        timeLabel: 'Almoço',
        items: [
          {
            id: 'r-breakfast',
            title: 'Panqueca',
            tags: ['cafe-da-manha'],
          } as any,
          {
            id: 'r-lunch',
            title: 'Frango com Arroz',
            tags: ['almoco'],
          } as any,
          {
            id: 'r-dinner',
            title: 'Sopa de Legumes',
            tags: ['jantar'],
          } as any,
        ],
      });

      const plan = await mealPlannerService.generateAiPlan('u1', mockUser);

      expect(plan.monday.breakfast?.recipeTitle).toBe('Panqueca');
      expect(plan.monday.lunch?.recipeTitle).toBe('Frango com Arroz');
      expect(plan.monday.dinner?.recipeTitle).toBe('Sopa de Legumes');
      expect(mockPlannerDoc.set).toHaveBeenCalled();
    });
  });

  describe('exportToShoppingList', () => {
    it('deve exportar todos os ingredientes do plano semanal para a Lista de Compras', async () => {
      const savedPlan = createEmptyWeeklyPlan();
      savedPlan.monday.lunch = {
        recipeId: 'r-1',
        recipeTitle: 'Omelete',
        recipeImageUrl: null,
        estimatedTimeMinutes: 15,
        isCustom: false,
        notes: null,
        updatedAt: '',
      };
      mockPlannerDoc.data.mockReturnValue(savedPlan);

      vi.mocked(shoppingListService.addRecipeIngredients).mockResolvedValue([
        { id: 'item-1', name: 'Ovos', quantity: '2' } as any,
      ]);

      const result = await mealPlannerService.exportToShoppingList('u1');

      expect(result.recipesCount).toBe(1);
      expect(result.addedItemsCount).toBe(1);
      expect(shoppingListService.addRecipeIngredients).toHaveBeenCalledWith('u1', {
        recipeId: 'r-1',
      });
    });
  });
});
