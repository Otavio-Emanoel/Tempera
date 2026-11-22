import { z } from 'zod';
import { sanitizeText } from '../auth/auth.schema.js';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'milestone' | 'handsFree' | 'nutrition' | 'speed';
  points: number;
}

export interface UserAchievementStatus extends AchievementDefinition {
  unlocked: boolean;
  unlockedAt?: string;
}

export interface CompleteRecipeDTO {
  usedHandsFree?: boolean;
  notes?: string;
}

export const completeRecipeSchema = z.object({
  usedHandsFree: z.boolean().optional().default(false),
  notes: z.string().max(500, 'Notas devem ter no máximo 500 caracteres').transform(sanitizeText).optional(),
});

export interface CompleteRecipeResponse {
  recipeId: string;
  completedRecipesCount: number;
  pointsEarned: number;
  totalPoints: number;
  level: number;
  levelTitle: string;
  newAchievementsUnlocked: AchievementDefinition[];
  totalAchievementsUnlocked: number;
  nanoFeedbackMessage: string;
}

export interface RecipeCreationGamificationResult {
  pointsEarned: number;
  totalPoints: number;
  level: number;
  levelTitle: string;
  newAchievementsUnlocked: AchievementDefinition[];
  nutritionFieldsCount: number;
}

export interface ListAchievementsResponse {
  total: number;
  unlockedCount: number;
  points: number;
  level: number;
  levelTitle: string;
  currentLevelMinPoints: number;
  nextLevelPoints: number | null;
  levelProgressPercent: number;
  completedRecipesCount: number;
  achievements: UserAchievementStatus[];
}
