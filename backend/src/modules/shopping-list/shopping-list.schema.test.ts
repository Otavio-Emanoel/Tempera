import { describe, it, expect } from 'vitest';
import {
  createShoppingItemSchema,
  updateShoppingItemSchema,
  addRecipeToShoppingListSchema,
  ShoppingCategory,
} from './shopping-list.schema.js';

describe('Schemas da Lista de Compras (Shopping List Schemas)', () => {
  describe('createShoppingItemSchema', () => {
    it('deve validar e sanitizar a criação de um item com categoria', () => {
      const input = {
        name: '  Tomate Italiano <script>alert(1)</script>  ',
        quantity: '  500g  ',
        category: ShoppingCategory.PRODUCE,
      };

      const result = createShoppingItemSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (!result.success) return;

      expect(result.data.name).not.toContain('<script>');
      expect(result.data.name).toBe('Tomate Italiano');
      expect(result.data.quantity).toBe('500g');
      expect(result.data.category).toBe(ShoppingCategory.PRODUCE);
    });

    it('deve rejeitar item com nome vazio', () => {
      const result = createShoppingItemSchema.safeParse({
        name: '',
        quantity: '1 unidade',
      });

      expect(result.success).toBe(false);
    });

    it('deve rejeitar item com quantidade vazia', () => {
      const result = createShoppingItemSchema.safeParse({
        name: 'Cenoura',
        quantity: '',
      });

      expect(result.success).toBe(false);
    });

    it('deve aceitar todas as categorias do enum ShoppingCategory', () => {
      const categories = Object.values(ShoppingCategory);
      for (const cat of categories) {
        const res = createShoppingItemSchema.safeParse({
          name: 'Item Teste',
          quantity: '1kg',
          category: cat,
        });
        expect(res.success).toBe(true);
      }
    });
  });

  describe('updateShoppingItemSchema', () => {
    it('deve permitir atualização parcial de checked e categoria', () => {
      const result = updateShoppingItemSchema.safeParse({
        checked: true,
        category: ShoppingCategory.PANTRY,
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.checked).toBe(true);
      expect(result.data.category).toBe(ShoppingCategory.PANTRY);
    });

    it('deve sanitizar novos valores de name e quantity se fornecidos', () => {
      const result = updateShoppingItemSchema.safeParse({
        name: 'Azeite Extra Virgem <b>Puro</b>',
        quantity: '500ml',
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.name).toBe('Azeite Extra Virgem Puro');
    });
  });

  describe('addRecipeToShoppingListSchema', () => {
    it('deve aceitar adicionar receita com lista de ingredientes selecionados', () => {
      const result = addRecipeToShoppingListSchema.safeParse({
        recipeId: 'rec-123',
        selectedIngredients: ['Farinha de Aveia', 'Banana Prata'],
      });

      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.recipeId).toBe('rec-123');
      expect(result.data.selectedIngredients).toHaveLength(2);
    });

    it('deve rejeitar se recipeId não for fornecido', () => {
      const result = addRecipeToShoppingListSchema.safeParse({
        recipeId: '',
      });

      expect(result.success).toBe(false);
    });
  });
});
