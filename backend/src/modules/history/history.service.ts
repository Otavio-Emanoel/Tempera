import { randomUUID } from 'node:crypto';
import { getDb } from '../../config/firebase.js';
import { recipesService } from '../recipes/recipes.service.js';
import { gamificationService } from '../gamification/gamification.service.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';
import type {
  CookingHistoryItem,
  CookingHistoryStats,
  RecordCookingHistoryDTO,
  ListHistoryQueryDTO,
} from './history.schema.js';

export class HistoryService {
  private getUserHistoryCollection(uid: string) {
    return getDb().collection('users').doc(uid).collection('history');
  }

  /**
   * Registra o preparo de uma receita concluída, salva fotos, estatísticas e dispara gamificação.
   */
  async recordCooking(uid: string, dto: RecordCookingHistoryDTO): Promise<{
    historyItem: CookingHistoryItem;
    gamification: any;
  }> {
    const recipe = await recipesService.getById(dto.recipeId, uid);
    if (!recipe) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const historyId = randomUUID();
    const now = new Date().toISOString();
    const usedHandsFree = Boolean(dto.usedHandsFree);

    const historyItem: CookingHistoryItem = {
      id: historyId,
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      recipeImageUrl: recipe.imageUrl || null,
      cookedImageUrl: dto.cookedImageUrl || null,
      notes: dto.notes || null,
      timeSpentMinutes: dto.timeSpentMinutes || recipe.estimatedTimeMinutes || null,
      usedHandsFree,
      tags: recipe.tags || [],
      cookedAt: now,
      createdAt: now,
    };

    await this.getUserHistoryCollection(uid).doc(historyId).set(historyItem);

    // Integrar com Gamificação sem duplicar escrita no histórico
    const gamificationResult = await gamificationService.completeRecipe(
      uid,
      recipe.id,
      {
        notes: dto.notes,
        usedHandsFree,
      },
      { skipHistoryWrite: true }
    );

    return {
      historyItem,
      gamification: gamificationResult,
    };
  }

  /**
   * Lista o histórico de preparos do usuário ordenado pelo mais recente.
   */
  async listHistory(uid: string, query: ListHistoryQueryDTO): Promise<{
    items: CookingHistoryItem[];
    total: number;
  }> {
    const limit = query.limit || 20;
    const snapshot = await this.getUserHistoryCollection(uid)
      .orderBy('cookedAt', 'desc')
      .limit(limit)
      .get();

    const items = snapshot.docs.map((doc) => {
      const data = doc.data() as CookingHistoryItem & { completedAt?: string };
      return {
        ...data,
        cookedAt: data.cookedAt ?? data.completedAt ?? data.createdAt ?? new Date(0).toISOString(),
        usedHandsFree: Boolean(data.usedHandsFree),
      };
    });
    return {
      items,
      total: items.length,
    };
  }

  /**
   * Obtém estatísticas culinárias pessoais e a galeria visual "Meus Pratos".
   */
  async getHistoryStats(uid: string): Promise<CookingHistoryStats> {
    const snapshot = await this.getUserHistoryCollection(uid).get();
    const items = snapshot.docs.map((doc) => doc.data() as CookingHistoryItem);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let cookedThisMonth = 0;
    const tagCountMap: Record<string, number> = {};
    const recentPhotos: Array<{ id: string; recipeTitle: string; photoUrl: string; cookedAt: string }> = [];

    items.forEach((item) => {
      const effectiveCookedAt = item.cookedAt || (item as unknown as { completedAt?: string }).completedAt || item.createdAt;
      const cookedDate = new Date(effectiveCookedAt);
      if (!Number.isNaN(cookedDate.getTime()) && cookedDate.getMonth() === currentMonth && cookedDate.getFullYear() === currentYear) {
        cookedThisMonth++;
      }

      item.tags?.forEach((t) => {
        const tag = t.toLowerCase().trim();
        tagCountMap[tag] = (tagCountMap[tag] || 0) + 1;
      });

      if (item.cookedImageUrl) {
        recentPhotos.push({
          id: item.id,
          recipeTitle: item.recipeTitle,
          photoUrl: item.cookedImageUrl,
          cookedAt: effectiveCookedAt,
        });
      }
    });

    const topTags = Object.entries(tagCountMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));

    // Ordenar fotos mais recentes primeiro
    recentPhotos.sort((a, b) => new Date(b.cookedAt).getTime() - new Date(a.cookedAt).getTime());

    return {
      totalCooked: items.length,
      cookedThisMonth,
      topTags,
      recentPhotos: recentPhotos.slice(0, 10),
    };
  }

  /**
   * Remove um item do histórico de preparo.
   */
  async deleteHistoryItem(uid: string, historyId: string): Promise<void> {
    const docRef = this.getUserHistoryCollection(uid).doc(historyId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Registro de histórico não encontrado.', ErrorCode.NOT_FOUND);
    }

    await docRef.delete();
  }
}

export const historyService = new HistoryService();
