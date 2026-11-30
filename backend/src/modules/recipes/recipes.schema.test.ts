import { describe, it, expect } from 'vitest';
import {
  createRecipeSchema,
  updateRecipeSchema,
  listRecipesQuerySchema,
  nextStepQuerySchema,
  sanitizeText,
} from './recipes.schema.js';
import { CulinaryLiteracyLevel } from '../auth/auth.schema.js';

describe('Recipes Schemas Validation & Sanitization', () => {
  describe('sanitizeText', () => {
    it('deve remover tags HTML potencialmente maliciosas de strings', () => {
      const malicious = '<script>alert("xss")</script>Receita Saudável<img src=x onerror=alert(1)>';
      const clean = sanitizeText(malicious);
      expect(clean).toBe('Receita Saudável');
      expect(clean).not.toContain('<script>');
      expect(clean).not.toContain('<img');
    });
  });

  describe('createRecipeSchema', () => {
    it('deve validar com sucesso uma receita completa e sanitizar campos de texto', () => {
      const recipeWithHtml = {
        title: '<b>Moqueca Vegana</b>',
        description: '<p>Moqueca deliciosa com palmito</p>',
        ingredients: [
          { name: 'Palmito pupunha', quantity: '500g' },
          { name: 'Leite de coco', quantity: '200ml' },
        ],
        steps: [
          { order: 0, instruction: '<script>alert(1)</script>Corte os palmitos em rodelas.', estimatedTimeMinutes: 5 },
          { order: 1, instruction: 'Refogue com temperos e adicione o leite de coco.', estimatedTimeMinutes: 15 },
        ],
        tags: ['vegano', 'sem-gluten'],
        allergens: [],
        textureTags: ['pastoso'],
        difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c',
      };

      const result = createRecipeSchema.safeParse(recipeWithHtml);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Moqueca Vegana');
        expect(result.data.description).toBe('Moqueca deliciosa com palmito');
        expect(result.data.steps[0].instruction).toBe('Corte os palmitos em rodelas.');
      }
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
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c',
      };

      const result = createRecipeSchema.safeParse(invalidRecipe);
      expect(result.success).toBe(false);
    });

    it('deve rejeitar receita sem nenhuma imagem ou vídeo', () => {
      const invalidRecipe = {
        title: 'Receita Sem Mídia',
        description: 'Falta foto ou vídeo',
        ingredients: [{ name: 'Arroz', quantity: '1 xícara' }],
        steps: [{ order: 1, instruction: 'Cozinhe.' }],
      };

      const result = createRecipeSchema.safeParse(invalidRecipe);
      expect(result.success).toBe(false);
    });
  });

  describe('listRecipesQuerySchema', () => {
    it('deve transformar string de tags separadas por vírgula em array de strings e sanitizar', () => {
      const query = {
        tags: 'vegano, sem-gluten , <b>rapido</b>',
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
