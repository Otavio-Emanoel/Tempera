/**
 * Tipagens TypeScript para a API Fastify do Tempera
 * Mapeadas diretamente a partir dos schemas do backend Fastify
 */

export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type UserRole = 'USER' | 'ADMIN';
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type ShoppingCategory = 'produce' | 'butchery' | 'dairy' | 'pantry' | 'spices' | 'bakery' | 'other';

export interface Ingredient {
  name: string;
  quantity: string;
  isFromFridge?: boolean;
}

export interface CookingStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
  videoUrl?: string | null;
}

export interface Nutrition {
  calories: string;
  carbs: string;
  protein: string;
  fat: string;
  fiber: string;
}

export interface Recipe {
  id: string;
  title: string;
  titleLower?: string;
  description: string;
  country?: string;
  sourceUrl?: string;
  ingredients: Ingredient[];
  steps: CookingStep[];
  tags: string[];
  allergens?: string[];
  textureTags?: string[];
  difficultyLevel: DifficultyLevel;
  estimatedTimeMinutes: number;
  servings: number;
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
  createdBy?: string;
  matchScore?: number;
  recommendationReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserAccessibilitySettings {
  voiceControlEnabled?: boolean;
  gestureControlEnabled?: boolean;
  highContrastMode?: boolean;
  largeFont?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  birthDate?: string | null;
  role?: UserRole;
  culinaryLiteracyLevel: DifficultyLevel;
  diseases: string[];
  diets: string[];
  dietaryRestrictions: string[];
  textureAversions: string[];
  preferredCookingTime: string;
  defaultPortions: number;
  favoriteIngredients: string[];
  completedRecipesCount?: number;
  achievements?: string[];
  accessibilitySettings?: UserAccessibilitySettings;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlannedMeal {
  recipeId?: string | null;
  recipeTitle: string;
  recipeImageUrl?: string | null;
  estimatedTimeMinutes?: number | null;
  isCustom?: boolean;
  notes?: string | null;
  updatedAt?: string;
}

export interface DayPlan {
  breakfast?: PlannedMeal | null;
  lunch?: PlannedMeal | null;
  snack?: PlannedMeal | null;
  dinner?: PlannedMeal | null;
}

export type WeeklyPlan = Record<DayOfWeek, DayPlan>;

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: ShoppingCategory;
  checked: boolean;
  sourceRecipeId?: string | null;
  sourceRecipeTitle?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShoppingListSummary {
  totalItems: number;
  checkedItems: number;
  pendingItems: number;
  items: ShoppingItem[];
  groupedByCategory: Record<ShoppingCategory, ShoppingItem[]>;
}

export interface HistoryItem {
  id: string;
  recipeId: string;
  recipeTitle: string;
  recipeImageUrl?: string | null;
  cookedImageUrl?: string | null;
  notes?: string | null;
  timeSpentMinutes?: number | null;
  tags?: string[];
  cookedAt: string;
  createdAt?: string;
}

export interface HistoryStats {
  totalCooked: number;
  cookedThisMonth: number;
  topTags: { tag: string; count: number }[];
  recentPhotos: {
    id: string;
    recipeTitle: string;
    photoUrl: string;
    cookedAt: string;
  }[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  unlocked: boolean;
}

export interface AchievementsResponse {
  total: number;
  unlockedCount: number;
  achievements: Achievement[];
}

export interface Review {
  id: string;
  recipeId: string;
  userId: string;
  userDisplayName: string;
  userPhotoURL?: string | null;
  rating: number;
  comment?: string | null;
  inclusiveTags: string[];
  photoUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ReviewsSummary {
  recipeId: string;
  averageRating: number;
  totalReviews: number;
  starsBreakdown: Record<number, number>;
  topInclusiveTags: {
    tag: string;
    label: string;
    count: number;
  }[];
  reviews: Review[];
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  period: string;
  priceBrl: number;
  description: string;
  features: string[];
  durationDays: number;
}

export interface SubscriptionStatus {
  tier: 'FREE' | 'CHEF_MONTHLY' | 'CHEF_ANNUAL';
  isActive: boolean;
  aiQuotaLimit: number;
  aiQuotaUsed: number;
  aiQuotaRemaining: number;
  expiresAt?: string | null;
}

export interface PixChargeResponse {
  paymentId: string;
  status: string;
  qrCodeBase64: string;
  qrCodePayload: string;
  amountBrl: number;
  expiresInSeconds: number;
}

export interface SystemMetrics {
  server: {
    uptimeSeconds: number;
    nodeEnv: string;
    heapUsedMB: number;
    heapTotalMB: number;
    rssMB: number;
  };
  security: {
    blockedIpCount: number;
    rateLimitHits: number;
    suspiciousRequestsBlocked: number;
  };
  httpLatencyPercentilesMs: {
    p50: number;
    p95: number;
    p99: number;
  };
  aiEngine: {
    totalCalls: number;
    successRate: number;
    averageResponseTimeMs: number;
  };
}

export interface SavedAiRecipe {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  ingredients: { name: string; quantity: string; isFromFridge?: boolean }[];
  steps: { order: number; instruction: string; estimatedTimeMinutes?: number }[];
  estimatedTimeMinutes: number;
  difficultyLevel: DifficultyLevel;
  tags: string[];
  nutrition?: Nutrition;
  nanoTip?: string;
  promptIngredients?: string[];
  mealType?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  refinements?: Array<{ instruction: string; refinedAt: string }>;
  quota?: {
    remaining: number;
    isUnlimited: boolean;
  };
}
