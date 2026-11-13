import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FavoritesService } from './favorites.service.js';
import { recipesService } from '../recipes/recipes.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../recipes/recipes.service.js', () => ({
  recipesService: {
    getById: vi.fn(),
  },
}));

describe('FavoritesService', () => {
  let favoritesService: FavoritesService;

  const mockFavDoc = {
    exists: false,
    delete: vi.fn(),
    set: vi.fn(),
    get: vi.fn(),
  };

  const mockFavoritesCollection = {
    doc: vi.fn().mockReturnValue(mockFavDoc),
    orderBy: vi.fn().mockReturnValue({
      get: vi.fn().mockResolvedValue({
        empty: false,
        docs: [{ id: 'recipe-1' }, { id: 'recipe-2' }],
      }),
    }),
  };

  const mockUserDoc = {
    collection: vi.fn().mockReturnValue(mockFavoritesCollection),
  };

  const mockUsersCollection = {
    doc: vi.fn().mockReturnValue(mockUserDoc),
  };

  const mockDb = {
    collection: vi.fn().mockReturnValue(mockUsersCollection),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    favoritesService = new FavoritesService();
    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('toggleFavorite', () => {
    it('deve adicionar aos favoritos quando ainda não estiver favoritado', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue({
        id: 'recipe-1',
        title: 'Moqueca Vegana',
      } as any);

      mockFavDoc.get.mockResolvedValue({ exists: false });

      const result = await favoritesService.toggleFavorite('user-123', 'recipe-1');

      expect(recipesService.getById).toHaveBeenCalledWith('recipe-1', 'user-123');
      expect(result.isFavorite).toBe(true);
      expect(result.message).toContain('adicionada');
      expect(mockFavDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          recipeId: 'recipe-1',
          recipeTitle: 'Moqueca Vegana',
        })
      );
    });

    it('deve remover dos favoritos quando já estiver favoritado', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue({
        id: 'recipe-1',
        title: 'Moqueca Vegana',
      } as any);

      mockFavDoc.get.mockResolvedValue({ exists: true, delete: mockFavDoc.delete });

      const result = await favoritesService.toggleFavorite('user-123', 'recipe-1');

      expect(result.isFavorite).toBe(false);
      expect(result.message).toContain('removida');
      expect(mockFavDoc.delete).toHaveBeenCalled();
    });

    it('deve lançar AppError se a receita não existir no banco', async () => {
      vi.mocked(recipesService.getById).mockResolvedValue(null);

      await expect(
        favoritesService.toggleFavorite('user-123', 'non-existent')
      ).rejects.toThrow(AppError);
    });
  });

  describe('listFavorites', () => {
    it('deve buscar e retornar os objetos completos das receitas favoritadas', async () => {
      vi.mocked(recipesService.getById).mockImplementation(async (id) => {
        if (id === 'recipe-1') return { id: 'recipe-1', title: 'Receita 1' } as any;
        if (id === 'recipe-2') return { id: 'recipe-2', title: 'Receita 2' } as any;
        return null;
      });

      const result = await favoritesService.listFavorites('user-123');

      expect(recipesService.getById).toHaveBeenCalledWith('recipe-1', 'user-123');
      expect(recipesService.getById).toHaveBeenCalledWith('recipe-2', 'user-123');
      expect(result.total).toBe(2);
      expect(result.items).toHaveLength(2);
      expect(result.items[0].id).toBe('recipe-1');
    });
  });
});
