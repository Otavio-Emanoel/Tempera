import { describe, it, expect } from 'vitest';
import {
  createRecipeSchema,
  updateRecipeSchema,
  listRecipesQuerySchema,
  nextStepQuerySchema,
} from './recipes.schema.js';
import { CulinaryLiteracyLevel } from '../auth/auth.schema.js';

describe('Recipes Schemas Validation', () => {
  describe('createRecipeSchema', () => {
    it('deve validar com sucesso uma receita completa', () => {
      const validRecipe = {
        title: 'Moqueca Vegana',
        description: 'Moqueca deliciosa feita com palmito e leite de coco',
        ingredients: [
          { name: 'Palmito pupunha', quantity: '500g' },
          { name: 'Leite de coco', quantity: '200ml' },
        ],
        steps: [
          { order: 0, instruction: 'Corte os palmitos em rodelas.', estimatedTimeMinutes: 5 },
          { order: 1, instruction: 'Refogue com temperos e adicione o leite de coco.', estimatedTimeMinutes: 15 },
        ],
        tags: ['vegano', 'sem-gluten'],
        allergens: [],
        textureTags: ['pastoso'],
        difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
      };

      const result = createRecipeSchema.safeParse(validRecipe);
      expect(result.success).toBe(true);
    });

    it('deve rejeitar receita sem ingredientes', () => {
      const invalidRecipe = {
        title: 'Receita Vazia',
        description: 'Sem ingredientes',
        ingredients: [],
        steps: [{ order: 0, instruction: 'Passo 1' }],
      };

      const result = createRecipeSchema.safeParse(invalidRecipe);
      expect(result.success).toBe(false);
    });

    it('deve rejeitar receita sem passos de preparo', () => {
      const invalidRecipe = {
        title: 'Receita Sem Passos',
        description: 'Sem passos',
        ingredients: [{ name: 'Arroz', quantity: '1 xícara' }],
        steps: [],
      };

      const result = createRecipeSchema.safeParse(invalidRecipe);
      expect(result.success).toBe(false);
    });
  });

  describe('listRecipesQuerySchema', () => {
    it('deve transformar string de tags separadas por vírgula em array de strings', () => {
      const query = {
        tags: 'vegano, sem-gluten , rapido',
        limit: '15',
      };

      const result = listRecipesQuerySchema.safeParse(query);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tags).toEqual(['vegano', 'sem-gluten', 'rapido']);
        expect(result.data.limit).toBe(15);
      }
    });

    it('deve limitar o número máximo de itens por página a 100', () => {
      const query = { limit: '150' };
      const result = listRecipesQuerySchema.safeParse(query);
      expect(result.success).toBe(false);
    });
  });

  describe('nextStepQuerySchema', () => {
    it('deve aceitar currentStep numérico e usar -1 como padrão', () => {
      const defaultResult = nextStepQuerySchema.safeParse({});
      expect(defaultResult.success).toBe(true);
      if (defaultResult.success) {
        expect(defaultResult.data.currentStep).toBe(-1);
      }

      const explicitResult = nextStepQuerySchema.safeParse({ currentStep: '2' });
      expect(explicitResult.success).toBe(true);
      if (explicitResult.success) {
        expect(explicitResult.data.currentStep).toBe(2);
      }
    });
  });
});
