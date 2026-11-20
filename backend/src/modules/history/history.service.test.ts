import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HistoryService } from './history.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { recipesService } from '../recipes/recipes.service.js';
import { gamificationService } from '../gamification/gamification.service.js';
import { AppError } from '../../errors/AppError.js';
import { CulinaryLiteracyLevel } from '../auth/auth.schema.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../recipes/recipes.service.js', () => ({
  recipesService: {
    getById: vi.fn(),
  },
}));

vi.mock('../gamification/gamification.service.js', () => ({
  gamificationService: {
    completeRecipe: vi.fn(),
  },
}));

describe('HistoryService (Histórico de Preparos e Galeria Meus Pratos)', () => {
  let historyService: HistoryService;
  let mockHistoryDoc: any;
  let mockHistoryCollection: any;
  let mockUsersCollection: any;
  let mockDb: any;

  const mockRecipe = {
    id: 'recipe-123',
    title: 'Frango com Ervas',
    imageUrl: 'https://images.tempera.com/frango.jpg',
    tags: ['proteico', 'rapido', 'pouco-sal'],
    estimatedTimeMinutes: 20,
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    historyService = new HistoryService();

    mockHistoryDoc = {
      id: 'history-item-1',
      exists: true,
      data: vi.fn().mockReturnValue({
        id: 'history-item-1',
        recipeId: 'recipe-123',
        recipeTitle: 'Frango com Ervas',
        recipeImageUrl: 'https://images.tempera.com/frango.jpg',
        cookedImageUrl: 'https://storage.tempera.app/photos/meu-frango.jpg',
        notes: 'Ficou maravilhoso!',
        timeSpentMinutes: 20,
        tags: ['proteico', 'rapido', 'pouco-sal'],
        cookedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }),
      set: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      get: vi.fn(),
    };
    mockHistoryDoc.get.mockResolvedValue(mockHistoryDoc);

    mockHistoryCollection = {
      doc: vi.fn().mockReturnValue(mockHistoryDoc),
      orderBy: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({
          get: vi.fn().mockResolvedValue({
            docs: [mockHistoryDoc],
          }),
        }),
      }),
      get: vi.fn().mockResolvedValue({
        docs: [mockHistoryDoc],
      }),
    };

    mockUsersCollection = {
      doc: vi.fn().mockReturnValue({
        collection: vi.fn().mockReturnValue(mockHistoryCollection),
      }),
    };

    mockDb = {
      collection: vi.fn().mockReturnValue(mockUsersCollection),
    };

    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('recordCooking', () => {
    it('deve registrar o preparo da receita com foto e disparar gamificação', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue(mockRecipe as any);
      vi.mocked(gamificationService.completeRecipe).mockResolvedValue({
        recipeId: 'recipe-123',
        completedRecipesCount: 1,
        pointsEarned: 50,
        totalPoints: 50,
        level: 1,
        levelTitle: 'Aprendiz da Cozinha',
        newAchievementsUnlocked: [],
        totalAchievementsUnlocked: 1,
        nanoFeedbackMessage: 'Parabéns!',
      });

      const result = await historyService.recordCooking('u1', {
        recipeId: 'recipe-123',
        cookedImageUrl: 'https://storage.tempera.app/photos/meu-frango.jpg',
        notes: 'Ficou maravilhoso!',
      });

      expect(result.historyItem.recipeTitle).toBe('Frango com Ervas');
      expect(result.historyItem.cookedImageUrl).toBe('https://storage.tempera.app/photos/meu-frango.jpg');
      expect(result.historyItem.usedHandsFree).toBe(false);
      expect(mockHistoryDoc.set).toHaveBeenCalled();
      expect(recipesService.getById).toHaveBeenCalledWith('recipe-123', 'u1');
      expect(gamificationService.completeRecipe).toHaveBeenCalledWith(
        'u1',
        'recipe-123',
        {
          notes: 'Ficou maravilhoso!',
          usedHandsFree: false,
        },
        { skipHistoryWrite: true }
      );
    });

    it('deve repassar usedHandsFree=true e evitar duplicação de histórico na gamificação', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue(mockRecipe as any);
      vi.mocked(gamificationService.completeRecipe).mockResolvedValue({
        recipeId: 'recipe-123',
        completedRecipesCount: 1,
        pointsEarned: 70,
        totalPoints: 120,
        level: 2,
        levelTitle: 'Cozinheiro Criativo',
        newAchievementsUnlocked: [],
        totalAchievementsUnlocked: 2,
        nanoFeedbackMessage: 'Incrível!',
      });

      const result = await historyService.recordCooking('u1', {
        recipeId: 'recipe-123',
        usedHandsFree: true,
        timeSpentMinutes: 18,
      });

      expect(result.historyItem.usedHandsFree).toBe(true);
      expect(gamificationService.completeRecipe).toHaveBeenCalledWith(
        'u1',
        'recipe-123',
        {
          notes: undefined,
          usedHandsFree: true,
        },
        { skipHistoryWrite: true }
      );
    });

    it('deve lançar 404 se a receita não for encontrada', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue(null);

      await expect(
        historyService.recordCooking('u1', { recipeId: 'non-existent' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('listHistory', () => {
    it('deve listar os itens históricos de preparo', async () => {
      const result = await historyService.listHistory('u1', { limit: 10 });
      expect(result.total).toBe(1);
      expect(result.items[0].recipeTitle).toBe('Frango com Ervas');
    });
  });

  describe('getHistoryStats', () => {
    it('deve calcular estatísticas mensais e galeria de fotos', async () => {
      const stats = await historyService.getHistoryStats('u1');

      expect(stats.totalCooked).toBe(1);
      expect(stats.cookedThisMonth).toBe(1);
      expect(stats.topTags.length).toBeGreaterThan(0);
      expect(stats.recentPhotos).toHaveLength(1);
      expect(stats.recentPhotos[0].photoUrl).toBe('https://storage.tempera.app/photos/meu-frango.jpg');
    });
  });

  describe('deleteHistoryItem', () => {
    it('deve remover um registro de histórico', async () => {
      await historyService.deleteHistoryItem('u1', 'history-item-1');
      expect(mockHistoryDoc.delete).toHaveBeenCalled();
    });

    it('deve lançar 404 se o registro não existir', async () => {
      mockHistoryDoc.exists = false;
      await expect(
        historyService.deleteHistoryItem('u1', 'non-existent')
      ).rejects.toThrow(AppError);
    });
  });
});
