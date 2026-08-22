import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RecipesService } from './recipes.service.js';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../auth/auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
  getFirebaseAuth: vi.fn(),
}));

describe('RecipesService', () => {
  let recipesService: RecipesService;

  const mockDocRef = {
    id: 'recipe-doc-123',
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  };

  const mockQuery = {
    orderBy: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    startAt: vi.fn().mockReturnThis(),
    endAt: vi.fn().mockReturnThis(),
    startAfter: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    get: vi.fn(),
  };

  const mockCollection = {
    doc: vi.fn().mockReturnValue(mockDocRef),
    orderBy: vi.fn().mockReturnValue(mockQuery),
    where: vi.fn().mockReturnValue(mockQuery),
    limit: vi.fn().mockReturnValue(mockQuery),
  };

  const mockFirestore = {
    collection: vi.fn().mockReturnValue(mockCollection),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    recipesService = new RecipesService();
    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockFirestore as any);
  });

  describe('create', () => {
    it('deve criar uma nova receita indexando titleLower e persistindo no Firestore', async () => {
      mockDocRef.set.mockResolvedValue(undefined);

      const recipeDTO = {
        title: 'Frango com Ervas Finas',
        description: 'Receita rápida e deliciosa',
        ingredients: [{ name: 'Frango', quantity: '500g' }],
        steps: [{ order: 0, instruction: 'Grelhe o frango' }],
        tags: ['rapido', 'proteico'],
        allergens: [],
        textureTags: [],
        difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
      };

      const result = await recipesService.create(recipeDTO, 'team-member-uid-456');

      expect(mockFirestore.collection).toHaveBeenCalledWith('recipes');
      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Frango com Ervas Finas',
          titleLower: 'frango com ervas finas',
          isOfficial: true,
          authorName: 'Tempera Oficial',
          createdBy: 'team-member-uid-456',
        })
      );
      expect(result.id).toBe('recipe-doc-123');
      expect(result.isOfficial).toBe(true);
      expect(result.authorName).toBe('Tempera Oficial');
      expect(result.createdBy).toBe('team-member-uid-456');
    });
  });

  describe('getById', () => {
    it('deve retornar a receita quando encontrada', async () => {
      const mockRecipe = {
        id: 'r1',
        title: 'Salada Crocante',
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => mockRecipe,
      });

      const result = await recipesService.getById('r1');
      expect(result).toEqual(mockRecipe);
    });

    it('deve retornar null quando a receita não existir', async () => {
      mockDocRef.get.mockResolvedValue({ exists: false });

      const result = await recipesService.getById('not-found');
      expect(result).toBeNull();
    });
  });

  describe('getNextStep (Navegação sequencial por voz/gestos)', () => {
    it('deve retornar o primeiro passo quando currentStep for -1', async () => {
      const mockRecipe = {
        id: 'r1',
        title: 'Bolo de Cenoura',
        steps: [
          { order: 0, instruction: 'Bata os ovos e cenoura', estimatedTimeMinutes: 5 },
          { order: 1, instruction: 'Misture a farinha e asse', estimatedTimeMinutes: 40 },
        ],
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => mockRecipe,
      });

      const next = await recipesService.getNextStep('r1', -1);

      expect(next.finished).toBe(false);
      expect(next.step?.order).toBe(0);
      expect(next.step?.instruction).toBe('Bata os ovos e cenoura');
      expect(next.totalSteps).toBe(2);
    });

    it('deve indicar finished: true quando o usuário já estiver no último passo', async () => {
      const mockRecipe = {
        id: 'r1',
        title: 'Bolo de Cenoura',
        steps: [
          { order: 0, instruction: 'Passo 1' },
          { order: 1, instruction: 'Passo 2 (Final)' },
        ],
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => mockRecipe,
      });

      const next = await recipesService.getNextStep('r1', 1);

      expect(next.finished).toBe(true);
      expect(next.step).toBeNull();
    });
  });

  describe('list (com filtro por perfil de restrições alimentares do usuário)', () => {
    it('deve filtrar e remover receitas com alérgenos ou texturas que o usuário evita', async () => {
      const mockRecipes = [
        {
          id: '1',
          title: 'Iogurte com Amendoim',
          allergens: ['amendoim', 'lactose'],
          textureTags: ['pastoso'],
        },
        {
          id: '2',
          title: 'Frango com Batatas',
          allergens: [],
          textureTags: ['macio'],
        },
      ];

      mockQuery.get.mockResolvedValue({
        docs: mockRecipes.map((r) => ({ data: () => r })),
      });

      const userProfile: UserProfile = {
        uid: 'u1',
        email: 'user@tempera.com.br',
        displayName: null,
        photoURL: null,
        birthDate: null,
        role: UserRole.USER,
        culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
        diseases: [],
        diets: [],
        dietaryRestrictions: ['amendoim'], // Usuário tem alergia a amendoim!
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
        createdAt: '',
        updatedAt: '',
      };

      const result = await recipesService.list({ limit: 10 }, userProfile);

      // Deve ter excluído a receita 1 (que contém amendoim) e mantido apenas a receita 2
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('2');
    });
  });
});
