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

export interface MatchedRecipe extends Recipe {
  matchedIngredients: string[];
  missingIngredients: string[];
  matchPercentage: number;
  matchedCount: number;
}

export interface RecipeCreationGamification {
  pointsEarned: number;
  totalPoints: number;
  level: number;
  levelTitle: string;
  newAchievementsUnlocked: Array<{
    id: string;
    title: string;
    description: string;
    icon: string;
    category: string;
    points: number;
  }>;
  nutritionFieldsCount: number;
}

export interface CreatedRecipeResponse extends Recipe {
  gamification?: RecipeCreationGamification;
}

export interface UserAccessibilitySettings {
  voiceControlEnabled?: boolean;
  gestureControlEnabled?: boolean;
  highContrastMode?: boolean;
  largeFont?: boolean;
}

export interface UserLgpdConsent {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  sensitiveHealthDataConsent: boolean;
  aiPersonalizationConsent: boolean;
  termsVersion: string;
  acceptedAt: string;
  updatedAt?: string;
  revokedAt?: string | null;
}

export interface UpdateLgpdConsentPayload {
  sensitiveHealthDataConsent?: boolean;
  aiPersonalizationConsent?: boolean;
  termsVersion?: string;
}

export interface LgpdDataExportPayload {
  metadata: {
    exportedAt: string;
    legalBasis: string;
    controller: string;
    formatVersion: string;
  };
  profile: UserProfile;
  lgpdConsent: UserLgpdConsent;
  collections: {
    favorites: Record<string, unknown>[];
    history: Record<string, unknown>[];
    shoppingList: Record<string, unknown>[];
    mealPlanner: Record<string, unknown>[];
    aiRecipes: Record<string, unknown>[];
    authoredRecipes: Record<string, unknown>[];
    reviews: Record<string, unknown>[];
    payments: Record<string, unknown>[];
  };
}

export interface LgpdDataExportResponse {
  success: boolean;
  data: LgpdDataExportPayload;
}

export interface DeleteAccountResponse {
  success: boolean;
  message: string;
  deletedAt: string;
  deletedSubcollections: string[];
  deletedRecipesCount: number;
  anonymizedPaymentsCount: number;
}

export interface UpdateLgpdConsentResponse {
  lgpdConsent: UserLgpdConsent;
  profile: UserProfile;
}

export interface UserSubscriptionData {
  tier: 'FREE' | 'CHEF_MONTHLY' | 'CHEF_ANNUAL';
  status: 'active' | 'expired' | 'cancelled';
  expiresAt?: string | null;
  lastPaymentId?: string | null;
  dailyAiUsage?: {
    date: string;
    count: number;
    rewardedAdBonusCount: number;
  };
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
  points?: number;
  achievements?: string[];
  accessibilitySettings?: UserAccessibilitySettings;
  subscription?: UserSubscriptionData | null;
  lgpdConsent?: UserLgpdConsent | null;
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
  usedHandsFree?: boolean;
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
  points?: number;
  unlocked: boolean;
}

export interface AchievementsResponse {
  total: number;
  unlockedCount: number;
  points?: number;
  level?: number;
  levelTitle?: string;
  currentLevelMinPoints?: number;
  nextLevelPoints?: number | null;
  levelProgressPercent?: number;
  completedRecipesCount?: number;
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
  tier: 'FREE' | 'PREMIUM' | 'CHEF_MONTHLY' | 'CHEF_ANNUAL';
  isActive: boolean;
  planId?: string | null;
  aiQuotaLimit: number;
  aiQuotaUsed: number;
  aiQuotaRemaining: number;
  rewardedAdBonusToday?: number;
  expiresAt?: string | null;
  hasCpfCnpj?: boolean;
  paymentProvider?: string;
  sandboxMode?: boolean;
}

export interface PixChargeResponse {
  paymentId: string;
  planId?: string;
  status: string;
  qrCodeBase64: string;
  qrCodePayload: string;
  pixQrCodeBase64?: string;
  pixCopiaECola?: string;
  invoiceUrl?: string | null;
  provider?: string;
  sandboxMode?: boolean;
  amountBrl: number;
  expiresAt?: string;
  expiresInSeconds: number;
}

export interface PaymentSubscriptionData {
  tier?: SubscriptionStatus['tier'];
  active?: boolean;
  isActive?: boolean;
  planId?: string | null;
  lastPaymentId?: string | null;
  startedAt?: string;
  expiresAt?: string | null;
  hasCpfCnpj?: boolean;
  paymentProvider?: string;
  sandboxMode?: boolean;
  aiQuotaLimit?: number;
  aiQuotaUsed?: number;
  aiQuotaRemaining?: number;
  rewardedAdBonusToday?: number;
  aiQuota?: {
    dailyLimit?: number;
    usedToday?: number;
    lastResetDate?: string;
    rewardedAdBonusToday?: number;
  };
}

export interface PaymentStatusResponse {
  paymentId: string;
  status: 'pending' | 'approved' | 'expired' | 'cancelled';
  provider?: string;
  providerStatus?: string;
  approvedAt?: string;
  subscription?: PaymentSubscriptionData;
}

export interface HostServerMetrics {
  source: 'node-exporter' | 'container-fallback';
  hostname: string;
  uptimeSeconds: number;
  cpu: {
    usagePercent: number;
    cores: number;
    loadAvg1m: number;
    loadAvg5m: number;
    loadAvg15m: number;
  };
  memory: {
    totalMb: number;
    usedMb: number;
    availableMb: number;
    usagePercent: number;
  };
  disk: {
    mountpoint: string;
    totalGb: number;
    usedGb: number;
    availableGb: number;
    usagePercent: number;
  } | null;
}

export interface RouteUsageStat {
  method: string;
  route: string;
  count: number;
  errorCount: number;
  avgLatencyMs: number;
}

export interface TrafficTimelinePoint {
  timestamp: string;
  requests: number;
  errors: number;
  avgLatencyMs: number;
}

export interface SystemMetrics {
  timestamp?: string;
  server: {
    uptimeSeconds: number;
    nodeEnv: string;
    heapUsedMB: number;
    heapTotalMB: number;
    rssMB: number;
  };
  host?: HostServerMetrics;
  traffic?: {
    totalRequests: number;
    status2xx: number;
    status3xx: number;
    status4xx: number;
    status5xx: number;
    requestsPerSecond: number;
    activeUsers5m: number;
    topRoutes: RouteUsageStat[];
    timeline: TrafficTimelinePoint[];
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
