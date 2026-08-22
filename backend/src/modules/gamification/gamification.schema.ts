export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'milestone' | 'handsFree' | 'nutrition' | 'speed';
}

export interface UserAchievementStatus extends AchievementDefinition {
  unlocked: boolean;
  unlockedAt?: string;
}

export interface CompleteRecipeDTO {
  usedHandsFree?: boolean;
  notes?: string;
}

export interface CompleteRecipeResponse {
  recipeId: string;
  completedRecipesCount: number;
  newAchievementsUnlocked: AchievementDefinition[];
  totalAchievementsUnlocked: number;
  nanoFeedbackMessage: string;
}

export interface ListAchievementsResponse {
  total: number;
  unlockedCount: number;
  achievements: UserAchievementStatus[];
}
