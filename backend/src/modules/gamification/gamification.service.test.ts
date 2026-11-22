import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GamificationService } from './gamification.service.js';
import { recipesService } from '../recipes/recipes.service.js';
import * as firebaseConfig from '../../config/firebase.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../recipes/recipes.service.js', () => ({
  recipesService: {
    getById: vi.fn(),
  },
}));

describe('GamificationService', () => {
  let gamificationService: GamificationService;

  const mockHistoryDoc = {
    id: 'history-123',
    set: vi.fn(),
  };

  const mockHistoryCollection = {
    doc: vi.fn().mockReturnValue(mockHistoryDoc),
  };

  const mockUserDoc = {
    get: vi.fn(),
    set: vi.fn(),
    collection: vi.fn().mockReturnValue(mockHistoryCollection),
  };

  const mockUsersCollection = {
    doc: vi.fn().mockReturnValue(mockUserDoc),
  };

  const mockDb = {
    collection: vi.fn().mockReturnValue(mockUsersCollection),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    gamificationService = new GamificationService();
    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('completeRecipe', () => {
    it('deve registrar conclusão de receita, incrementar contador e desbloquear FIRST_DISH e HANDS_FREE_MASTER', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue({
        id: 'recipe-1',
        title: 'Risoto de Cogumelos',
        tags: ['sem-gluten'],
        allergens: [],
        estimatedTimeMinutes: 15,
      } as any);

      mockUserDoc.get.mockResolvedValue({
        exists: true,
        data: () => ({
          uid: 'user-123',
          completedRecipesCount: 0,
          achievements: [],
        }),
      });

      const result = await gamificationService.completeRecipe('user-123', 'recipe-1', {
        usedHandsFree: true,
      });

      expect(result.completedRecipesCount).toBe(1);
      expect(result.pointsEarned).toBe(520); // 50 base + 20 hands-free + (100+150+100+100) troféus
      expect(result.totalPoints).toBe(520);
      expect(result.level).toBe(4);
      expect(result.levelTitle).toBe('Mestre Culinário');
      expect(result.newAchievementsUnlocked).toHaveLength(4); // FIRST_DISH, HANDS_FREE_MASTER, INCLUSIVE_CHEF, SPEEDY_CHEF
      expect(result.nanoFeedbackMessage).toContain('Incrível');
      expect(result.nanoFeedbackMessage).toContain('+520 pts');
      expect(mockHistoryDoc.set).toHaveBeenCalled();
      expect(mockUserDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          completedRecipesCount: 1,
          points: 520,
          achievements: expect.arrayContaining(['FIRST_DISH', 'HANDS_FREE_MASTER', 'INCLUSIVE_CHEF', 'SPEEDY_CHEF']),
        }),
        { merge: true }
      );
    });

    it('deve reconhecer tags acentuadas como "Sem Glúten" e lidar com allergens ausentes sem falhar', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue({
        id: 'ai-recipe-1',
        title: 'Omelete Inclusiva',
        tags: ['Sem Glúten', 'Zero Lactose'],
        estimatedTimeMinutes: 30,
      } as any);

      mockUserDoc.get.mockResolvedValue({
        exists: true,
        data: () => ({
          uid: 'user-123',
          completedRecipesCount: 1,
          points: 150,
          achievements: ['FIRST_DISH'],
        }),
      });

      const result = await gamificationService.completeRecipe('user-123', 'ai-recipe-1', {
        usedHandsFree: false,
      });

      expect(result.pointsEarned).toBe(150); // 50 base + 100 INCLUSIVE_CHEF
      expect(result.totalPoints).toBe(300);
      expect(result.level).toBe(3);
      expect(result.newAchievementsUnlocked.map((a) => a.id)).toEqual(['INCLUSIVE_CHEF']);
    });

    it('deve conceder pontos base e bônus nutricionais ao criar uma receita', async () => {
      mockUserDoc.get.mockResolvedValue({
        exists: true,
        data: () => ({
          uid: 'user-123',
          createdRecipesCount: 0,
          completedRecipesCount: 0,
          points: 0,
          achievements: [],
        }),
      });

      const result = await gamificationService.awardRecipeCreationPoints('user-123', {
        id: 'new-recipe-1',
        title: 'Bolo de Cenoura Integral',
        nutrition: {
          calories: '240 kcal',
          carbs: '32g',
          protein: '6g',
          fat: '9g',
          fiber: '4g',
        },
      });

      expect(result.nutritionFieldsCount).toBe(5);
      // 30 base + (5 * 5) + 10 bônus completo + 80 RECIPE_CREATOR + 60 NUTRITION_PRO = 205
      expect(result.pointsEarned).toBe(205);
      expect(result.totalPoints).toBe(205);
      expect(result.newAchievementsUnlocked.map((a) => a.id)).toEqual([
        'RECIPE_CREATOR',
        'NUTRITION_PRO',
      ]);
    });
  });

  describe('listAchievements', () => {
    it('deve retornar a lista de conquistas com pontos, nível e progresso corretos', async () => {
      mockUserDoc.get.mockResolvedValue({
        exists: true,
        data: () => ({
          achievements: ['FIRST_DISH'],
          completedRecipesCount: 1,
          points: 150,
        }),
      });

      const result = await gamificationService.listAchievements('user-123');

      expect(result.total).toBe(7);
      expect(result.unlockedCount).toBe(1);
      expect(result.points).toBe(150);
      expect(result.level).toBe(2);
      expect(result.levelTitle).toBe('Cozinheiro Criativo');
      expect(result.nextLevelPoints).toBe(250);
      const firstDish = result.achievements.find((a) => a.id === 'FIRST_DISH');
      expect(firstDish?.unlocked).toBe(true);
      expect(firstDish?.points).toBe(100);
      const masterChef = result.achievements.find((a) => a.id === 'MASTER_CHEF');
      expect(masterChef?.unlocked).toBe(false);
    });
  });
});
