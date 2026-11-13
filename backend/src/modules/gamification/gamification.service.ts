import { getDb } from '../../config/firebase.js';
import { recipesService } from '../recipes/recipes.service.js';
import type {
  AchievementDefinition,
  CompleteRecipeDTO,
  CompleteRecipeResponse,
  ListAchievementsResponse,
  UserAchievementStatus,
} from './gamification.schema.js';
import type { UserProfile } from '../auth/auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'FIRST_DISH',
    title: 'Primeiro Prato',
    description: 'Parabéns! Você preparou sua primeira receita com o Tempera!',
    icon: '🍳',
    category: 'milestone',
  },
  {
    id: 'HANDS_FREE_MASTER',
    title: 'Mestre dos Gestos',
    description: 'Completou uma receita inteira usando controle por gestos e voz!',
    icon: '🖐️',
    category: 'handsFree',
  },
  {
    id: 'INCLUSIVE_CHEF',
    title: 'Chef Inclusivo',
    description: 'Preparou uma receita deliciosa adaptada sem glúten ou sem lactose!',
    icon: '🌿',
    category: 'nutrition',
  },
  {
    id: 'SPEEDY_CHEF',
    title: 'Cozinheiro Ágil',
    description: 'Preparou uma receita rápida em menos de 20 minutos!',
    icon: '⚡',
    category: 'speed',
  },
  {
    id: 'MASTER_CHEF',
    title: 'Mestre da Cozinha',
    description: 'Concluiu 5 receitas com sucesso no Tempera!',
    icon: '👑',
    category: 'milestone',
  },
];

export class GamificationService {
  private getDb() {
    return getDb();
  }

  /**
   * Registra a conclusão de uma receita pelo usuário, salva no histórico,
   * incrementa estatísticas e desbloqueia troféus automaticamente.
   */
  async completeRecipe(
    uid: string,
    recipeId: string,
    dto?: CompleteRecipeDTO,
    options?: { skipHistoryWrite?: boolean }
  ): Promise<CompleteRecipeResponse> {
    const recipe = await recipesService.getById(recipeId, uid);
    if (!recipe) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const db = this.getDb();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw AppError.notFound('Usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const profile = userDoc.data() as UserProfile;
    const now = new Date().toISOString();

    // 1. Salvar no histórico de preparo (`users/{uid}/history`) apenas quando não veio do HistoryService
    if (!options?.skipHistoryWrite) {
      const historyRef = userRef.collection('history').doc();
      await historyRef.set({
        id: historyRef.id,
        recipeId,
        recipeTitle: recipe.title,
        recipeImageUrl: recipe.imageUrl || null,
        cookedImageUrl: null,
        usedHandsFree: dto?.usedHandsFree ?? false,
        notes: dto?.notes || null,
        timeSpentMinutes: recipe.estimatedTimeMinutes || null,
        tags: recipe.tags || [],
        cookedAt: now,
        completedAt: now,
        createdAt: now,
      });
    }

    // 2. Incrementar contagem de receitas
    const newCompletedCount = (profile.completedRecipesCount || 0) + 1;
    const currentAchievements = new Set(profile.achievements || []);
    const newlyUnlocked: AchievementDefinition[] = [];

    // 3. Avaliar regras de desbloqueio de troféus
    // Regra 1: FIRST_DISH (1 receita concluída)
    if (newCompletedCount >= 1 && !currentAchievements.has('FIRST_DISH')) {
      currentAchievements.add('FIRST_DISH');
      newlyUnlocked.push(ACHIEVEMENTS_CATALOG.find((a) => a.id === 'FIRST_DISH')!);
    }

    // Regra 2: HANDS_FREE_MASTER (Concluiu com gestos/voz)
    if (dto?.usedHandsFree && !currentAchievements.has('HANDS_FREE_MASTER')) {
      currentAchievements.add('HANDS_FREE_MASTER');
      newlyUnlocked.push(ACHIEVEMENTS_CATALOG.find((a) => a.id === 'HANDS_FREE_MASTER')!);
    }

    // Regra 3: INCLUSIVE_CHEF (Receita sem glúten, sem lactose ou vegana)
    const isInclusive =
      recipe.tags.some((t) => ['sem-gluten', 'zero-lactose', 'vegano'].includes(t.toLowerCase())) ||
      recipe.allergens.length === 0;
    if (isInclusive && !currentAchievements.has('INCLUSIVE_CHEF')) {
      currentAchievements.add('INCLUSIVE_CHEF');
      newlyUnlocked.push(ACHIEVEMENTS_CATALOG.find((a) => a.id === 'INCLUSIVE_CHEF')!);
    }

    // Regra 4: SPEEDY_CHEF (Receita <= 20 min)
    if ((recipe.estimatedTimeMinutes ?? 30) <= 20 && !currentAchievements.has('SPEEDY_CHEF')) {
      currentAchievements.add('SPEEDY_CHEF');
      newlyUnlocked.push(ACHIEVEMENTS_CATALOG.find((a) => a.id === 'SPEEDY_CHEF')!);
    }

    // Regra 5: MASTER_CHEF (5 receitas)
    if (newCompletedCount >= 5 && !currentAchievements.has('MASTER_CHEF')) {
      currentAchievements.add('MASTER_CHEF');
      newlyUnlocked.push(ACHIEVEMENTS_CATALOG.find((a) => a.id === 'MASTER_CHEF')!);
    }

    // 4. Atualizar perfil do usuário
    const updatedAchievementsList = Array.from(currentAchievements);
    await userRef.set(
      {
        completedRecipesCount: newCompletedCount,
        achievements: updatedAchievementsList,
        updatedAt: now,
      },
      { merge: true }
    );

    // Mensagem de comemoração do mascote Nano
    let nanoMessage = `Incrível! O Nano adorou ver você preparar ${recipe.title}!`;
    if (newlyUnlocked.length > 0) {
      nanoMessage += ` 🏆 Você desbloqueou ${newlyUnlocked.length} nova(s) conquista(s)!`;
    }

    return {
      recipeId,
      completedRecipesCount: newCompletedCount,
      newAchievementsUnlocked: newlyUnlocked,
      totalAchievementsUnlocked: updatedAchievementsList.length,
      nanoFeedbackMessage: nanoMessage,
    };
  }

  /**
   * Lista todas as conquistas do catálogo indicando quais o usuário já desbloqueou.
   */
  async listAchievements(uid: string): Promise<ListAchievementsResponse> {
    const userDoc = await this.getDb().collection('users').doc(uid).get();
    const unlockedSet = new Set((userDoc.data()?.achievements as string[]) || []);

    const achievements: UserAchievementStatus[] = ACHIEVEMENTS_CATALOG.map((def) => ({
      ...def,
      unlocked: unlockedSet.has(def.id),
    }));

    return {
      total: achievements.length,
      unlockedCount: unlockedSet.size,
      achievements,
    };
  }
}

export const gamificationService = new GamificationService();
