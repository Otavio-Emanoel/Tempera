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
      expect(result.newAchievementsUnlocked).toHaveLength(4); // FIRST_DISH, HANDS_FREE_MASTER, INCLUSIVE_CHEF, SPEEDY_CHEF
      expect(result.nanoFeedbackMessage).toContain('Incrível');
      expect(mockHistoryDoc.set).toHaveBeenCalled();
      expect(mockUserDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          completedRecipesCount: 1,
          achievements: expect.arrayContaining(['FIRST_DISH', 'HANDS_FREE_MASTER', 'INCLUSIVE_CHEF', 'SPEEDY_CHEF']),
        }),
        { merge: true }
      );
    });
  });

  describe('listAchievements', () => {
    it('deve retornar a lista de conquistas com status de desbloqueio correto', async () => {
      mockUserDoc.get.mockResolvedValue({
        exists: true,
        data: () => ({
          achievements: ['FIRST_DISH'],
        }),
      });

      const result = await gamificationService.listAchievements('user-123');

      expect(result.total).toBe(5);
      expect(result.unlockedCount).toBe(1);
      const firstDish = result.achievements.find((a) => a.id === 'FIRST_DISH');
      expect(firstDish?.unlocked).toBe(true);
      const masterChef = result.achievements.find((a) => a.id === 'MASTER_CHEF');
      expect(masterChef?.unlocked).toBe(false);
    });
  });
});
