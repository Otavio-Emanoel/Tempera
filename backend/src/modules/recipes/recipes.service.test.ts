import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RecipesService } from './recipes.service.js';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../auth/auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';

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
    it('deve criar uma nova receita oficial quando o criador for ADMIN', async () => {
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

      const result = await recipesService.create(recipeDTO, 'admin-uid-123', true, 'Otávio (Admin)');

      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Frango com Ervas Finas',
          titleLower: 'frango com ervas finas',
          isOfficial: true,
          authorName: 'Tempera Oficial',
          createdBy: 'admin-uid-123',
        })
      );
      expect(result.isOfficial).toBe(true);
      expect(result.createdBy).toBe('admin-uid-123');
    });

    it('deve forçar isOfficial: false para usuário comum e associar seu nome de exibição', async () => {
      mockDocRef.set.mockResolvedValue(undefined);

      const recipeDTO = {
        title: 'Bolo Caseiro',
        description: 'Receita da minha avó',
        ingredients: [{ name: 'Farinha', quantity: '2 xícaras' }],
        steps: [{ order: 0, instruction: 'Misture tudo' }],
        isOfficial: true, // Tentativa de forjar selo oficial
      };

      const result = await recipesService.create(recipeDTO, 'user-uid-789', false, 'Chef Maria');

      expect(result.isOfficial).toBe(false);
      expect(result.authorName).toBe('Chef Maria');
      expect(result.createdBy).toBe('user-uid-789');
    });

    it('deve persistir imageUrl: null e omitir nutrition quando não informados', async () => {
      mockDocRef.set.mockResolvedValue(undefined);

      const result = await recipesService.create(
        {
          title: 'Arroz Simples',
          description: 'Sem foto de capa',
          ingredients: [{ name: 'Arroz', quantity: '1 xícara' }],
          steps: [{ order: 0, instruction: 'Cozinhe o arroz' }],
          imageUrl: null,
        },
        'user-uid-1',
        false,
        'Chef Ana'
      );

      const savedPayload = mockDocRef.set.mock.calls[0][0];
      expect(savedPayload.imageUrl).toBeNull();
      expect('nutrition' in savedPayload).toBe(false);
      expect(result.imageUrl).toBeNull();
    });
  });

  describe('update & delete authorization', () => {
    it('deve permitir que o autor edite sua própria receita', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          title: 'Bolo',
          createdBy: 'user-uid-789',
        }),
      });

      const updated = await recipesService.update(
        'recipe-doc-123',
        { title: 'Bolo de Laranja' },
        'user-uid-789',
        false
      );

      expect(updated.title).toBe('Bolo de Laranja');
      expect(mockDocRef.set).toHaveBeenCalled();
    });

    it('deve bloquear usuário comum tentando editar receita de outro autor', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          title: 'Bolo',
          createdBy: 'user-outro-autor',
        }),
      });

      await expect(
        recipesService.update('recipe-doc-123', { title: 'Hacked' }, 'user-invasor', false)
      ).rejects.toThrow(AppError);
    });

    it('deve permitir que ADMIN edite qualquer receita para fins de moderação', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          title: 'Receita com Conteúdo Inadequado',
          createdBy: 'user-comum',
        }),
      });

      const updated = await recipesService.update(
        'recipe-doc-123',
        { title: 'Receita Moderada' },
        'admin-uid',
        true
      );

      expect(updated.title).toBe('Receita Moderada');
    });

    it('deve bloquear usuário comum tentando excluir receita de outro autor', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          createdBy: 'user-outro-autor',
        }),
      });

      await expect(recipesService.delete('recipe-doc-123', 'user-invasor', false)).rejects.toThrow(
        AppError
      );
    });

    it('deve excluir avaliações em cascata antes de remover a receita', async () => {
      const revDelete = vi.fn().mockResolvedValue(undefined);
      const batchDelete = vi.fn();
      const batchCommit = vi.fn().mockResolvedValue(undefined);

      const cascadeDocRef = {
        id: 'recipe-doc-123',
        get: vi.fn().mockResolvedValue({
          exists: true,
          data: () => ({
            id: 'recipe-doc-123',
            createdBy: 'author-uid-1',
          }),
        }),
        delete: vi.fn().mockResolvedValue(undefined),
        collection: vi.fn().mockReturnValue({
          get: vi.fn().mockResolvedValue({
            docs: [{ ref: { delete: revDelete } }, { ref: { delete: revDelete } }],
          }),
        }),
      };

      mockCollection.doc.mockReturnValueOnce(cascadeDocRef);
      vi.mocked(firebaseConfig.getDb).mockReturnValue({
        collection: vi.fn().mockReturnValue(mockCollection),
        batch: vi.fn().mockReturnValue({
          delete: batchDelete,
          commit: batchCommit,
        }),
      } as any);

      await recipesService.delete('recipe-doc-123', 'author-uid-1', false);

      expect(cascadeDocRef.collection).toHaveBeenCalledWith('reviews');
      expect(batchDelete).toHaveBeenCalledTimes(2);
      expect(batchCommit).toHaveBeenCalledTimes(1);
      expect(cascadeDocRef.delete).toHaveBeenCalledTimes(1);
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

  describe('delete', () => {
    it('deve permitir que o autor exclua sua própria receita', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          title: 'Minha Receita',
          createdBy: 'author-uid-1',
        }),
      });
      mockDocRef.delete.mockResolvedValue(undefined);

      await recipesService.delete('recipe-doc-123', 'author-uid-1', false);

      expect(mockDocRef.delete).toHaveBeenCalledTimes(1);
    });

    it('deve bloquear usuário não-admin tentando excluir receita de outro autor', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          title: 'Receita de Outro Autor',
          createdBy: 'author-uid-1',
        }),
      });

      await expect(
        recipesService.delete('recipe-doc-123', 'outro-usuario', false)
      ).rejects.toThrow(AppError);
      expect(mockDocRef.delete).not.toHaveBeenCalled();
    });

    it('deve permitir que ADMIN exclua receita de qualquer autor', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          id: 'recipe-doc-123',
          title: 'Receita Moderação',
          createdBy: 'author-uid-1',
        }),
      });
      mockDocRef.delete.mockResolvedValue(undefined);

      await recipesService.delete('recipe-doc-123', 'admin-uid-99', true);

      expect(mockDocRef.delete).toHaveBeenCalledTimes(1);
    });
  });

  describe('matchByIngredients', () => {
    it('deve ranquear receitas reais do banco compatíveis com os ingredientes da geladeira', async () => {
      mockQuery.get.mockResolvedValueOnce({
        docs: [
          {
            data: () => ({
              id: 'r1',
              title: 'Omelete de Tomate',
              titleLower: 'omelete de tomate',
              description: '',
              ingredients: [
                { name: 'Ovos', quantity: '2 unidades' },
                { name: 'Tomate', quantity: '1 unidade' },
                { name: 'Queijo', quantity: '50g' },
              ],
              steps: [{ order: 1, instruction: 'Bata os ovos' }],
              tags: ['Rápido'],
              allergens: [],
              textureTags: [],
              difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
              averageRating: 4.9,
              isOfficial: true,
              authorName: 'Chef Tempera',
              createdBy: 'admin',
              createdAt: '',
              updatedAt: '',
            }),
          },
          {
            data: () => ({
              id: 'r2',
              title: 'Vitamina de Banana',
              titleLower: 'vitamina de banana',
              description: '',
              ingredients: [
                { name: 'Banana', quantity: '2 unidades' },
                { name: 'Leite vegetal', quantity: '200ml' },
              ],
              steps: [{ order: 1, instruction: 'Bata tudo' }],
              tags: [],
              allergens: [],
              textureTags: [],
              difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
              isOfficial: true,
              authorName: 'Chef Tempera',
              createdBy: 'admin',
              createdAt: '',
              updatedAt: '',
            }),
          },
        ],
      });

      const result = await recipesService.matchByIngredients(['ovo', 'tomate'], null, 10);

      expect(result.matchedFromDatabase).toBe(true);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('r1');
      expect(result.items[0].matchedCount).toBe(2);
      expect(result.items[0].matchPercentage).toBe(67);
      expect(result.items[0].missingIngredients).toEqual(['Queijo']);
    });

    it('deve priorizar receitas com menos ingredientes faltantes, mais fáceis e mais rápidas no topo', async () => {
      mockQuery.get.mockResolvedValueOnce({
        docs: [
          {
            data: () => ({
              id: 'complex',
              title: 'Moqueca Elaborada',
              titleLower: 'moqueca elaborada',
              description: '',
              ingredients: [
                { name: 'Ovo', quantity: '2' },
                { name: 'Tomate', quantity: '2' },
                { name: 'Cebola', quantity: '1' },
                { name: 'Leite de coco', quantity: '200ml' },
                { name: 'Azeite de dendê', quantity: '2 colheres' },
                { name: 'Coentro', quantity: '1 maço' },
                { name: 'Pimentão', quantity: '1' },
                { name: 'Peixe', quantity: '500g' },
              ],
              steps: [{ order: 1, instruction: 'Cozinhe tudo' }],
              tags: [],
              allergens: [],
              textureTags: [],
              difficultyLevel: CulinaryLiteracyLevel.ADVANCED,
              estimatedTimeMinutes: 60,
              averageRating: 5.0,
              isOfficial: true,
              authorName: 'Chef',
              createdBy: 'admin',
              createdAt: '',
              updatedAt: '',
            }),
          },
          {
            data: () => ({
              id: 'medium-1missing-slow',
              title: 'Omelete Médio Demorado',
              titleLower: 'omelete medio demorado',
              description: '',
              ingredients: [
                { name: 'Ovo', quantity: '2' },
                { name: 'Tomate', quantity: '1' },
                { name: 'Queijo', quantity: '50g' },
              ],
              steps: [{ order: 1, instruction: 'Prepare' }],
              tags: [],
              allergens: [],
              textureTags: [],
              difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
              estimatedTimeMinutes: 25,
              averageRating: 4.8,
              isOfficial: true,
              authorName: 'Chef',
              createdBy: 'admin',
              createdAt: '',
              updatedAt: '',
            }),
          },
          {
            data: () => ({
              id: 'easy-1missing-fast',
              title: 'Omelete Simples Rápido',
              titleLower: 'omelete simples rapido',
              description: '',
              ingredients: [
                { name: 'Ovo', quantity: '2' },
                { name: 'Tomate', quantity: '1' },
                { name: 'Sal', quantity: 'a gosto' },
              ],
              steps: [{ order: 1, instruction: 'Frite' }],
              tags: [],
              allergens: [],
              textureTags: [],
              difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
              estimatedTimeMinutes: 10,
              averageRating: 4.5,
              isOfficial: true,
              authorName: 'Chef',
              createdBy: 'admin',
              createdAt: '',
              updatedAt: '',
            }),
          },
        ],
      });

      const result = await recipesService.matchByIngredients(['ovo', 'tomate', 'cebola'], null, 10);

      expect(result.items.map((item) => item.id)).toEqual([
        'easy-1missing-fast',
        'medium-1missing-slow',
        'complex',
      ]);
      expect(result.items.map((item) => item.missingIngredients.length)).toEqual([1, 1, 5]);
    });
  });
});
