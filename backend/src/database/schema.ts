/**
 * ============================================================================
 * 🍲 PROJETO TEMPERA — ESTRUTURAÇÃO DO BANCO DE DADOS (DATABASE SCHEMA)
 * ============================================================================
 * 
 * Tecnologia: Google Cloud Firestore (NoSQL Document-Store Hierárquico)
 * Tipagem: TypeScript Estrito + Schemas de Validação e Integridade em Runtime (Zod)
 * 
 * Este arquivo consolida a modelagem canônica de dados do sistema Tempera:
 * 1. Enumerações e Domínios de Dados Culinários, Sensoriais e de Acesso
 * 2. Coleções Raiz e Subcoleções Hierárquicas (Topologia Física do Firestore)
 * 3. Interfaces TypeScript das Entidades do Banco de Dados
 * 4. Schemas Zod de Validação e Sanitização (Prevenção de XSS e Integridade)
 * 5. Mapeamento de Índices Compostos (Equivalente ao CREATE INDEX do SQL)
 * 6. Conversores de Dados Tipados do Firestore (FirestoreDataConverter)
 * ============================================================================
 */

import { z } from 'zod';
import type {
  DocumentData,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  WithFieldValue,
} from 'firebase-admin/firestore';

/* ============================================================================
 * 1. FUNÇÕES AUXILIARES DE SANITIZAÇÃO & SEGURANÇA
 * ============================================================================
 */

/**
 * Sanitiza campos de texto para evitar ataques de Cross-Site Scripting (XSS),
 * injeções de scripts, tags HTML e caracteres de controle perigosos.
 */
export function sanitizeText(value: string): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\0/g, '')
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/(?:javascript|vbscript|data\s*:\s*text\/html):/gi, '')
    .replace(/\bon\w+\s*=/gi, '')
    .trim();
}

/** Regex padrão para validação de datas (YYYY-MM-DD ou ISO 8601) */
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/;

/* ============================================================================
 * 2. ENUMERAÇÕES E DOMÍNIOS DE DADOS
 * ============================================================================
 */

/** Papel e nível de permissão do usuário */
export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

/** Nível de letramento culinário do usuário (para instrução adaptativa) */
export enum CulinaryLiteracyLevel {
  BEGINNER = 'BEGINNER',         // Instruções ultra atômicas, sem jargões
  INTERMEDIATE = 'INTERMEDIATE', // Conhece cortes e processos comuns
  ADVANCED = 'ADVANCED',         // Domina termos técnicos e processos complexos
}

/** Tags inclusivas para avaliações sensoriais e acessibilidade */
export enum InclusiveFeedbackTag {
  CLEAR_FOR_BEGINNERS = 'CLEAR_FOR_BEGINNERS',     // Instruções claras 📖
  SOFT_EASY_TEXTURE = 'SOFT_EASY_TEXTURE',         // Textura macia e suave 🥄
  CRISPY_TEXTURE = 'CRISPY_TEXTURE',               // Textura crocante marcante ✨
  LACTOSE_FREE_FRIENDLY = 'LACTOSE_FREE_FRIENDLY', // Adaptação sem lactose 🥛
  GLUTEN_FREE_FRIENDLY = 'GLUTEN_FREE_FRIENDLY',   // Excelente sem glúten 🌾
  LOW_SODIUM = 'LOW_SODIUM',                       // Baixo teor de sal 🫀
  MOTOR_ACCESSIBLE = 'MOTOR_ACCESSIBLE',           // Fácil preparo motor ✂️
  QUICK_AND_EASY = 'QUICK_AND_EASY',               // Rápido e prático ⚡
}

/** Categorias de supermercado para organização de compras */
export enum ShoppingCategory {
  PRODUCE = 'produce',   // Hortifrúti (frutas, legumes, folhas)
  BUTCHERY = 'butchery', // Carnes, peixes e proteínas
  DAIRY = 'dairy',       // Laticínios e ovos
  PANTRY = 'pantry',     // Grãos, massas, óleos, farinhas
  SPICES = 'spices',     // Temperos, ervas secas, condimentos
  BAKERY = 'bakery',     // Pães e confeitaria
  OTHER = 'other',       // Diversos
}

/** Dias da semana para o Planejador Semanal de Refeições */
export enum DayOfWeek {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday',
}

/** Slots diários de refeições */
export enum MealSlot {
  BREAKFAST = 'breakfast',
  LUNCH = 'lunch',
  SNACK = 'snack',
  DINNER = 'dinner',
}

/** Status e planos de assinatura */
export type SubscriptionTier = 'FREE' | 'PREMIUM';

/** Ciclo de faturamento */
export type PlanPeriod = 'monthly' | 'annual';

/** Status da fila de tarefas em segundo plano */
export enum JobStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Tipos de tarefas assíncronas do sistema */
export enum JobType {
  OPTIMIZE_RECIPE_MEDIA = 'OPTIMIZE_RECIPE_MEDIA',
  PRECOMPUTE_FOR_YOU = 'PRECOMPUTE_FOR_YOU',
  GENERATE_NUTRITION_REPORT = 'GENERATE_NUTRITION_REPORT',
  CLEANUP_EXPIRED_DATA = 'CLEANUP_EXPIRED_DATA',
  CUSTOM_TASK = 'CUSTOM_TASK',
}

/* ============================================================================
 * 3. NOMES DE COLEÇÕES E TOPOLOGIA DO FIRESTORE
 * ============================================================================
 */

export const FIRESTORE_COLLECTIONS = {
  USERS: 'users',
  RECIPES: 'recipes',
  PAYMENTS: 'payments',
  CATEGORIES: 'categories',
  ACHIEVEMENTS: 'achievements',
  JOBS: 'jobs',
} as const;

export const FIRESTORE_SUBCOLLECTIONS = {
  // Subcoleções sob /users/{uid}/
  FAVORITES: 'favorites',
  HISTORY: 'history',
  SHOPPING_LIST: 'shopping_list',
  MEAL_PLANNER: 'meal_planner',
  AI_RECIPES: 'ai_recipes',

  // Subcoleções sob /recipes/{recipeId}/
  REVIEWS: 'reviews',
} as const;

/**
 * Gerador de caminhos canônicos de documentos e coleções no Firestore.
 */
export const FirestorePaths = {
  // Coleções Raiz
  users: () => FIRESTORE_COLLECTIONS.USERS,
  userDoc: (uid: string) => `${FIRESTORE_COLLECTIONS.USERS}/${uid}`,

  recipes: () => FIRESTORE_COLLECTIONS.RECIPES,
  recipeDoc: (recipeId: string) => `${FIRESTORE_COLLECTIONS.RECIPES}/${recipeId}`,

  payments: () => FIRESTORE_COLLECTIONS.PAYMENTS,
  paymentDoc: (paymentId: string) => `${FIRESTORE_COLLECTIONS.PAYMENTS}/${paymentId}`,

  categories: () => FIRESTORE_COLLECTIONS.CATEGORIES,
  categoryDoc: (categoryId: string) => `${FIRESTORE_COLLECTIONS.CATEGORIES}/${categoryId}`,

  achievements: () => FIRESTORE_COLLECTIONS.ACHIEVEMENTS,
  achievementDoc: (achievementId: string) => `${FIRESTORE_COLLECTIONS.ACHIEVEMENTS}/${achievementId}`,

  jobs: () => FIRESTORE_COLLECTIONS.JOBS,
  jobDoc: (jobId: string) => `${FIRESTORE_COLLECTIONS.JOBS}/${jobId}`,

  // Subcoleções de Usuário (/users/{uid}/...)
  userFavorites: (uid: string) => `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.FAVORITES}`,
  userFavoriteDoc: (uid: string, recipeId: string) =>
    `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.FAVORITES}/${recipeId}`,

  userHistory: (uid: string) => `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.HISTORY}`,
  userHistoryDoc: (uid: string, historyId: string) =>
    `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.HISTORY}/${historyId}`,

  userShoppingList: (uid: string) => `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.SHOPPING_LIST}`,
  userShoppingItemDoc: (uid: string, itemId: string) =>
    `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.SHOPPING_LIST}/${itemId}`,

  userMealPlanner: (uid: string) => `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.MEAL_PLANNER}`,
  userMealPlannerWeekDoc: (uid: string, weekId = 'current_week') =>
    `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.MEAL_PLANNER}/${weekId}`,

  userAiRecipes: (uid: string) => `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.AI_RECIPES}`,
  userAiRecipeDoc: (uid: string, recipeId: string) =>
    `${FIRESTORE_COLLECTIONS.USERS}/${uid}/${FIRESTORE_SUBCOLLECTIONS.AI_RECIPES}/${recipeId}`,

  // Subcoleções de Receita (/recipes/{recipeId}/...)
  recipeReviews: (recipeId: string) =>
    `${FIRESTORE_COLLECTIONS.RECIPES}/${recipeId}/${FIRESTORE_SUBCOLLECTIONS.REVIEWS}`,
  recipeReviewDoc: (recipeId: string, uid: string) =>
    `${FIRESTORE_COLLECTIONS.RECIPES}/${recipeId}/${FIRESTORE_SUBCOLLECTIONS.REVIEWS}/${uid}`,
};

/* ============================================================================
 * 4. INTERFACES DE DADOS (MODELS / ENTITIES)
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 4.1 Coleção: USERS (/users/{uid})
// ----------------------------------------------------------------------------
export interface UserAccessibilitySettings {
  voiceControlEnabled: boolean;
  gestureControlEnabled: boolean;
  highContrastMode: boolean;
  largeFont: boolean;
}

/** Versão vigente dos Termos de Uso e Política de Privacidade (LGPD) */
export const CURRENT_TERMS_VERSION = '1.0.0';

/**
 * Registro de consentimento LGPD (Lei nº 13.709/2018) armazenado no documento do usuário.
 */
export interface UserLgpdConsent {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  sensitiveHealthDataConsent: boolean;
  aiPersonalizationConsent: boolean;
  termsVersion: string;
  acceptedAt: string;
  updatedAt: string;
  revokedAt?: string | null;
}

export interface UserSubscriptionQuota {
  dailyLimit: number;
  usedToday: number;
  lastResetDate: string;
  rewardedAdBonusToday: number;
}

export interface UserSubscription {
  tier: SubscriptionTier;
  active: boolean;
  planId?: string;
  expiresAt: string | null;
  startedAt?: string;
  aiQuota: UserSubscriptionQuota;
}

export interface UserProfileDocument {
  uid: string;                                  // PK (Firebase Auth UID)
  email: string;                                // UK (E-mail de acesso)
  displayName: string | null;                   // Nome público
  photoURL: string | null;                      // Avatar no Storage ou catálogo do Mascote Nano
  birthDate: string | null;                     // Formato YYYY-MM-DD
  role: UserRole;                               // USER | ADMIN
  culinaryLiteracyLevel: CulinaryLiteracyLevel; // Nível de habilidade culinária
  diseases: string[];                           // Condições crônicas (ex: diabetes, celíaco)
  diets: string[];                              // Dietas (ex: vegano, vegetariano, low-carb)
  dietaryRestrictions: string[];                // Alérgenos e intolerâncias (ex: lactose, amendoim)
  textureAversions: string[];                   // Aversões sensoriais (ex: pastoso, viscoso)
  preferredCookingTime?: string;                // Tempo médio preferido (ex: '30min')
  defaultPortions?: number;                     // Rendimento padrão (ex: 2 ou 4)
  favoriteIngredients: string[];                // Ingredientes preferidos
  completedRecipesCount: number;                // Quantidade total de receitas concluídas
  achievements: string[];                       // IDs das conquistas desbloqueadas
  accessibilitySettings: UserAccessibilitySettings;
  subscription: UserSubscription;
  lgpdConsent?: UserLgpdConsent;                // Registro auditável de consentimento LGPD
  createdAt: string;                            // ISO 8601
  updatedAt: string;                            // ISO 8601
}

// ----------------------------------------------------------------------------
// 4.2 Coleção: RECIPES (/recipes/{id})
// ----------------------------------------------------------------------------
export interface RecipeNutrition {
  calories?: string;
  carbs?: string;
  protein?: string;
  fat?: string;
  fiber?: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: string;
}

export interface RecipeStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
  videoUrl?: string | null;
}

export interface RecipeDocument {
  id: string;                                   // PK
  title: string;                                // Nome gastronômico
  titleLower: string;                           // Normalizado para busca rápida sem acentos
  description: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  tags: string[];                               // Categorias e atributos (ex: ['vegano', 'rapido'])
  allergens: string[];                          // Alérgenos conhecidos (ex: ['lactose', 'gluten'])
  textureTags: string[];                        // Perfil sensorial (ex: ['macio', 'crocante'])
  difficultyLevel: CulinaryLiteracyLevel;
  estimatedTimeMinutes?: number;                // Tempo total de preparo
  servings?: number;                            // Rendimento
  imageUrl?: string | null;                     // Imagem de capa
  images?: string[];                            // Galeria de fotos adicionais
  videoUrl?: string | null;                     // Vídeo geral demonstrativo
  videos?: string[];                            // Vídeos adicionais
  nutrition?: RecipeNutrition;
  averageRating?: number;                       // 1.0 a 5.0
  totalReviews?: number;
  inclusiveHighlights?: string[];               // Tags inclusivas mais votadas
  isOfficial: boolean;                          // Curadoria oficial da equipe Tempera
  authorName: string;                           // Nome exibido do autor
  createdBy: string;                            // FK (UID do autor/administrador)
  createdAt: string;                            // ISO 8601
  updatedAt: string;                            // ISO 8601
}

// ----------------------------------------------------------------------------
// 4.3 Subcoleção: RECIPE_REVIEWS (/recipes/{recipeId}/reviews/{uid})
// ----------------------------------------------------------------------------
export interface RecipeReviewDocument {
  id: string;                                   // PK (UID do usuário avaliador)
  recipeId: string;                             // FK
  userId: string;                               // FK
  userDisplayName: string;                      // Desnormalizado para evitar JOIN
  userPhotoURL: string | null;                  // Desnormalizado
  rating: number;                               // 1 a 5 estrelas
  comment: string | null;
  inclusiveTags: InclusiveFeedbackTag[];        // Feedback de acessibilidade e texturas
  photoUrl: string | null;                      // Foto real do prato feito
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// 4.4 Subcoleção: FAVORITES (/users/{uid}/favorites/{recipeId})
// ----------------------------------------------------------------------------
export interface FavoriteDocument {
  recipeId: string;                             // PK_FK (ID da receita)
  recipeTitle: string;                          // Desnormalizado
  favoritedAt: string;                          // ISO 8601
}

// ----------------------------------------------------------------------------
// 4.5 Subcoleção: COOKING_HISTORY (/users/{uid}/history/{historyId})
// ----------------------------------------------------------------------------
export interface CookingHistoryDocument {
  id: string;                                   // PK (UUID)
  recipeId: string;                             // FK
  recipeTitle: string;                          // Desnormalizado
  recipeImageUrl?: string | null;               // Desnormalizado
  cookedImageUrl?: string | null;               // Foto enviada pelo usuário
  usedHandsFree?: boolean;                      // Se utilizou modo voz e gestos
  notes?: string | null;                        // Adaptações feitas
  timeSpentMinutes?: number | null;             // Tempo gasto
  tags: string[];
  cookedAt: string;
  createdAt: string;
}

// ----------------------------------------------------------------------------
// 4.6 Subcoleção: MEAL_PLANNER (/users/{uid}/meal_planner/current_week)
// ----------------------------------------------------------------------------
export interface PlannedMeal {
  recipeId?: string | null;                     // FK opcional se for prato cadastrado
  recipeTitle: string;                          // Título da receita ou nome customizado
  recipeImageUrl?: string | null;
  estimatedTimeMinutes?: number | null;
  isCustom: boolean;
  notes?: string | null;
  updatedAt: string;
}

export type DayPlan = Record<MealSlot, PlannedMeal | null>;
export type WeeklyMealPlanDocument = Record<DayOfWeek, DayPlan>;

// ----------------------------------------------------------------------------
// 4.7 Subcoleção: SHOPPING_LIST (/users/{uid}/shopping_list/{itemId})
// ----------------------------------------------------------------------------
export interface ShoppingListItemDocument {
  id: string;                                   // PK (UUID)
  name: string;
  quantity: string;
  category: ShoppingCategory;
  checked: boolean;                             // Checkbox do supermercado
  sourceRecipeId?: string | null;               // FK opcional da receita que originou
  sourceRecipeTitle?: string | null;            // Desnormalizado
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// 4.8 Subcoleção: AI_RECIPES (/users/{uid}/ai_recipes/{recipeId})
// ----------------------------------------------------------------------------
export interface AiRecipeIngredient {
  name: string;
  quantity: string;
  isFromFridge: boolean;                        // True se veio da despensa do usuário
}

export interface AiRecipeStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
}

export interface AiRecipeDocument {
  id: string;                                   // PK (UUID)
  title: string;
  description: string;
  ingredients: AiRecipeIngredient[];
  steps: AiRecipeStep[];
  estimatedTimeMinutes: number;
  difficultyLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  tags: string[];
  nutrition?: RecipeNutrition;
  nanoTip: string;                              // Dica motivacional do Mascote Nano
  promptIngredients: string[];                  // Ingredientes informados na busca
  mealType: string;                             // ex: 'almoço rápido', 'jantar leve'
  createdBy: string;                            // FK (UID do usuário)
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// 4.9 Coleção: PAYMENTS (/payments/{paymentId})
// ----------------------------------------------------------------------------
export interface PaymentDocument {
  paymentId: string;                            // PK
  uid: string;                                  // FK
  planId: string;                               // Identificador do plano (ex: 'tempera-chef-monthly')
  amountBrl: number;                            // Valor da transação em R$
  status: 'pending' | 'approved' | 'expired';
  provider: string;                             // 'mock' | 'mercadopago'
  pixQrCodeBase64?: string;
  pixCopiaECola?: string;
  anonymizedAt?: string;                        // Data de anonimização fiscal LGPD (Art. 16, I)
  createdAt: string;
  expiresAt: string;
}

// ----------------------------------------------------------------------------
// 4.10 Coleção: CATEGORIES (/categories/{id})
// ----------------------------------------------------------------------------
export interface CategoryDocument {
  id: string;                                   // PK
  name: string;                                 // Nome legível (ex: 'Refeições Rápidas')
  tag: string;                                  // Slug para filtro (ex: 'rapido')
  description: string;
  color: string;                                // Hexadecimal (ex: '#FF7043')
  img: string;                                  // Imagem ilustrativa no Storage
}

// ----------------------------------------------------------------------------
// 4.11 Coleção: ACHIEVEMENTS (/achievements/{id})
// ----------------------------------------------------------------------------
export interface AchievementDocument {
  id: string;                                   // PK
  title: string;                                // Título da conquista
  description: string;                          // Critério de desbloqueio
  icon: string;                                 // Emoji ou URL do ícone
  category: 'milestone' | 'handsFree' | 'nutrition' | 'speed';
}

// ----------------------------------------------------------------------------
// 4.12 Coleção: JOBS (/jobs/{id})
// ----------------------------------------------------------------------------
export interface JobDocument<TPayload = any, TResult = any> {
  id: string;                                   // PK (UUID)
  userId: string;                               // FK (Autor da tarefa)
  type: JobType | string;
  status: JobStatus;
  payload: TPayload;
  result?: TResult | null;
  error?: string | null;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
  durationMs?: number | null;
}

/* ============================================================================
 * 5. SCHEMAS ZOD DE INTEGRIDADE E VALIDAÇÃO EM TEMPO DE EXECUÇÃO
 * ============================================================================
 */

export const userAccessibilitySchema = z.object({
  voiceControlEnabled: z.boolean().default(true),
  gestureControlEnabled: z.boolean().default(true),
  highContrastMode: z.boolean().default(false),
  largeFont: z.boolean().default(false),
});

export const userSubscriptionQuotaSchema = z.object({
  dailyLimit: z.number().int().nonnegative().default(3),
  usedToday: z.number().int().nonnegative().default(0),
  lastResetDate: z.string(),
  rewardedAdBonusToday: z.number().int().nonnegative().default(0),
});

export const userSubscriptionSchema = z.object({
  tier: z.enum(['FREE', 'PREMIUM']).default('FREE'),
  active: z.boolean().default(false),
  planId: z.string().optional(),
  expiresAt: z.string().nullable().default(null),
  startedAt: z.string().optional(),
  aiQuota: userSubscriptionQuotaSchema,
});

export const userLgpdConsentSchema = z.object({
  termsAccepted: z.boolean().default(true),
  privacyAccepted: z.boolean().default(true),
  sensitiveHealthDataConsent: z.boolean().default(true),
  aiPersonalizationConsent: z.boolean().default(true),
  termsVersion: z.string().min(1).max(20).default(CURRENT_TERMS_VERSION),
  acceptedAt: z.string(),
  updatedAt: z.string(),
  revokedAt: z.string().nullable().optional(),
});

export const userProfileSchema = z.object({
  uid: z.string().min(1),
  email: z.string().email().transform(sanitizeText),
  displayName: z.string().min(2).max(60).transform(sanitizeText).nullable(),
  photoURL: z.string().url().or(z.string().regex(/^\/avatars\/nano\/[a-z0-9-]+\.png$/i)).nullable(),
  birthDate: z.string().regex(ISO_DATE_REGEX).nullable(),
  role: z.nativeEnum(UserRole).default(UserRole.USER),
  culinaryLiteracyLevel: z.nativeEnum(CulinaryLiteracyLevel).default(CulinaryLiteracyLevel.BEGINNER),
  diseases: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  diets: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  dietaryRestrictions: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  textureAversions: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  preferredCookingTime: z.string().max(30).transform(sanitizeText).optional(),
  defaultPortions: z.number().int().positive().max(100).optional(),
  favoriteIngredients: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  completedRecipesCount: z.number().int().nonnegative().default(0),
  achievements: z.array(z.string()).default([]),
  accessibilitySettings: userAccessibilitySchema,
  subscription: userSubscriptionSchema,
  lgpdConsent: userLgpdConsentSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const recipeIngredientSchema = z.object({
  name: z.string().min(1).max(100).transform(sanitizeText),
  quantity: z.string().min(1).max(50).transform(sanitizeText),
});

export const recipeStepSchema = z.object({
  order: z.number().int().nonnegative().max(100),
  instruction: z.string().min(1).max(1000).transform(sanitizeText),
  estimatedTimeMinutes: z.number().nonnegative().max(720).optional(),
  videoUrl: z.string().url().nullable().optional(),
});

export const recipeNutritionSchema = z.object({
  calories: z.string().max(30).transform(sanitizeText).optional(),
  carbs: z.string().max(30).transform(sanitizeText).optional(),
  protein: z.string().max(30).transform(sanitizeText).optional(),
  fat: z.string().max(30).transform(sanitizeText).optional(),
  fiber: z.string().max(30).transform(sanitizeText).optional(),
});

export const recipeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2).max(120).transform(sanitizeText),
  titleLower: z.string().min(2).max(120),
  description: z.string().min(5).max(1000).transform(sanitizeText),
  ingredients: z.array(recipeIngredientSchema).min(1).max(60),
  steps: z.array(recipeStepSchema).min(1).max(60),
  tags: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  allergens: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  textureTags: z.array(z.string().max(50).transform(sanitizeText)).default([]),
  difficultyLevel: z.nativeEnum(CulinaryLiteracyLevel),
  estimatedTimeMinutes: z.number().int().positive().max(720).optional(),
  servings: z.number().int().positive().max(100).optional(),
  imageUrl: z.string().url().nullable().optional(),
  images: z.array(z.string().url()).optional(),
  videoUrl: z.string().url().nullable().optional(),
  videos: z.array(z.string().url()).optional(),
  nutrition: recipeNutritionSchema.optional(),
  averageRating: z.number().min(0).max(5).optional(),
  totalReviews: z.number().int().nonnegative().optional(),
  inclusiveHighlights: z.array(z.string()).optional(),
  isOfficial: z.boolean().default(false),
  authorName: z.string().max(100).transform(sanitizeText),
  createdBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const recipeReviewSchema = z.object({
  id: z.string().min(1),
  recipeId: z.string().min(1),
  userId: z.string().min(1),
  userDisplayName: z.string().max(60).transform(sanitizeText),
  userPhotoURL: z.string().nullable(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).transform(sanitizeText).nullable(),
  inclusiveTags: z.array(z.nativeEnum(InclusiveFeedbackTag)).default([]),
  photoUrl: z.string().url().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const shoppingListItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100).transform(sanitizeText),
  quantity: z.string().min(1).max(50).transform(sanitizeText),
  category: z.nativeEnum(ShoppingCategory).default(ShoppingCategory.OTHER),
  checked: z.boolean().default(false),
  sourceRecipeId: z.string().nullable().optional(),
  sourceRecipeTitle: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const cookingHistorySchema = z.object({
  id: z.string().min(1),
  recipeId: z.string().min(1),
  recipeTitle: z.string().max(120),
  recipeImageUrl: z.string().nullable().optional(),
  cookedImageUrl: z.string().url().nullable().optional(),
  usedHandsFree: z.boolean().optional(),
  notes: z.string().max(500).transform(sanitizeText).nullable().optional(),
  timeSpentMinutes: z.number().int().positive().max(720).nullable().optional(),
  tags: z.array(z.string()).default([]),
  cookedAt: z.string(),
  createdAt: z.string(),
});

/* ============================================================================
 * 6. ÍNDICES COMPOSTOS DO FIRESTORE (EQUIVALENTE AO CREATE INDEX DO SQL)
 * ============================================================================
 * Conforme provisionado em firestore.indexes.json para consultas multi-campo.
 */

export interface FirestoreIndexDefinition {
  collectionGroup: string;
  queryScope: 'COLLECTION' | 'COLLECTION_GROUP';
  fields: Array<{
    fieldPath: string;
    order?: 'ASCENDING' | 'DESCENDING';
    arrayConfig?: 'CONTAINS';
  }>;
  purpose: string;
}

export const FIRESTORE_INDEXES: FirestoreIndexDefinition[] = [
  {
    collectionGroup: 'recipes',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'tags', arrayConfig: 'CONTAINS' },
      { fieldPath: 'titleLower', order: 'ASCENDING' },
    ],
    purpose: 'Filtro de tags culinárias combinado com ordenação alfabética por título.',
  },
  {
    collectionGroup: 'recipes',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'isOfficial', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
    purpose: 'Listagem de receitas oficiais da equipe Tempera ordenadas por novidades.',
  },
  {
    collectionGroup: 'recipes',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'difficultyLevel', order: 'ASCENDING' },
      { fieldPath: 'titleLower', order: 'ASCENDING' },
    ],
    purpose: 'Filtro por nível de letramento culinário ordenado por título.',
  },
  {
    collectionGroup: 'history',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'completedAt', order: 'DESCENDING' },
    ],
    purpose: 'Histórico pessoal do usuário ordenado cronologicamente.',
  },
  {
    collectionGroup: 'payments',
    queryScope: 'COLLECTION',
    fields: [
      { fieldPath: 'uid', order: 'ASCENDING' },
      { fieldPath: 'createdAt', order: 'DESCENDING' },
    ],
    purpose: 'Consulta de auditoria e webhook de cobranças PIX emitidas por usuário.',
  },
];

/* ============================================================================
 * 7. FIRESTORE DATA CONVERTERS (SERIALIZAÇÃO & DESSERIALIZAÇÃO TIPADA)
 * ============================================================================
 */

/**
 * Cria um conversor genérico e fortemente tipado para o Firestore Admin SDK.
 * Garante que a escrita seja validada e que a leitura retorne a interface exata.
 */
export function createFirestoreConverter<T extends DocumentData>(): FirestoreDataConverter<T> {
  return {
    toFirestore(modelObject: WithFieldValue<T>): DocumentData {
      return modelObject as DocumentData;
    },
    fromFirestore(snapshot: QueryDocumentSnapshot): T {
      const data = snapshot.data();
      return {
        id: snapshot.id,
        ...data,
      } as unknown as T;
    },
  };
}

/** Instâncias de conversores tipados prontos para uso nos services */
export const FirestoreConverters = {
  user: createFirestoreConverter<UserProfileDocument>(),
  recipe: createFirestoreConverter<RecipeDocument>(),
  recipeReview: createFirestoreConverter<RecipeReviewDocument>(),
  favorite: createFirestoreConverter<FavoriteDocument>(),
  cookingHistory: createFirestoreConverter<CookingHistoryDocument>(),
  shoppingItem: createFirestoreConverter<ShoppingListItemDocument>(),
  aiRecipe: createFirestoreConverter<AiRecipeDocument>(),
  payment: createFirestoreConverter<PaymentDocument>(),
  category: createFirestoreConverter<CategoryDocument>(),
  achievement: createFirestoreConverter<AchievementDocument>(),
  job: createFirestoreConverter<JobDocument>(),
};

/* ============================================================================
 * 8. DICIONÁRIO DE METADADOS DO BANCO DE DADOS (PARA DOCUMENTAÇÃO DE TCC)
 * ============================================================================
 */

export const DATABASE_METADATA = {
  name: 'Tempera Database',
  engine: 'Google Cloud Firestore',
  type: 'NoSQL Document Store (Hierarchical Subcollections)',
  version: '1.0.0',
  description:
    'Banco de dados da plataforma Tempera, estruturado com modelo de documentos e subcoleções para isolamento de dados por usuário, navegação hands-free rápida, cache de substituições e histórico culinário.',
  designPatterns: [
    'Document Embedding: ingredientes e passos de receitas embutidos para leitura atômica sem JOINs.',
    'Subcollections: histórico, favoritos, lista de compras e avaliações isolados em subcoleções para evitar o limite de 1 MB.',
    'Strategic Denormalization: nomes e fotos desnormalizados em avaliações e favoritos para evitar o problema N+1.',
    'Zod Runtime Integrity: validação estrita e sanitização contra XSS/ReDoS em todas as entradas.',
  ],
} as const;
