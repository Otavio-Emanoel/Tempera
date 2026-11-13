import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ShoppingListService } from './shopping-list.service.js';
import { autoCategorizeIngredient } from './shopping-list.categorizer.js';
import { ShoppingCategory } from './shopping-list.schema.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

describe('ShoppingList (Lista de Compras Inteligente)', () => {
  let shoppingListService: ShoppingListService;
  let mockDoc: any;
  let mockShoppingCollection: any;
  let mockAiRecipesCollection: any;
  let mockUsersCollection: any;
  let mockRecipesCollection: any;
  let mockBatch: any;
  let mockDb: any;

  beforeEach(() => {
    vi.clearAllMocks();
    shoppingListService = new ShoppingListService();

    mockDoc = {
      id: 'item-1',
      exists: true,
      data: vi.fn().mockReturnValue({
        id: 'item-1',
        name: 'Tomate',
        quantity: '3 unidades',
        category: ShoppingCategory.PRODUCE,
        checked: false,
        sourceRecipeId: null,
        sourceRecipeTitle: null,
        createdAt: '2026-08-20T00:00:00Z',
        updatedAt: '2026-08-20T00:00:00Z',
      }),
      set: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      get: vi.fn(),
    };
    mockDoc.get.mockResolvedValue(mockDoc);

    mockShoppingCollection = {
      doc: vi.fn().mockReturnValue(mockDoc),
      orderBy: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue({
          docs: [mockDoc],
        }),
      }),
      where: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue({
          empty: false,
          size: 1,
          docs: [mockDoc],
        }),
      }),
      get: vi.fn().mockResolvedValue({
        empty: false,
        size: 1,
        docs: [mockDoc],
      }),
    };

    mockAiRecipesCollection = {
      doc: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue({ exists: false }),
      }),
    };

    mockUsersCollection = {
      doc: vi.fn().mockReturnValue({
        collection: vi.fn((subName: string) => {
          if (subName === 'ai_recipes') return mockAiRecipesCollection;
          return mockShoppingCollection;
        }),
      }),
    };

    mockRecipesCollection = {
      doc: vi.fn().mockReturnValue({
        set: vi.fn().mockResolvedValue(undefined),
        get: vi.fn().mockResolvedValue({
          exists: true,
          data: () => ({
            id: 'recipe-123',
            title: 'Omelete de Forno',
            ingredients: [
              { name: 'Ovos', quantity: '4 unidades' },
              { name: 'Peito de Frango', quantity: '200g' },
              { name: 'Orégano', quantity: '1 colher' },
            ],
          }),
        }),
      }),
    };

    mockBatch = {
      set: vi.fn(),
      delete: vi.fn(),
      commit: vi.fn().mockResolvedValue(undefined),
    };

    mockDb = {
      collection: vi.fn((name: string) => {
        if (name === 'users') return mockUsersCollection;
        if (name === 'recipes') return mockRecipesCollection;
        return { doc: vi.fn() };
      }),
      collectionGroup: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({ empty: true, docs: [] }),
          }),
        }),
      }),
      batch: vi.fn().mockReturnValue(mockBatch),
    };

    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('autoCategorizeIngredient (Categorizador Semântico)', () => {
    it('deve categorizar hortifrúti corretamente', () => {
      expect(autoCategorizeIngredient('Tomate Italiano')).toBe(ShoppingCategory.PRODUCE);
      expect(autoCategorizeIngredient('Cenoura ralada')).toBe(ShoppingCategory.PRODUCE);
      expect(autoCategorizeIngredient('Alface crespa')).toBe(ShoppingCategory.PRODUCE);
    });

    it('deve categorizar açougue e proteínas corretamente', () => {
      expect(autoCategorizeIngredient('Peito de frango desfiado')).toBe(ShoppingCategory.BUTCHERY);
      expect(autoCategorizeIngredient('Carne moída (patinho)')).toBe(ShoppingCategory.BUTCHERY);
      expect(autoCategorizeIngredient('Salmão fresco')).toBe(ShoppingCategory.BUTCHERY);
    });

    it('deve categorizar laticínios e ovos corretamente', () => {
      expect(autoCategorizeIngredient('Leite desnatado')).toBe(ShoppingCategory.DAIRY);
      expect(autoCategorizeIngredient('Queijo mussarela')).toBe(ShoppingCategory.DAIRY);
      expect(autoCategorizeIngredient('Ovos caipiras')).toBe(ShoppingCategory.DAIRY);
    });

    it('deve categorizar despensa e grãos corretamente', () => {
      expect(autoCategorizeIngredient('Arroz integral')).toBe(ShoppingCategory.PANTRY);
      expect(autoCategorizeIngredient('Azeite de oliva extra virgem')).toBe(ShoppingCategory.PANTRY);
      expect(autoCategorizeIngredient('Farinha de aveia')).toBe(ShoppingCategory.PANTRY);
    });

    it('deve categorizar temperos e especiarias corretamente', () => {
      expect(autoCategorizeIngredient('Orégano seco')).toBe(ShoppingCategory.SPICES);
      expect(autoCategorizeIngredient('Sal marinho')).toBe(ShoppingCategory.SPICES);
      expect(autoCategorizeIngredient('Pimenta do reino')).toBe(ShoppingCategory.SPICES);
    });

    it('deve categorizar padaria corretamente', () => {
      expect(autoCategorizeIngredient('Pão de forma integral')).toBe(ShoppingCategory.BAKERY);
      expect(autoCategorizeIngredient('Torrada')).toBe(ShoppingCategory.BAKERY);
    });

    it('deve usar OTHER como fallback para itens desconhecidos', () => {
      expect(autoCategorizeIngredient('Item misterioso 123')).toBe(ShoppingCategory.OTHER);
    });
  });

  describe('addItem', () => {
    it('deve adicionar um item avulso e autocategorizá-lo', async () => {
      const item = await shoppingListService.addItem('u1', {
        name: 'Banana prata',
        quantity: '1 dúzia',
      });

      expect(item.name).toBe('Banana prata');
      expect(item.category).toBe(ShoppingCategory.PRODUCE);
      expect(item.checked).toBe(false);
      expect(mockDoc.set).toHaveBeenCalled();
    });
  });

  describe('addRecipeIngredients', () => {
    it('deve adicionar todos os ingredientes de uma receita com autocategorização', async () => {
      const items = await shoppingListService.addRecipeIngredients('u1', {
        recipeId: 'recipe-123',
      });

      expect(items).toHaveLength(3);
      expect(mockBatch.set).toHaveBeenCalledTimes(3);
      expect(mockBatch.commit).toHaveBeenCalled();

      // Verificar as categorias automáticas
      expect(items.find((i) => i.name === 'Ovos')?.category).toBe(ShoppingCategory.DAIRY);
      expect(items.find((i) => i.name === 'Peito de Frango')?.category).toBe(ShoppingCategory.BUTCHERY);
      expect(items.find((i) => i.name === 'Orégano')?.category).toBe(ShoppingCategory.SPICES);
    });

    it('deve lançar 404 se a receita não existir', async () => {
      mockRecipesCollection.doc.mockReturnValue({
        get: vi.fn().mockResolvedValue({ exists: false }),
      });

      await expect(
        shoppingListService.addRecipeIngredients('u1', { recipeId: 'non-existent' })
      ).rejects.toThrow(AppError);
    });

    it('deve resolver receita gerada por IA (users/{uid}/ai_recipes) e importar seus ingredientes', async () => {
      mockRecipesCollection.doc.mockReturnValue({
        set: vi.fn().mockResolvedValue(undefined),
        get: vi.fn().mockResolvedValue({ exists: false }),
      });
      mockAiRecipesCollection.doc.mockReturnValue({
        get: vi.fn().mockResolvedValue({
          exists: true,
          data: () => ({
            id: 'ai-recipe-1',
            title: 'Risoto Criativo do Chef Nano',
            ingredients: [{ name: 'Arroz arbóreo', quantity: '200g' }],
            steps: [{ order: 0, instruction: 'Cozinhar.', estimatedTimeMinutes: 15 }],
          }),
        }),
      });

      const items = await shoppingListService.addRecipeIngredients('u1', {
        recipeId: 'ai-recipe-1',
      });

      expect(items).toHaveLength(1);
      expect(items[0].name).toBe('Arroz arbóreo');
      expect(items[0].sourceRecipeTitle).toBe('Risoto Criativo do Chef Nano');
      expect(items[0].category).toBe(ShoppingCategory.PANTRY);
    });
  });

  describe('updateItem & deleteItem', () => {
    it('deve marcar o item como comprado (checked: true)', async () => {
      const updated = await shoppingListService.updateItem('u1', 'item-1', {
        checked: true,
      });

      expect(updated.checked).toBe(true);
      expect(mockDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({ checked: true }),
        { merge: true }
      );
    });

    it('deve remover um item existente', async () => {
      await shoppingListService.deleteItem('u1', 'item-1');
      expect(mockDoc.delete).toHaveBeenCalled();
    });

    it('deve lançar 404 se o item não existir ao tentar atualizar', async () => {
      mockDoc.exists = false;
      await expect(
        shoppingListService.updateItem('u1', 'non-existent', { checked: true })
      ).rejects.toThrow(AppError);
    });
  });

  describe('getList', () => {
    it('deve retornar resumo com métricas e itens agrupados por setor', async () => {
      const summary = await shoppingListService.getList('u1');

      expect(summary.totalItems).toBe(1);
      expect(summary.pendingItems).toBe(1);
      expect(summary.checkedItems).toBe(0);
      expect(summary.groupedByCategory[ShoppingCategory.PRODUCE]).toHaveLength(1);
    });
  });

  describe('clearChecked & clearAll', () => {
    it('deve deletar em batch os itens comprados', async () => {
      const result = await shoppingListService.clearChecked('u1');
      expect(result.deletedCount).toBe(1);
      expect(mockBatch.delete).toHaveBeenCalled();
      expect(mockBatch.commit).toHaveBeenCalled();
    });
  });
});
