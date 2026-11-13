import { getDb } from '../../config/firebase.js';
import { recipesService } from '../recipes/recipes.service.js';
import type { Recipe } from '../recipes/recipes.schema.js';
import type { ToggleFavoriteResponse, ListFavoritesResponse, FavoriteDocument } from './favorites.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class FavoritesService {
  private getDb() {
    return getDb();
  }

  private getUserFavoritesCollection(uid: string) {
    return this.getDb().collection('users').doc(uid).collection('favorites');
  }

  /**
   * Alterna o status de favorito de uma receita (Adiciona se não existir, remove se já existir).
   */
  async toggleFavorite(uid: string, recipeId: string): Promise<ToggleFavoriteResponse> {
    const recipe = await recipesService.getById(recipeId, uid);
    if (!recipe) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const favDocRef = this.getUserFavoritesCollection(uid).doc(recipeId);
    const favDoc = await favDocRef.get();

    if (favDoc.exists) {
      await favDocRef.delete();
      return {
        recipeId,
        isFavorite: false,
        message: 'Receita removida dos favoritos.',
      };
    }

    const now = new Date().toISOString();
    const favoriteData: FavoriteDocument = {
      recipeId,
      recipeTitle: recipe.title,
      favoritedAt: now,
    };

    await favDocRef.set(favoriteData);

    return {
      recipeId,
      isFavorite: true,
      message: 'Receita adicionada aos favoritos!',
    };
  }

  /**
   * Verifica se uma receita específica está favoritada pelo usuário.
   */
  async isFavorite(uid: string, recipeId: string): Promise<boolean> {
    const favDoc = await this.getUserFavoritesCollection(uid).doc(recipeId).get();
    return favDoc.exists;
  }

  /**
   * Lista todas as receitas favoritadas pelo usuário logado.
   */
  async listFavorites(uid: string): Promise<ListFavoritesResponse> {
    const snapshot = await this.getUserFavoritesCollection(uid).orderBy('favoritedAt', 'desc').get();
    
    if (snapshot.empty) {
      return { total: 0, items: [] };
    }

    const recipeIds = snapshot.docs.map((doc) => doc.id);
    const recipesPromises = recipeIds.map((id) => recipesService.getById(id, uid));
    const recipesResults = await Promise.all(recipesPromises);

    // Filtra eventuais receitas que foram deletadas
    const validRecipes = recipesResults.filter((r): r is Recipe => r !== null);

    return {
      total: validRecipes.length,
      items: validRecipes,
    };
  }
}

export const favoritesService = new FavoritesService();
