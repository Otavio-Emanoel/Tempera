import { getDb } from '../../config/firebase.js';
import { recipesService } from '../recipes/recipes.service.js';
import type {
  AchievementDefinition,
  CompleteRecipeDTO,
  CompleteRecipeResponse,
  ListAchievementsResponse,
  RecipeCreationGamificationResult,
  UserAchievementStatus,
} from './gamification.schema.js';
import type { RecipeNutrition } from '../recipes/recipes.schema.js';
import type { UserProfile } from '../auth/auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export const BASE_RECIPE_POINTS = 50;
export const HANDS_FREE_BONUS_POINTS = 20;
export const BASE_RECIPE_CREATION_POINTS = 30;
export const NUTRITION_FIELD_POINTS = 5;
export const COMPLETE_NUTRITION_BONUS = 10;

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'FIRST_DISH',
    title: 'Primeiro Prato',
    description: 'Parabéns! Você preparou sua primeira receita com o Tempera!',
    icon: '🍳',
    category: 'milestone',
    points: 100,
  },
  {
    id: 'HANDS_FREE_MASTER',
    title: 'Mestre dos Gestos',
    description: 'Completou uma receita inteira usando controle por gestos e voz!',
    icon: '🖐️',
    category: 'handsFree',
    points: 150,
  },
  {
    id: 'INCLUSIVE_CHEF',
    title: 'Chef Inclusivo',
    description: 'Preparou uma receita deliciosa adaptada sem glúten ou sem lactose!',
    icon: '🌿',
    category: 'nutrition',
    points: 100,
  },
  {
    id: 'SPEEDY_CHEF',
    title: 'Cozinheiro Ágil',
    description: 'Preparou uma receita rápida em menos de 20 minutos!',
    icon: '⚡',
    category: 'speed',
    points: 100,
  },
  {
    id: 'MASTER_CHEF',
    title: 'Mestre da Cozinha',
    description: 'Concluiu 5 receitas com sucesso no Tempera!',
    icon: '👑',
    category: 'milestone',
    points: 250,
  },
  {
    id: 'RECIPE_CREATOR',
    title: 'Chef Criador',
    description: 'Compartilhou sua primeira receita autoral com a comunidade Tempera!',
    icon: '✍️',
    category: 'milestone',
    points: 80,
  },
  {
    id: 'NUTRITION_PRO',
    title: 'Mestre Nutricional',
    description: 'Preencheu a tabela nutricional completa (5 campos) ao criar uma receita!',
    icon: '🥗',
    category: 'nutrition',
    points: 60,
  },
];

const CHEF_LEVELS = [
  { level: 1, minPoints: 0, title: 'Aprendiz da Cozinha' },
  { level: 2, minPoints: 100, title: 'Cozinheiro Criativo' },
  { level: 3, minPoints: 250, title: 'Chef Inclusivo' },
  { level: 4, minPoints: 500, title: 'Mestre Culinário' },
  { level: 5, minPoints: 900, title: 'Lenda do Tempera' },
] as const;

export function calculateChefLevel(points: number): {
  level: number;
  levelTitle: string;
  currentLevelMinPoints: number;
  nextLevelPoints: number | null;
  levelProgressPercent: number;
} {
  const safePoints = Math.max(0, Math.round(points));
  let currentIdx = 0;

  for (let i = 0; i < CHEF_LEVELS.length; i++) {
    if (safePoints >= CHEF_LEVELS[i].minPoints) {
      currentIdx = i;
    }
  }

  const current = CHEF_LEVELS[currentIdx];
  const next = CHEF_LEVELS[currentIdx + 1] ?? null;

  if (!next) {
    return {
      level: current.level,
      levelTitle: current.title,
      currentLevelMinPoints: current.minPoints,
      nextLevelPoints: null,
      levelProgressPercent: 100,
    };
  }

  const span = Math.max(1, next.minPoints - current.minPoints);
  const progress = Math.round(((safePoints - current.minPoints) / span) * 100);

  return {
    level: current.level,
    levelTitle: current.title,
    currentLevelMinPoints: current.minPoints,
    nextLevelPoints: next.minPoints,
    levelProgressPercent: Math.min(100, Math.max(0, progress)),
  };
}

function normalizeTagToken(tag: string): string {
  return (tag || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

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
    const prevCompletedCount = profile.completedRecipesCount || 0;
    const newCompletedCount = prevCompletedCount + 1;
    const currentAchievements = new Set(profile.achievements || []);
    const newlyUnlocked: AchievementDefinition[] = [];

    // Pontos já acumulados (ou inferidos de preparos/troféus anteriores caso conta seja antiga)
    const alreadyUnlockedPoints = ACHIEVEMENTS_CATALOG.reduce(
      (sum, def) => (currentAchievements.has(def.id) ? sum + def.points : sum),
      0
    );
    const baselinePoints =
      typeof profile.points === 'number'
        ? profile.points
        : prevCompletedCount * BASE_RECIPE_POINTS + alreadyUnlockedPoints;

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

    // Regra 3: INCLUSIVE_CHEF (Receita sem glúten, zero lactose, vegana ou sem alérgenos)
    const recipeTags = Array.isArray(recipe.tags) ? recipe.tags : [];
    const recipeAllergens = Array.isArray(recipe.allergens) ? recipe.allergens : [];
    const isInclusive =
      recipeTags.some((t) => {
        const norm = normalizeTagToken(t);
        return (
          norm.includes('sem gluten') ||
          norm.includes('zero lactose') ||
          norm.includes('sem lactose') ||
          norm.includes('vegan')
        );
      }) || recipeAllergens.length === 0;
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

    // Calcular pontos ganhos nesta receita
    const achievementBonusPoints = newlyUnlocked.reduce((sum, a) => sum + a.points, 0);
    const pointsEarned =
      BASE_RECIPE_POINTS +
      (dto?.usedHandsFree ? HANDS_FREE_BONUS_POINTS : 0) +
      achievementBonusPoints;
    const totalPoints = baselinePoints + pointsEarned;
    const levelInfo = calculateChefLevel(totalPoints);

    // 4. Atualizar perfil do usuário
    const updatedAchievementsList = Array.from(currentAchievements);
    await userRef.set(
      {
        completedRecipesCount: newCompletedCount,
        points: totalPoints,
        achievements: updatedAchievementsList,
        updatedAt: now,
      },
      { merge: true }
    );

    // Mensagem de comemoração do mascote Nano
    let nanoMessage = `Incrível! O Nano adorou ver você preparar ${recipe.title}! (+${pointsEarned} pts)`;
    if (newlyUnlocked.length > 0) {
      nanoMessage += ` 🏆 Você desbloqueou ${newlyUnlocked.length} nova(s) conquista(s)!`;
    }

    return {
      recipeId,
      completedRecipesCount: newCompletedCount,
      pointsEarned,
      totalPoints,
      level: levelInfo.level,
      levelTitle: levelInfo.levelTitle,
      newAchievementsUnlocked: newlyUnlocked,
      totalAchievementsUnlocked: updatedAchievementsList.length,
      nanoFeedbackMessage: nanoMessage,
    };
  }

  /**
   * Concede pontos e desbloqueia conquistas ao criar uma receita (com bônus por dados nutricionais).
   */
  async awardRecipeCreationPoints(
    uid: string,
    recipe: { id: string; title: string; nutrition?: RecipeNutrition }
  ): Promise<RecipeCreationGamificationResult> {
    const db = this.getDb();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    const profile = (userDoc.data() as Partial<UserProfile> | undefined) || {};

    const now = new Date().toISOString();
    const prevCreatedCount = (profile as { createdRecipesCount?: number }).createdRecipesCount || 0;
    const newCreatedCount = prevCreatedCount + 1;
    const currentAchievements = new Set(profile.achievements || []);
    const newlyUnlocked: AchievementDefinition[] = [];

    const nutrition = recipe.nutrition;
    const nutritionFieldsCount = nutrition
      ? [nutrition.calories, nutrition.carbs, nutrition.protein, nutrition.fat, nutrition.fiber].filter(
          (v) => typeof v === 'string' && v.trim().length > 0
        ).length
      : 0;

    if (!currentAchievements.has('RECIPE_CREATOR')) {
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === 'RECIPE_CREATOR');
      if (def) {
        currentAchievements.add('RECIPE_CREATOR');
        newlyUnlocked.push(def);
      }
    }

    if (nutritionFieldsCount === 5 && !currentAchievements.has('NUTRITION_PRO')) {
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === 'NUTRITION_PRO');
      if (def) {
        currentAchievements.add('NUTRITION_PRO');
        newlyUnlocked.push(def);
      }
    }

    const alreadyUnlockedPoints = ACHIEVEMENTS_CATALOG.reduce(
      (sum, def) => (currentAchievements.has(def.id) && !newlyUnlocked.some((u) => u.id === def.id) ? sum + def.points : sum),
      0
    );
    const prevCompletedCount = profile.completedRecipesCount || 0;
    const baselinePoints =
      typeof profile.points === 'number'
        ? profile.points
        : prevCompletedCount * BASE_RECIPE_POINTS + alreadyUnlockedPoints;

    const nutritionPoints =
      nutritionFieldsCount * NUTRITION_FIELD_POINTS +
      (nutritionFieldsCount === 5 ? COMPLETE_NUTRITION_BONUS : 0);
    const achievementBonusPoints = newlyUnlocked.reduce((sum, a) => sum + a.points, 0);
    const pointsEarned = BASE_RECIPE_CREATION_POINTS + nutritionPoints + achievementBonusPoints;
    const totalPoints = baselinePoints + pointsEarned;
    const levelInfo = calculateChefLevel(totalPoints);

    await userRef.set(
      {
        createdRecipesCount: newCreatedCount,
        points: totalPoints,
        achievements: Array.from(currentAchievements),
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      pointsEarned,
      totalPoints,
      level: levelInfo.level,
      levelTitle: levelInfo.levelTitle,
      newAchievementsUnlocked: newlyUnlocked,
      nutritionFieldsCount,
    };
  }

  /**
   * Lista todas as conquistas do catálogo indicando quais o usuário já desbloqueou,
   * além de retornar pontos e nível atual.
   */
  async listAchievements(uid: string): Promise<ListAchievementsResponse> {
    const userDoc = await this.getDb().collection('users').doc(uid).get();
    const userData = (userDoc.data() as Partial<UserProfile> | undefined) || {};
    const unlockedSet = new Set((userData.achievements as string[]) || []);
    const completedRecipesCount = userData.completedRecipesCount || 0;

    const achievements: UserAchievementStatus[] = ACHIEVEMENTS_CATALOG.map((def) => ({
      ...def,
      unlocked: unlockedSet.has(def.id),
    }));

    const unlockedCount = achievements.filter((a) => a.unlocked).length;
    const unlockedAchievementsPoints = achievements.reduce(
      (sum, item) => (item.unlocked ? sum + item.points : sum),
      0
    );
    const points =
      typeof userData.points === 'number'
        ? userData.points
        : completedRecipesCount * BASE_RECIPE_POINTS + unlockedAchievementsPoints;
    const levelInfo = calculateChefLevel(points);

    return {
      total: achievements.length,
      unlockedCount,
      points,
      level: levelInfo.level,
      levelTitle: levelInfo.levelTitle,
      currentLevelMinPoints: levelInfo.currentLevelMinPoints,
      nextLevelPoints: levelInfo.nextLevelPoints,
      levelProgressPercent: levelInfo.levelProgressPercent,
      completedRecipesCount,
      achievements,
    };
  }
}

export const gamificationService = new GamificationService();
