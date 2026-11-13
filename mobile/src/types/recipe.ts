/**
 * Tipos de Receita alinhados com backend/src/modules/recipes/recipes.schema.ts
 */

import { CulinaryLiteracyLevel } from './user';
import type { Nutrition } from './api';

// Ingrediente de uma receita
export interface RecipeIngredient {
  name: string;
  quantity: string;
}

// Passo de receita para navegação por voz/gestos e vídeo
export interface RecipeStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
  videoUrl?: string | null;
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
  estimatedTimeMinutes?: number;
  servings?: number;
  imageUrl?: string | null;
  images?: string[];
  videoUrl?: string | null;
  videos?: string[];
  nutrition?: Nutrition;
  averageRating?: number;
  totalReviews?: number;
  inclusiveHighlights?: string[];
  isOfficial?: boolean;
  authorName?: string;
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
  estimatedTimeMinutes?: number;
  servings?: number;
  imageUrl?: string | null;
  images?: string[];
  videoUrl?: string | null;
  videos?: string[];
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
