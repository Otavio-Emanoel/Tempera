/**
 * Tipos de Receita alinhados com backend/src/modules/recipes/recipes.schema.ts
 */

import { CulinaryLiteracyLevel } from './user';

// Ingrediente de uma receita
export interface RecipeIngredient {
  name: string;
  quantity: string;
}

// Passo de receita para navegação por voz/gestos
export interface RecipeStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
}

// Modelo de Receita principal no app e backend
export interface Recipe {
  id: string;
  title: string;
  titleLower?: string;
  description: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  tags: string[];         // ex: ['vegano', 'sobremesa', 'rapido']
  allergens: string[];    // ex: ['lactose', 'gluten', 'amendoim']
  textureTags: string[];  // ex: ['crocante', 'pastoso', 'viscoso']
  difficultyLevel: CulinaryLiteracyLevel;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRecipeDTO {
  title: string;
  description: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  tags?: string[];
  allergens?: string[];
  textureTags?: string[];
  difficultyLevel?: CulinaryLiteracyLevel;
}

export interface ListRecipesQueryDTO {
  search?: string;
  tags?: string[];
  limit?: number;
  cursor?: string;
}

export interface NextStepQueryDTO {
  currentStep?: number;
}
