import type { Recipe } from '../recipes/recipes.schema.js';

export interface FavoriteDocument {
  recipeId: string;
  recipeTitle: string;
  favoritedAt: string;
}

export interface ToggleFavoriteResponse {
  recipeId: string;
  isFavorite: boolean;
  message: string;
}

export interface ListFavoritesResponse {
  total: number;
  items: Recipe[];
}
