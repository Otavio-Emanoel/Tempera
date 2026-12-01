import { DATA_SOURCE, API_BASE_URL } from '../constants/env';
import { tokenStorage } from './tokenStorage';
import { sanitizeErrorMessage } from '../utils/friendlyError';
import { MOCK_RECIPES } from '../data/mockRecipes';
import {
  autoCategorizeIngredient,
  normalizeIngredientKey,
  sumOrCombineQuantities,
} from '../utils/itemCatalog';
import type {
  Recipe,
  UserProfile,
  WeeklyPlan,
  ShoppingListSummary,
  ShoppingItem,
  DayOfWeek,
  MealSlot,
  HistoryItem,
  HistoryStats,
  AchievementsResponse,
  ReviewsSummary,
  Review,
  SubscriptionPlan,
  SubscriptionStatus,
  PixChargeResponse,
  SavedAiRecipe,
  MatchedRecipe,
  CreatedRecipeResponse,
  SubstitutionOption,
  SubstitutionResponse,
  SubstituteIngredientRequest,
  UserLgpdConsent,
  UpdateLgpdConsentPayload,
  LgpdDataExportPayload,
  LgpdDataExportResponse,
  DeleteAccountResponse,
  UpdateLgpdConsentResponse,
} from '../types/api';

function buildDefaultMockConsent(now: string = new Date().toISOString()): UserLgpdConsent {
  return {
    termsAccepted: true,
    privacyAccepted: true,
    privacyPolicyAccepted: true,
    termsOfUseAccepted: true,
    sensitiveHealthDataConsent: true,
    aiPersonalizationConsent: true,
    termsVersion: '1.0.0',
    acceptedAt: now,
    updatedAt: now,
    revokedAt: null,
  };
}

export type ApiConnectivityReason = 'network' | 'timeout' | null;
type ApiConnectivityListener = (reachable: boolean, reason: ApiConnectivityReason) => void;

const connectivityListeners = new Set<ApiConnectivityListener>();

export function subscribeApiConnectivity(listener: ApiConnectivityListener): () => void {
  connectivityListeners.add(listener);
  return () => {
    connectivityListeners.delete(listener);
  };
}

function emitApiConnectivity(reachable: boolean, reason: ApiConnectivityReason): void {
  connectivityListeners.forEach((listener) => {
    try {
      listener(reachable, reason);
    } catch {
      // Ignora erro de listener isolado
    }
  });
}

export class ApiError extends Error {
  statusCode: number;
  errorCode?: string;
  details?: unknown;

  constructor(message: string, statusCode: number, errorCode?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAuthToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const storedRefreshToken = tokenStorage.getRefreshToken();
    if (!storedRefreshToken) return null;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) return null;
      const data = await res.json();
      if (data.idToken) {
        tokenStorage.setToken(data.idToken);
        if (data.refreshToken) {
          tokenStorage.setRefreshToken(data.refreshToken);
        }
        return data.idToken;
      }
      return null;
    } catch {
      clearTimeout(timeoutId);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ==========================================
// 1. REQUISIÇÃO HTTP REAL (Modo 'api')
// ==========================================
async function httpApiRequest<T>(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number } = {},
  isRetry = false
): Promise<T> {
  const token = tokenStorage.getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 15000);

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
    clearTimeout(timeoutId);
    emitApiConnectivity(true, null);

    if (response.status === 204) {
      return null as T;
    }

    const data = await response.json().catch(() => ({}));

    // Se o token de acesso expirou (401), tenta renovar automaticamente uma única vez
    if (
      response.status === 401 &&
      !isRetry &&
      !endpoint.includes('/auth/login') &&
      !endpoint.includes('/auth/register') &&
      !endpoint.includes('/auth/refresh')
    ) {
      const newToken = await refreshAuthToken();
      if (newToken) {
        return httpApiRequest<T>(endpoint, options, true);
      }
    }

    if (!response.ok) {
      const friendlyMessage = sanitizeErrorMessage(
        {
          statusCode: response.status,
          errorCode: data.errorCode,
          message: data.message,
        },
        'Não foi possível concluir sua solicitação agora. Tente novamente em instantes.'
      );
      throw new ApiError(
        friendlyMessage,
        response.status,
        data.errorCode,
        data.details
      );
    }

    return data as T;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      emitApiConnectivity(false, 'timeout');
      throw new ApiError(
        'A conexão demorou mais do que o esperado. Verifique sua internet e tente novamente.',
        408,
        'TIMEOUT'
      );
    }
    emitApiConnectivity(false, 'network');
    // Erro de rede estrito no modo API
    throw new ApiError(
      'Não conseguimos conectar à internet. Verifique se o seu Wi-Fi ou dados móveis estão ligados e tente novamente.',
      0,
      'NETWORK_ERROR',
      error
    );
  }
}

async function httpUploadRequest<T>(
  endpoint: string,
  formData: FormData,
  fallbackErrorMessage: string,
  timeoutMs = 30000,
  isRetry = false
): Promise<T> {
  const token = tokenStorage.getToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    emitApiConnectivity(true, null);

    if (res.status === 401 && !isRetry) {
      const newToken = await refreshAuthToken();
      if (newToken) {
        return httpUploadRequest<T>(endpoint, formData, fallbackErrorMessage, timeoutMs, true);
      }
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      const friendlyMessage = sanitizeErrorMessage(
        {
          statusCode: res.status,
          errorCode: errorData.errorCode,
          message: errorData.message,
        },
        fallbackErrorMessage,
        'midia'
      );
      throw new ApiError(friendlyMessage, res.status, errorData.errorCode, errorData.details);
    }

    return (await res.json()) as T;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      emitApiConnectivity(false, 'timeout');
      throw new ApiError(
        'A conexão demorou mais do que o esperado. Verifique sua internet e tente novamente.',
        408,
        'TIMEOUT'
      );
    }
    emitApiConnectivity(false, 'network');
    throw new ApiError(
      'Não conseguimos conectar à internet. Verifique se o seu Wi-Fi ou dados móveis estão ligados e tente novamente.',
      0,
      'NETWORK_ERROR',
      error
    );
  }
}

// ==========================================
// 2. ESTADO DETERMINÍSTICO LOCAL (Modo 'mock')
// ==========================================
let mockShoppingItems: ShoppingItem[] = [
  { id: 'm1', name: 'Peito de Frango em Cubos', quantity: '500g', category: 'butchery', checked: false, createdAt: new Date().toISOString() },
  { id: 'm2', name: 'Mandioquinha fresca', quantity: '4 unidades', category: 'produce', checked: true, createdAt: new Date().toISOString() },
  { id: 'm3', name: 'Azeite de Oliva Extra Virgem', quantity: '1 garrafa', category: 'pantry', checked: false, createdAt: new Date().toISOString() },
  { id: 'm4', name: 'Alecrim e Tomilho fresco', quantity: '1 maço', category: 'spices', checked: false, createdAt: new Date().toISOString() },
  { id: 'm5', name: 'Leite de Amêndoas (Zero Lactose)', quantity: '1 litro', category: 'dairy', checked: false, createdAt: new Date().toISOString() },
];

let mockWeeklyPlan: WeeklyPlan = {
  monday: {
    breakfast: { recipeTitle: 'Omelete de Ervas com Tomate', estimatedTimeMinutes: 10, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
    lunch: { recipeTitle: 'Frango Grelhado com Purê de Mandioquinha', estimatedTimeMinutes: 20, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=400&q=80' },
    snack: null,
    dinner: { recipeTitle: 'Sopa Creme de Abóbora com Gengibre', estimatedTimeMinutes: 15, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=400&q=80' },
  },
  tuesday: {
    breakfast: { recipeTitle: 'Bowl de Frutas com Aveia Sem Glúten', estimatedTimeMinutes: 8, isCustom: true, recipeImageUrl: 'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=400&q=80' },
    lunch: null,
    snack: null,
    dinner: { recipeTitle: 'Salmão Selado com Aspargos Grelhados', estimatedTimeMinutes: 25, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=400&q=80' },
  },
  wednesday: { breakfast: null, lunch: null, snack: null, dinner: null },
  thursday: { breakfast: null, lunch: null, snack: null, dinner: null },
  friday: { breakfast: null, lunch: null, snack: null, dinner: null },
  saturday: { breakfast: null, lunch: null, snack: null, dinner: null },
  sunday: { breakfast: null, lunch: null, snack: null, dinner: null },
};

let mockHistoryItems: HistoryItem[] = [];

// Helper para converter MOCK_RECIPES do mobile para o schema Recipe
export const adaptedMockRecipes: Recipe[] = MOCK_RECIPES.map((r) => ({
  id: r.id,
  title: r.title,
  description: r.description,
  difficultyLevel: r.difficulty === 'Fácil' ? 'BEGINNER' : r.difficulty === 'Intermediário' ? 'INTERMEDIATE' : 'ADVANCED',
  estimatedTimeMinutes: parseInt(r.time, 10) || 20,
  servings: r.servings,
  tags: r.tags,
  imageUrl: r.imageUrl,
  images: r.images || [],
  videoUrl: r.videoUrl,
  videos: r.videos || [],
  ingredients: r.ingredients.map((ing) => ({ name: ing.item, quantity: ing.amount })),
  steps: r.steps.map((st) => ({ order: st.stepNumber, instruction: st.description, estimatedTimeMinutes: 5 })),
  nutrition: {
    calories: r.calories,
    carbs: r.nutrition.carbs,
    protein: r.nutrition.protein,
    fat: r.nutrition.fat,
    fiber: r.nutrition.fiber,
  },
  isOfficial: true,
  authorName: r.author.name,
}));

let mockFavoriteIds: string[] = [];
const mockUnlockedAchievementIds = new Set<string>();
let mockHandsFreeBonusPoints = 0;

const MOCK_ACHIEVEMENTS_CATALOG = [
  { id: 'FIRST_DISH', title: 'Primeiro Prato', description: 'Parabéns! Você preparou sua primeira receita com o Tempera!', icon: '🍳', category: 'milestone', points: 100 },
  { id: 'HANDS_FREE_MASTER', title: 'Mestre dos Gestos', description: 'Completou uma receita inteira usando controle por gestos e voz!', icon: '🖐️', category: 'handsFree', points: 150 },
  { id: 'INCLUSIVE_CHEF', title: 'Chef Inclusivo', description: 'Preparou uma receita deliciosa adaptada sem glúten ou sem lactose!', icon: '🌿', category: 'nutrition', points: 100 },
  { id: 'SPEEDY_CHEF', title: 'Cozinheiro Ágil', description: 'Preparou uma receita rápida em menos de 20 minutos!', icon: '⚡', category: 'speed', points: 100 },
  { id: 'MASTER_CHEF', title: 'Mestre da Cozinha', description: 'Concluiu 5 receitas com sucesso no Tempera!', icon: '👑', category: 'milestone', points: 250 },
  { id: 'RECIPE_CREATOR', title: 'Chef Criador', description: 'Compartilhou sua primeira receita autoral com a comunidade Tempera!', icon: '✍️', category: 'milestone', points: 80 },
  { id: 'NUTRITION_PRO', title: 'Mestre Nutricional', description: 'Preencheu a tabela nutricional completa (5 campos) ao criar uma receita!', icon: '🥗', category: 'nutrition', points: 60 },
];

function computeMockGamificationSummary() {
  const achievements = MOCK_ACHIEVEMENTS_CATALOG.map((item) => ({
    ...item,
    unlocked: mockUnlockedAchievementIds.has(item.id),
  }));
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const trophyPoints = achievements.reduce((sum, a) => (a.unlocked ? sum + a.points : sum), 0);
  const points = mockHistoryItems.length * 50 + mockHandsFreeBonusPoints + trophyPoints;
  const levels = [
    { level: 1, min: 0, title: 'Aprendiz da Cozinha' },
    { level: 2, min: 100, title: 'Cozinheiro Criativo' },
    { level: 3, min: 250, title: 'Chef Inclusivo' },
    { level: 4, min: 500, title: 'Mestre Culinário' },
    { level: 5, min: 900, title: 'Lenda do Tempera' },
  ];
  let idx = 0;
  for (let i = 0; i < levels.length; i++) {
    if (points >= levels[i].min) idx = i;
  }
  const cur = levels[idx];
  const nxt = levels[idx + 1] ?? null;
  const levelProgressPercent = nxt
    ? Math.min(100, Math.max(0, Math.round(((points - cur.min) / (nxt.min - cur.min)) * 100)))
    : 100;

  return {
    total: achievements.length,
    unlockedCount,
    points,
    level: cur.level,
    levelTitle: cur.title,
    currentLevelMinPoints: cur.min,
    nextLevelPoints: nxt ? nxt.min : null,
    levelProgressPercent,
    completedRecipesCount: mockHistoryItems.length,
    achievements,
  };
}

// ==========================================
// 3. FACHADA UNIFICADA DE SERVIÇOS
// ==========================================
const FRIDGE_DIFFICULTY_RANK: Record<string, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
};

/**
 * Ordena receitas compatíveis priorizando menos ingredientes faltantes,
 * depois maior percentual de match, facilidade, menor tempo e avaliação.
 */
export function sortMatchedRecipesByEase(items: MatchedRecipe[]): MatchedRecipe[] {
  return [...items].sort((a, b) => {
    const missingDiff = (a.missingIngredients?.length ?? 0) - (b.missingIngredients?.length ?? 0);
    if (missingDiff !== 0) return missingDiff;
    if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    const diffRank =
      (FRIDGE_DIFFICULTY_RANK[a.difficultyLevel] ?? 2) -
      (FRIDGE_DIFFICULTY_RANK[b.difficultyLevel] ?? 2);
    if (diffRank !== 0) return diffRank;
    const timeDiff = (a.estimatedTimeMinutes ?? 30) - (b.estimatedTimeMinutes ?? 30);
    if (timeDiff !== 0) return timeDiff;
    return (b.averageRating ?? 0) - (a.averageRating ?? 0);
  });
}

export const api = {
  dataSource: DATA_SOURCE,

  // 1. Health
  health: {
    check: async (timeoutMs = 5000): Promise<{ status: string }> => {
      if (DATA_SOURCE === 'mock') return { status: 'mock-ok' };
      return httpApiRequest<{ status: string }>('/health', { timeoutMs });
    },
  },

  // 2. Autenticação & Perfil
  auth: {
    login: async (credentials: { email: string; password: string }): Promise<{ user: UserProfile; token: string }> => {
      if (DATA_SOURCE === 'mock') {
        const user: UserProfile = {
          uid: 'usr_mock_123',
          email: credentials.email,
          displayName: 'Visitante Tempera',
          culinaryLiteracyLevel: 'INTERMEDIATE',
          diseases: [],
          diets: [],
          dietaryRestrictions: [],
          textureAversions: [],
          preferredCookingTime: '20min',
          defaultPortions: 2,
          favoriteIngredients: [],
          completedRecipesCount: 0,
          achievements: [],
          lgpdConsent: buildDefaultMockConsent(),
        };
        tokenStorage.setToken('mock_jwt_token');
        tokenStorage.setUser(user);
        return { user, token: 'mock_jwt_token' };
      }
      const res = await httpApiRequest<{ user: UserProfile; customToken?: string; idToken?: string; refreshToken?: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });
      const token = res.idToken || res.customToken || '';
      if (token) tokenStorage.setToken(token);
      if (res.refreshToken) tokenStorage.setRefreshToken(res.refreshToken);
      if (res.user) tokenStorage.setUser(res.user);
      return { user: res.user, token };
    },

    register: async (data: any): Promise<{ user: UserProfile; token: string }> => {
      if (DATA_SOURCE === 'mock') {
        const user: UserProfile = {
          uid: 'usr_mock_new',
          email: data.email,
          displayName: data.displayName || 'Novo Usuário',
          culinaryLiteracyLevel: data.culinaryLiteracyLevel || 'BEGINNER',
          diseases: data.diseases || [],
          diets: data.diets || [],
          dietaryRestrictions: data.dietaryRestrictions || [],
          textureAversions: data.textureAversions || [],
          preferredCookingTime: '30min',
          defaultPortions: 2,
          favoriteIngredients: [],
          completedRecipesCount: 0,
          achievements: [],
          lgpdConsent: data?.lgpdConsent
            ? {
                termsAccepted: Boolean(data.lgpdConsent.termsAccepted ?? true),
                privacyAccepted: Boolean(data.lgpdConsent.privacyAccepted ?? true),
                privacyPolicyAccepted: Boolean(data.lgpdConsent.privacyAccepted ?? true),
                termsOfUseAccepted: Boolean(data.lgpdConsent.termsAccepted ?? true),
                sensitiveHealthDataConsent: Boolean(data.lgpdConsent.sensitiveHealthDataConsent ?? true),
                aiPersonalizationConsent: Boolean(data.lgpdConsent.aiPersonalizationConsent ?? true),
                termsVersion: data.lgpdConsent.termsVersion || '1.0.0',
                acceptedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                revokedAt: null,
              }
            : buildDefaultMockConsent(),
        };
        tokenStorage.setToken('mock_jwt_token');
        tokenStorage.setUser(user);
        return { user, token: 'mock_jwt_token' };
      }
      const res = await httpApiRequest<{
        user: UserProfile;
        customToken?: string;
        idToken?: string;
        refreshToken?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      const token = res.idToken || res.customToken || '';
      if (token) tokenStorage.setToken(token);
      if (res.refreshToken) tokenStorage.setRefreshToken(res.refreshToken);
      if (res.user) tokenStorage.setUser(res.user);
      return { user: res.user, token };
    },

    googleAuth: async (data?: {
      oauthCompletionToken?: string;
      idToken?: string;
      accessToken?: string;
      email?: string;
      displayName?: string;
      photoURL?: string;
      lgpdConsent?: {
        termsAccepted: boolean;
        privacyAccepted: boolean;
        sensitiveHealthDataConsent?: boolean;
        aiPersonalizationConsent?: boolean;
        termsVersion?: string;
      };
    }): Promise<{ user: UserProfile; token: string }> => {
      if (DATA_SOURCE === 'mock') {
        const now = new Date().toISOString();
        const mockUser: UserProfile = {
          uid: 'usr_google_mock',
          email: data?.email || 'chef.google@tempera.dev',
          displayName: data?.displayName || 'Chef Google',
          culinaryLiteracyLevel: 'BEGINNER',
          diseases: [],
          diets: [],
          dietaryRestrictions: [],
          textureAversions: [],
          preferredCookingTime: '30min',
          defaultPortions: 2,
          favoriteIngredients: [],
          completedRecipesCount: 0,
          lgpdConsent: buildDefaultMockConsent(now),
        };
        tokenStorage.setToken('mock_google_token');
        tokenStorage.setUser(mockUser);
        return { user: mockUser, token: 'mock_google_token' };
      }

      const res = await httpApiRequest<{
        user: UserProfile;
        customToken?: string;
        idToken?: string;
        refreshToken?: string;
      }>('/auth/google', {
        method: 'POST',
        body: JSON.stringify(data || {}),
      });
      const token = res.idToken || res.customToken || '';
      if (token) tokenStorage.setToken(token);
      if (res.refreshToken) tokenStorage.setRefreshToken(res.refreshToken);
      if (res.user) tokenStorage.setUser(res.user);
      return { user: res.user, token };
    },

    listEmulatorGoogleAccounts: async (): Promise<{
      emulatorActive: boolean;
      accounts: Array<{ uid: string; email: string; displayName: string; photoURL: string | null }>;
    }> => {
      if (DATA_SOURCE === 'mock') {
        return {
          emulatorActive: true,
          accounts: [
            {
              uid: 'usr_google_mock',
              email: 'chef.google@tempera.dev',
              displayName: 'Chef Google',
              photoURL: null,
            },
          ],
        };
      }
      return httpApiRequest('/auth/google/emulator-accounts');
    },

    startGoogleOAuth: async (params?: {
      platform?: 'web' | 'mobile';
      appReturnUri?: string;
      origin?: string;
    }): Promise<{ state: string; authUrl: string; redirectUri: string }> => {
      return httpApiRequest('/auth/google/oauth/start', {
        method: 'POST',
        body: JSON.stringify(params || { platform: 'mobile' }),
      });
    },

    getGoogleOAuthSession: async (state: string): Promise<{
      status: 'pending' | 'completed' | 'error' | 'expired';
      completionToken?: string;
      email?: string;
      displayName?: string;
      photoURL?: string | null;
      error?: string;
    }> => {
      return httpApiRequest(`/auth/google/oauth/session/${encodeURIComponent(state)}`);
    },

    getMe: async (): Promise<UserProfile> => {
      if (DATA_SOURCE === 'mock') {
        const cached = tokenStorage.getUser<UserProfile>();
        if (cached) return cached;
        return {
          uid: 'usr_mock_123',
          email: 'visitante@tempera.app',
          displayName: 'Visitante Tempera',
          culinaryLiteracyLevel: 'INTERMEDIATE',
          diseases: [],
          diets: [],
          dietaryRestrictions: [],
          textureAversions: [],
          preferredCookingTime: '25min',
          defaultPortions: 2,
          favoriteIngredients: [],
          completedRecipesCount: 5,
          lgpdConsent: buildDefaultMockConsent(),
        };
      }
      return httpApiRequest<UserProfile>('/auth/me');
    },

    updateMe: async (data: Partial<UserProfile>): Promise<UserProfile> => {
      if (DATA_SOURCE === 'mock') {
        const current = await api.auth.getMe();
        const updated = { ...current, ...data, updatedAt: new Date().toISOString() };
        tokenStorage.setUser(updated);
        return updated;
      }
      const updated = await httpApiRequest<UserProfile>('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      tokenStorage.setUser(updated);
      return updated;
    },

    exportData: async (): Promise<LgpdDataExportPayload> => {
      if (DATA_SOURCE === 'mock') {
        const profile = await api.auth.getMe();
        return {
          metadata: {
            exportedAt: new Date().toISOString(),
            legalBasis: 'Lei nº 13.709/2018 (LGPD) - Art. 18, II e V (Acesso e Portabilidade de Dados)',
            controller: 'Tempera App',
            formatVersion: '1.0.0',
          },
          profile,
          lgpdConsent: profile.lgpdConsent ?? buildDefaultMockConsent(),
          collections: {
            favorites: [],
            history: [...mockHistoryItems] as unknown as Record<string, unknown>[],
            shoppingList: [...mockShoppingItems] as unknown as Record<string, unknown>[],
            mealPlanner: [mockWeeklyPlan as unknown as Record<string, unknown>],
            aiRecipes: [],
            authoredRecipes: [],
            reviews: [],
            payments: [],
          },
        };
      }
      const res = await httpApiRequest<LgpdDataExportResponse>('/auth/me/export');
      return res.data;
    },

    getConsent: async (): Promise<UserLgpdConsent> => {
      if (DATA_SOURCE === 'mock') {
        const profile = await api.auth.getMe();
        return profile.lgpdConsent ?? buildDefaultMockConsent(profile.createdAt);
      }
      return httpApiRequest<UserLgpdConsent>('/auth/me/consent');
    },

    updateConsent: async (payload: UpdateLgpdConsentPayload): Promise<UpdateLgpdConsentResponse> => {
      if (DATA_SOURCE === 'mock') {
        const current = await api.auth.getMe();
        const now = new Date().toISOString();
        const base = current.lgpdConsent ?? buildDefaultMockConsent(current.createdAt || now);
        const nextSensitive =
          payload.sensitiveHealthDataConsent !== undefined
            ? payload.sensitiveHealthDataConsent
            : base.sensitiveHealthDataConsent;
        const nextAi =
          payload.aiPersonalizationConsent !== undefined
            ? payload.aiPersonalizationConsent
            : base.aiPersonalizationConsent;
        const nextConsent: UserLgpdConsent = {
          ...base,
          sensitiveHealthDataConsent: nextSensitive,
          aiPersonalizationConsent: nextAi,
          termsVersion: payload.termsVersion ?? base.termsVersion ?? '1.0.0',
          updatedAt: now,
          revokedAt: !nextSensitive || !nextAi ? base.revokedAt || now : null,
        };
        const healthRevoked = payload.sensitiveHealthDataConsent === false;
        const updatedProfile: UserProfile = {
          ...current,
          diseases: healthRevoked ? [] : current.diseases || [],
          diets: healthRevoked ? [] : current.diets || [],
          dietaryRestrictions: healthRevoked ? [] : current.dietaryRestrictions || [],
          textureAversions: healthRevoked ? [] : current.textureAversions || [],
          lgpdConsent: nextConsent,
          updatedAt: now,
        };
        tokenStorage.setUser(updatedProfile);
        return { lgpdConsent: nextConsent, profile: updatedProfile };
      }
      const res = await httpApiRequest<UpdateLgpdConsentResponse>('/auth/me/consent', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (res.profile) tokenStorage.setUser(res.profile);
      return res;
    },

    deleteAccount: async (): Promise<DeleteAccountResponse> => {
      if (DATA_SOURCE === 'mock') {
        tokenStorage.removeToken();
        return {
          success: true,
          message: 'Conta e dados pessoais excluídos permanentemente conforme Art. 18, VI da LGPD.',
          deletedAt: new Date().toISOString(),
          deletedSubcollections: ['favorites', 'history', 'shopping_list', 'meal_planner', 'ai_recipes'],
          deletedRecipesCount: 0,
          anonymizedPaymentsCount: 0,
        };
      }
      const res = await httpApiRequest<DeleteAccountResponse>('/auth/me', { method: 'DELETE' });
      tokenStorage.removeToken();
      return res;
    },

    uploadAvatar: async (formData: FormData): Promise<{ user: UserProfile; photoURL: string }> => {
      if (DATA_SOURCE === 'mock') {
        const current = await api.auth.getMe();
        const mockPhoto = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
        const updated = { ...current, photoURL: mockPhoto };
        tokenStorage.setUser(updated);
        return { user: updated, photoURL: mockPhoto };
      }
      const data = await httpUploadRequest<{ user: UserProfile; photoURL: string }>(
        '/auth/avatar',
        formData,
        'Não foi possível enviar a foto de perfil agora. Tente novamente.',
        25000
      );
      if (data.user) tokenStorage.setUser(data.user);
      return data;
    },

    removeAvatar: async (): Promise<{ user: UserProfile; message: string }> => {
      if (DATA_SOURCE === 'mock') {
        const current = await api.auth.getMe();
        const updated = { ...current, photoURL: undefined };
        tokenStorage.setUser(updated);
        return { user: updated, message: 'Foto de perfil removida com sucesso.' };
      }
      const res = await httpApiRequest<{ user: UserProfile; message: string }>('/auth/avatar', {
        method: 'DELETE',
      });
      if (res.user) tokenStorage.setUser(res.user);
      return res;
    },

    logout: async (): Promise<void> => {
      try {
        if (DATA_SOURCE !== 'mock') {
          await httpApiRequest('/auth/logout', { method: 'POST' });
        }
      } catch {
        // Limpa estado local mesmo em falha de rede
      } finally {
        tokenStorage.removeToken();
      }
    },
  },

  // 3. Receitas & Feed
  recipes: {
    list: async (params?: { search?: string; tags?: string; limit?: number }): Promise<{ items: Recipe[]; nextCursor?: string | null }> => {
      if (DATA_SOURCE === 'mock') {
        let list = [...adaptedMockRecipes];
        if (params?.search) {
          const q = params.search.toLowerCase();
          list = list.filter((r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
        }
        return { items: list, nextCursor: null };
      }
      const query = new URLSearchParams();
      if (params?.search) query.set('search', params.search);
      if (params?.tags) query.set('tags', params.tags);
      query.set('limit', String(params?.limit ?? 50));
      const qs = query.toString();
      return httpApiRequest<{ items: Recipe[]; nextCursor?: string | null }>(`/recipes${qs ? `?${qs}` : ''}`);
    },

    getForYou: async (): Promise<{ items: Recipe[]; timeLabel: string }> => {
      if (DATA_SOURCE === 'mock') {
        return {
          items: adaptedMockRecipes,
          timeLabel: 'Almoço Adaptado ao seu Perfil',
        };
      }
      const clientHour = new Date().getHours();
      return httpApiRequest<{ items: Recipe[]; timeLabel: string }>(
        `/recipes/for-you?clientHour=${clientHour}`
      );
    },

    listMine: async (): Promise<{ items: Recipe[] }> => {
      if (DATA_SOURCE === 'mock') {
        const user = tokenStorage.getUser<UserProfile>();
        return {
          items: adaptedMockRecipes.filter((r) => !user?.uid || r.createdBy === user.uid),
        };
      }
      return httpApiRequest<{ items: Recipe[] }>('/recipes/mine');
    },

    matchByIngredients: async (
      ingredients: string[],
      limit: number = 10
    ): Promise<{
      matchedFromDatabase: true;
      searchedIngredients: string[];
      items: MatchedRecipe[];
    }> => {
      if (DATA_SOURCE === 'mock') {
        const terms = ingredients.map((i) => i.trim().toLowerCase()).filter(Boolean);
        const matchedItems: MatchedRecipe[] = adaptedMockRecipes
          .map((recipe) => {
            const matchedIngredients: string[] = [];
            const missingIngredients: string[] = [];
            recipe.ingredients.forEach((ing) => {
              const nameLower = ing.name.toLowerCase();
              if (terms.some((t) => nameLower.includes(t) || t.includes(nameLower))) {
                matchedIngredients.push(ing.name);
              } else {
                missingIngredients.push(ing.name);
              }
            });
            const total = recipe.ingredients.length || 1;
            return {
              ...recipe,
              matchedIngredients,
              missingIngredients,
              matchPercentage: Math.round((matchedIngredients.length / total) * 100),
              matchedCount: matchedIngredients.length,
            };
          })
          .filter((item) => item.matchedCount > 0);
        const items = sortMatchedRecipesByEase(matchedItems).slice(0, limit);
        return {
          matchedFromDatabase: true,
          searchedIngredients: ingredients,
          items,
        };
      }
      return httpApiRequest('/recipes/match-ingredients', {
        method: 'POST',
        body: JSON.stringify({ ingredients, limit }),
      });
    },

    getById: async (id: string): Promise<Recipe> => {
      if (DATA_SOURCE === 'mock') {
        const found = adaptedMockRecipes.find((r) => r.id === id) || adaptedMockRecipes[0];
        return found;
      }
      try {
        return await httpApiRequest<Recipe>(`/recipes/${id}`);
      } catch (err) {
        const foundLocal = adaptedMockRecipes.find((r) => String(r.id) === String(id));
        if (foundLocal) {
          return foundLocal;
        }
        throw err;
      }
    },

    create: async (data: Partial<Recipe>): Promise<CreatedRecipeResponse> => {
      if (DATA_SOURCE === 'mock') {
        const created: CreatedRecipeResponse = {
          id: `rec_${Date.now()}`,
          title: data.title || 'Nova Receita',
          description: data.description || '',
          difficultyLevel: data.difficultyLevel || 'BEGINNER',
          estimatedTimeMinutes: data.estimatedTimeMinutes || 30,
          servings: data.servings || 2,
          tags: data.tags || [],
          ingredients: data.ingredients || [],
          steps: data.steps || [],
          nutrition: data.nutrition,
          imageUrl: data.imageUrl,
          images: data.images || [],
          videoUrl: data.videoUrl,
          videos: data.videos || [],
          isOfficial: false,
          createdAt: new Date().toISOString(),
        };
        adaptedMockRecipes.unshift(created);
        return created;
      }
      return httpApiRequest<CreatedRecipeResponse>('/recipes', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: async (id: string, data: Partial<Recipe>): Promise<Recipe> => {
      if (DATA_SOURCE === 'mock') {
        const idx = adaptedMockRecipes.findIndex((r) => r.id === id);
        if (idx >= 0) {
          adaptedMockRecipes[idx] = { ...adaptedMockRecipes[idx], ...data };
          return adaptedMockRecipes[idx];
        }
        return { ...(data as Recipe), id };
      }
      return httpApiRequest<Recipe>(`/recipes/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    },

    delete: async (id: string): Promise<void> => {
      if (DATA_SOURCE === 'mock') {
        const idx = adaptedMockRecipes.findIndex((r) => r.id === id);
        if (idx !== -1) adaptedMockRecipes.splice(idx, 1);
        mockFavoriteIds = mockFavoriteIds.filter((favId) => favId !== id);
        return;
      }
      await httpApiRequest<void>(`/recipes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
  },

  // 3.5 Receitas Salvas / Favoritas
  favorites: {
    list: async (): Promise<{ total: number; items: Recipe[] }> => {
      if (DATA_SOURCE === 'mock') {
        const items = adaptedMockRecipes.filter((r) => mockFavoriteIds.includes(r.id));
        return { total: items.length, items };
      }
      return httpApiRequest<{ total: number; items: Recipe[] }>('/recipes/favorites');
    },

    toggle: async (recipeId: string): Promise<{
      recipeId: string;
      isFavorite: boolean;
      message: string;
    }> => {
      if (DATA_SOURCE === 'mock') {
        const exists = mockFavoriteIds.includes(recipeId);
        if (exists) {
          mockFavoriteIds = mockFavoriteIds.filter((id) => id !== recipeId);
          return { recipeId, isFavorite: false, message: 'Receita removida dos favoritos.' };
        }
        mockFavoriteIds = [recipeId, ...mockFavoriteIds];
        return { recipeId, isFavorite: true, message: 'Receita adicionada aos favoritos!' };
      }
      return httpApiRequest<{ recipeId: string; isFavorite: boolean; message: string }>(
        `/recipes/favorites/${encodeURIComponent(recipeId)}`,
        { method: 'POST' }
      );
    },

    getStatus: async (recipeId: string): Promise<{ recipeId: string; isFavorite: boolean }> => {
      if (DATA_SOURCE === 'mock') {
        return { recipeId, isFavorite: mockFavoriteIds.includes(recipeId) };
      }
      return httpApiRequest<{ recipeId: string; isFavorite: boolean }>(
        `/recipes/favorites/${encodeURIComponent(recipeId)}/status`
      );
    },
  },

  // 4. Planejador Semanal
  mealPlanner: {
    getWeeklyPlan: async (): Promise<WeeklyPlan> => {
      if (DATA_SOURCE === 'mock') return { ...mockWeeklyPlan };
      return httpApiRequest<WeeklyPlan>('/meal-planner');
    },

    setSlot: async (data: { dayOfWeek: DayOfWeek; slot: MealSlot; recipeId?: string; customTitle?: string }): Promise<WeeklyPlan> => {
      if (DATA_SOURCE === 'mock') {
        const recipe = adaptedMockRecipes.find((r) => r.id === data.recipeId);
        mockWeeklyPlan = {
          ...mockWeeklyPlan,
          [data.dayOfWeek]: {
            ...mockWeeklyPlan[data.dayOfWeek],
            [data.slot]: {
              recipeId: data.recipeId,
              recipeTitle: data.customTitle || recipe?.title || 'Refeição Planejada',
              recipeImageUrl: recipe?.imageUrl || null,
              estimatedTimeMinutes: recipe?.estimatedTimeMinutes || 20,
              isCustom: !data.recipeId,
              updatedAt: new Date().toISOString(),
            },
          },
        };
        return { ...mockWeeklyPlan };
      }
      return httpApiRequest<WeeklyPlan>('/meal-planner/slot', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    removeSlot: async (data: { dayOfWeek: DayOfWeek; slot: MealSlot }): Promise<WeeklyPlan> => {
      if (DATA_SOURCE === 'mock') {
        mockWeeklyPlan = {
          ...mockWeeklyPlan,
          [data.dayOfWeek]: {
            ...mockWeeklyPlan[data.dayOfWeek],
            [data.slot]: null,
          },
        };
        return { ...mockWeeklyPlan };
      }
      return httpApiRequest<WeeklyPlan>('/meal-planner/slot', {
        method: 'DELETE',
        body: JSON.stringify(data),
      });
    },

    generateAiPlan: async (): Promise<WeeklyPlan> => {
      if (DATA_SOURCE === 'mock') {
        // Preenche dias vazios com receitas do catálogo mock
        const days: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        days.forEach((day, idx) => {
          const rec = adaptedMockRecipes[idx % adaptedMockRecipes.length];
          mockWeeklyPlan[day].lunch = {
            recipeId: rec.id,
            recipeTitle: rec.title,
            recipeImageUrl: rec.imageUrl,
            estimatedTimeMinutes: rec.estimatedTimeMinutes,
            isCustom: false,
            updatedAt: new Date().toISOString(),
          };
        });
        return { ...mockWeeklyPlan };
      }
      return httpApiRequest<WeeklyPlan>('/meal-planner/generate-ai-plan', {
        method: 'POST',
      });
    },

    exportToShoppingList: async (): Promise<{ addedItemsCount: number }> => {
      if (DATA_SOURCE === 'mock') {
        const additions = [
          { name: 'Espinafre fresco', quantity: '1 maço', category: 'produce' as const },
          { name: 'Filezinho de Salmão', quantity: '400g', category: 'butchery' as const },
        ];
        for (const addition of additions) {
          const key = normalizeIngredientKey(addition.name);
          const existing = mockShoppingItems.find(
            (i) => normalizeIngredientKey(i.name) === key
          );
          if (existing) {
            existing.quantity = existing.checked
              ? addition.quantity
              : sumOrCombineQuantities(existing.quantity, addition.quantity);
            existing.checked = false;
          } else {
            mockShoppingItems.unshift({
              id: `gen_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: addition.name,
              quantity: addition.quantity,
              category: addition.category,
              checked: false,
              createdAt: new Date().toISOString(),
            });
          }
        }
        return { addedItemsCount: additions.length };
      }
      return httpApiRequest('/meal-planner/to-shopping-list', {
        method: 'POST',
      });
    },
  },

  // 5. Lista de Compras
  shoppingList: {
    getSummary: async (): Promise<ShoppingListSummary> => {
      if (DATA_SOURCE === 'mock') {
        const checked = mockShoppingItems.filter((i) => i.checked).length;
        const grouped: ShoppingListSummary['groupedByCategory'] = {
          produce: mockShoppingItems.filter((i) => i.category === 'produce'),
          butchery: mockShoppingItems.filter((i) => i.category === 'butchery'),
          dairy: mockShoppingItems.filter((i) => i.category === 'dairy'),
          pantry: mockShoppingItems.filter((i) => i.category === 'pantry'),
          spices: mockShoppingItems.filter((i) => i.category === 'spices'),
          bakery: mockShoppingItems.filter((i) => i.category === 'bakery'),
          other: mockShoppingItems.filter((i) => i.category === 'other'),
        };
        return {
          totalItems: mockShoppingItems.length,
          checkedItems: checked,
          pendingItems: mockShoppingItems.length - checked,
          items: [...mockShoppingItems],
          groupedByCategory: grouped,
        };
      }
      return httpApiRequest<ShoppingListSummary>('/shopping-list');
    },

    addItem: async (item: { name: string; quantity: string; category?: any }): Promise<ShoppingItem> => {
      if (DATA_SOURCE === 'mock') {
        const targetKey = normalizeIngredientKey(item.name);
        const existing = mockShoppingItems.find((i) =>
          targetKey
            ? normalizeIngredientKey(i.name) === targetKey
            : i.name.trim().toLowerCase() === item.name.trim().toLowerCase()
        );
        if (existing) {
          existing.quantity = existing.checked
            ? item.quantity
            : sumOrCombineQuantities(existing.quantity, item.quantity);
          existing.category = item.category || existing.category;
          existing.checked = false;
          return { ...existing };
        }
        const newItem: ShoppingItem = {
          id: `item_${Date.now()}`,
          name: item.name,
          quantity: item.quantity,
          category: item.category || autoCategorizeIngredient(item.name),
          checked: false,
          createdAt: new Date().toISOString(),
        };
        mockShoppingItems.unshift(newItem);
        return newItem;
      }
      return httpApiRequest<ShoppingItem>('/shopping-list', {
        method: 'POST',
        body: JSON.stringify(item),
      });
    },

    addRecipe: async (data: {
      recipeId: string;
      recipeTitle?: string;
      selectedIngredients?: string[];
      ingredients?: Array<{ name: string; quantity: string }>;
    }): Promise<{ addedCount: number; items: ShoppingItem[] }> => {
      if (DATA_SOURCE === 'mock') {
        const added: ShoppingItem[] = [];
        for (const ing of data.ingredients || []) {
          const item = await api.shoppingList.addItem({ name: ing.name, quantity: ing.quantity });
          added.push(item);
        }
        return { addedCount: added.length, items: added };
      }
      return httpApiRequest<{ addedCount: number; items: ShoppingItem[] }>('/shopping-list/add-recipe', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    updateItem: async (
      id: string,
      data: { name?: string; quantity?: string; category?: any; checked?: boolean }
    ): Promise<ShoppingItem> => {
      if (DATA_SOURCE === 'mock') {
        const existing = mockShoppingItems.find((i) => i.id === id);
        if (!existing) throw new Error('Item não encontrado.');

        const nextName = data.name !== undefined ? data.name : existing.name;
        const nextQty = data.quantity !== undefined ? data.quantity : existing.quantity;
        const targetKey = data.name !== undefined ? normalizeIngredientKey(nextName) : '';

        if (targetKey && targetKey !== normalizeIngredientKey(existing.name)) {
          const duplicate = mockShoppingItems.find(
            (i) => i.id !== id && normalizeIngredientKey(i.name) === targetKey
          );
          if (duplicate) {
            duplicate.quantity = duplicate.checked
              ? nextQty
              : sumOrCombineQuantities(duplicate.quantity, nextQty);
            duplicate.checked = data.checked !== undefined ? data.checked : false;
            duplicate.category = data.category || duplicate.category;
            mockShoppingItems = mockShoppingItems.filter((i) => i.id !== id);
            return { ...duplicate };
          }
        }

        mockShoppingItems = mockShoppingItems.map((i) =>
          i.id === id ? { ...i, ...data, name: nextName, quantity: nextQty } : i
        );
        const updated = mockShoppingItems.find((i) => i.id === id);
        return updated!;
      }
      return httpApiRequest<ShoppingItem>(`/shopping-list/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    },

    toggleCheck: async (id: string, checked: boolean): Promise<void> => {
      if (DATA_SOURCE === 'mock') {
        mockShoppingItems = mockShoppingItems.map((i) => (i.id === id ? { ...i, checked } : i));
        return;
      }
      return httpApiRequest(`/shopping-list/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ checked }),
      });
    },

    deleteItem: async (id: string): Promise<void> => {
      if (DATA_SOURCE === 'mock') {
        mockShoppingItems = mockShoppingItems.filter((i) => i.id !== id);
        return;
      }
      return httpApiRequest(`/shopping-list/${id}`, { method: 'DELETE' });
    },

    clearChecked: async (): Promise<{ deletedCount: number }> => {
      if (DATA_SOURCE === 'mock') {
        const count = mockShoppingItems.filter((i) => i.checked).length;
        mockShoppingItems = mockShoppingItems.filter((i) => !i.checked);
        return { deletedCount: count };
      }
      return httpApiRequest<{ deletedCount: number }>('/shopping-list/clear-checked', { method: 'DELETE' });
    },
  },

  // 6. Geladeira Inteligente IA
  ai: {
    generateFromFridge: async (ingredients: string[]): Promise<SavedAiRecipe> => {
      if (DATA_SOURCE === 'mock') {
        await new Promise((r) => setTimeout(r, 900));
        return {
          id: `ai_recipe_${Date.now()}`,
          title: `Refeição Criativa com ${ingredients.slice(0, 2).join(' e ')}`,
          description: 'Receita rápida e saborosa desenvolvida sob medida pela IA do Tempera para aproveitar o que você tem na despensa.',
          difficultyLevel: 'BEGINNER',
          estimatedTimeMinutes: 20,
          tags: ['Aproveitamento', 'IA Especializada', 'Rápida'],
          ingredients: ingredients.map((ing) => ({ name: ing, quantity: 'A gosto', isFromFridge: true })),
          steps: [
            { order: 1, instruction: 'Higienize e corte todos os ingredientes disponíveis.', estimatedTimeMinutes: 5 },
            { order: 2, instruction: 'Aqueça uma frigideira com um fio de azeite e refogue delicadamente.', estimatedTimeMinutes: 7 },
            { order: 3, instruction: 'Ajuste os temperos com ervas a gosto e sirva quentinho.', estimatedTimeMinutes: 5 },
          ],
          nutrition: { calories: '310 kcal', carbs: '28g', protein: '18g', fat: '10g', fiber: '6g' },
          nanoTip: '💡 Dica do Mascote Nano: Tempere com carinho e bom apetite!',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          promptIngredients: ingredients,
        };
      }
      const res = await httpApiRequest<any>('/ai/generate-from-fridge', {
        method: 'POST',
        body: JSON.stringify({ ingredients, allowFallback: true }),
      });
      const raw = res?.recipe || res || {};
      return {
        id: raw.id || `ai_rec_${Date.now()}`,
        title: raw.title || 'Receita Criativa do Nano',
        description: raw.description || '',
        difficultyLevel: raw.difficultyLevel || 'BEGINNER',
        estimatedTimeMinutes: raw.estimatedTimeMinutes || 20,
        tags: raw.tags || ['IA Tempera'],
        ingredients: raw.ingredients || [],
        steps: raw.steps || [],
        nutrition: raw.nutrition,
        nanoTip: raw.nanoTip,
        promptIngredients: raw.promptIngredients || ingredients,
        mealType: raw.mealType,
        createdBy: raw.createdBy,
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: raw.updatedAt || new Date().toISOString(),
        refinements: raw.refinements,
        quota: raw.quota,
      };
    },

    getHistory: async (): Promise<{ items: SavedAiRecipe[] }> => {
      if (DATA_SOURCE === 'mock') return { items: [] };
      return httpApiRequest<{ items: SavedAiRecipe[] }>('/ai/history');
    },

    getRecipe: async (id: string): Promise<SavedAiRecipe> => {
      return httpApiRequest<SavedAiRecipe>(`/ai/history/${id}`);
    },

    refineRecipe: async (id: string, instruction: string): Promise<SavedAiRecipe> => {
      return httpApiRequest<SavedAiRecipe>(`/ai/history/${id}/refine`, {
        method: 'POST',
        body: JSON.stringify({ instruction, allowFallback: true }),
      });
    },

    deleteRecipe: async (id: string): Promise<{ success: boolean }> => {
      return httpApiRequest<{ success: boolean }>(`/ai/history/${id}`, {
        method: 'DELETE',
      });
    },

    substituteIngredient: async (payload: SubstituteIngredientRequest): Promise<SubstitutionResponse> => {
      const buildLocalFallback = (): SubstitutionResponse => {
        const rawInput = (payload.targetIngredient || 'Ingrediente').trim();
        const cleanRawTarget = rawInput
          .replace(/^(?:(?:ei|oi|ola|olá|fala|opa)\b\s*)*(?:chefe?\b\s*)?(?:nano\b\s*)?/i, '')
          .replace(/^(?:chefe?\s*nano|chefe?|nano)\b\s*/i, '')
          .replace(
            /^(?:eu\s+)?(?:não\s+tenho|nao\s+tenho|quero|gostaria\s+de|posso|preciso|como\s+fa[cç]o\s+para|como|vamos|pode)?\s*(?:trocar|substituir|mudar|tirar|adaptar|alterar)?\s*(?:\b(?:o|a|os|as|um|uma|este|esta|esse|essa)\b\s*)*(?:\b(?:ingredientes?|itens?|item)\b\s*)*(?:\b(?:de|do|da|dos|das|o|a|os|as)\b\s*)*/i,
            ''
          )
          .replace(
            /\s*(?:\b(?:por\s+outro|por\s+outra|por\s+algo|sem\s+lactose|zero\s+lactose|sem\s+gl[uú]ten|vegano|vegana|vegetal|por\s+favor|na\s+receita|da\s+receita)\b\s*)+$/i,
            ''
          )
          .trim() || rawInput;

        const normTarget = cleanRawTarget
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const context = payload.recipeContext || 'esta receita';
        const hasRecipeList = Boolean(payload.recipeIngredients && payload.recipeIngredients.length > 0);
        let resolvedTarget = cleanRawTarget;
        let matchedInRecipe = false;

        if (hasRecipeList && payload.recipeIngredients) {
          const synonymGroups = [
            ['mandioca', 'mandioquinha', 'baroa', 'aipim', 'macaxeira'],
            ['curcuma', 'acafrao'],
            ['shoyu', 'soja', 'aminos'],
            ['salsinha', 'cebolinha', 'cheiro verde', 'coentro'],
          ];

          for (const item of payload.recipeIngredients) {
            const itemNorm = (item.name || '')
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-z0-9\s]/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            if (!itemNorm) continue;

            if (
              normTarget === itemNorm ||
              new RegExp(`\\b${normTarget}\\b`, 'i').test(itemNorm) ||
              new RegExp(`\\b${itemNorm}\\b`, 'i').test(normTarget)
            ) {
              resolvedTarget = item.name;
              matchedInRecipe = true;
              break;
            }

            const itemWords = itemNorm
              .split(' ')
              .filter((w) => w.length >= 3 && !['com', 'sem', 'para', 'em', 'de', 'do', 'da', 'fresco', 'picado'].includes(w));
            if (itemWords.some((w) => new RegExp(`\\b${w}`, 'i').test(normTarget))) {
              resolvedTarget = item.name;
              matchedInRecipe = true;
              break;
            }

            if (
              synonymGroups.some(
                (grp) =>
                  grp.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(normTarget)) &&
                  grp.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(itemNorm))
              )
            ) {
              resolvedTarget = item.name;
              matchedInRecipe = true;
              break;
            }
          }

          if (!matchedInRecipe) {
            return {
              targetIngredient: cleanRawTarget,
              foundInRecipe: false,
              options: [],
              nanoAdvice: `A receita "${context}" não leva "${cleanRawTarget}". Escolha ou fale um dos ingredientes da receita abaixo para substituir.`,
              spokenSummary: `A receita de ${context} não leva ${cleanRawTarget}. Escolha ou diga o nome de um dos ingredientes da receita para trocar.`,
            };
          }
        }

        const norm = resolvedTarget
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');

        const formatSummary = (target: string, opts: SubstitutionOption[]): string => {
          const list = opts.map((o, idx) => `Opção ${idx + 1}, ${o.name}`).join('. ');
          return `Para substituir ${target}, encontrei ${opts.length} opções: ${list}. Já apliquei a opção 1 na receita. Diga opção 2 ou 3 para mudar, ou diga fechar quando terminar.`;
        };

        if (/leite|creme|nata|iogurte/.test(norm)) {
          const options: SubstitutionOption[] = [
            {
              name: 'Leite vegetal de aveia ou amêndoas',
              ratio: '1:1 (mesma medida)',
              textureImpact: 'Mantém a umidade e maciez sem alterar o sabor.',
              preparationTip: 'Use em temperatura ambiente para incorporar melhor.',
            },
            {
              name: 'Leite de coco culinário',
              ratio: '1:1 (mesma medida)',
              textureImpact: 'Garante cremosidade aveludada e sem lactose.',
              preparationTip: 'Adicione em fogo médio-baixo mexendo suavemente.',
            },
            {
              name: 'Versão zero lactose',
              ratio: '1:1 (mesma medida)',
              textureImpact: 'Sabor e estrutura equivalentes ao tradicional.',
              preparationTip: 'Substituição direta na mesma etapa da receita.',
            },
          ];
          return {
            targetIngredient: resolvedTarget,
            foundInRecipe: true,
            options,
            nanoAdvice: `Para "${context}", o leite vegetal de aveia substitui "${resolvedTarget}" mantendo a textura na medida 1:1.`,
            spokenSummary: formatSummary(resolvedTarget, options),
          };
        }

        if (/frango|carne|salmao|peixe|porco|bacon/.test(norm)) {
          const options: SubstitutionOption[] = [
            {
              name: 'Cogumelos (Paris ou Shimeji) fatiados e dourados',
              ratio: '1:1 (mesma quantidade)',
              textureImpact: 'Textura suculenta e sabor marcante.',
              preparationTip: 'Salteie em fogo alto com um fio de azeite por 4 minutos.',
            },
            {
              name: 'Tofu firme grelhado ou Grão-de-bico dourado',
              ratio: '1:1 (mesma quantidade)',
              textureImpact: 'Fonte proteica firme que absorve bem os temperos.',
              preparationTip: 'Doure com alho, azeite e ervas antes de servir.',
            },
            {
              name: 'Palmito pupunha ou Berinjela selada',
              ratio: '1:1 (mesma quantidade)',
              textureImpact: 'Textura macia e leve.',
              preparationTip: 'Grelhe rapidamente na frigideira quente.',
            },
          ];
          return {
            targetIngredient: resolvedTarget,
            foundInRecipe: true,
            options,
            nanoAdvice: `Em "${context}", cogumelos dourados ou tofu firme substituem "${resolvedTarget}" preservando proteína e suculência.`,
            spokenSummary: formatSummary(resolvedTarget, options),
          };
        }

        if (/ovo|ovos|clara|gema/.test(norm)) {
          const options: SubstitutionOption[] = [
            {
              name: 'Gel de linhaça ou chia hidratada',
              ratio: '1 colher (sopa) de semente + 3 colheres (sopa) de água por ovo',
              textureImpact: 'Excelente poder de liga para massas e panquecas.',
              preparationTip: 'Hidrate na água morna por 5 minutos antes de usar.',
            },
            {
              name: 'Banana madura amassada ou purê de maçã',
              ratio: '1/2 unidade média por ovo',
              textureImpact: 'Deixa a massa úmida e macia.',
              preparationTip: 'Amasse bem com um garfo antes de misturar.',
            },
            {
              name: 'Aquafaba (água do cozimento do grão-de-bico)',
              ratio: '3 colheres (sopa) por ovo',
              textureImpact: 'Ideal para leveza e aeração.',
              preparationTip: 'Bata levemente até espumar.',
            },
          ];
          return {
            targetIngredient: resolvedTarget,
            foundInRecipe: true,
            options,
            nanoAdvice: `Em "${context}", o gel de chia ou linhaça cumpre o papel de liga de "${resolvedTarget}" com perfeição.`,
            spokenSummary: formatSummary(resolvedTarget, options),
          };
        }

        const genericOpts: SubstitutionOption[] = [
          {
            name: `Alternativa leve/vegetal para ${resolvedTarget}`,
            ratio: '1:1 (mesma proporção da receita)',
            textureImpact: 'Mantém a umidade e o equilíbrio estrutural do prato.',
            preparationTip: 'Adicione na mesma etapa indicada no modo de preparo.',
          },
          {
            name: 'Base neutra compatível (aveia, batata-doce ou azeite suave)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Textura macia e sabor equilibrado.',
            preparationTip: 'Incorpore gradualmente ajustando o tempero.',
          },
          {
            name: 'Omitir o item e finalizar com ervas frescas e azeite',
            ratio: 'A gosto',
            textureImpact: 'Preserva o preparo principal com aroma fresco.',
            preparationTip: 'Ajuste o sal e as ervas ao final.',
          },
        ];

        return {
          targetIngredient: resolvedTarget,
          foundInRecipe: true,
          options: genericOpts,
          nanoAdvice: `Analisei "${context}": você pode substituir "${resolvedTarget}" na proporção 1:1 sem perder o ponto da receita.`,
          spokenSummary: formatSummary(resolvedTarget, genericOpts),
        };
      };

      if (DATA_SOURCE === 'mock') {
        await new Promise((r) => setTimeout(r, 600));
        return buildLocalFallback();
      }

      try {
        return await httpApiRequest<SubstitutionResponse>('/ai/substitute', {
          method: 'POST',
          body: JSON.stringify({
            targetIngredient: payload.targetIngredient,
            reason: payload.reason || 'adaptação na receita',
            recipeContext: payload.recipeContext || 'receita atual',
            recipeIngredients: payload.recipeIngredients,
            allowFallback: payload.allowFallback ?? true,
          }),
        });
      } catch (err) {
        console.warn('⚠️ Fallback offline acionado em api.ai.substituteIngredient:', err);
        return buildLocalFallback();
      }
    },
  },

  // 7. Histórico & Meus Pratos
  history: {
    list: async (): Promise<{ items: HistoryItem[]; total: number }> => {
      if (DATA_SOURCE === 'mock') return { items: [...mockHistoryItems], total: mockHistoryItems.length };
      return httpApiRequest<{ items: HistoryItem[]; total: number }>('/history');
    },

    getStats: async (): Promise<HistoryStats> => {
      if (DATA_SOURCE === 'mock') {
        return {
          totalCooked: mockHistoryItems.length,
          cookedThisMonth: mockHistoryItems.length,
          topTags: [
            { tag: 'Sem Glúten', count: 4 },
            { tag: 'Zero Lactose', count: 3 },
          ],
          recentPhotos: mockHistoryItems
            .filter((i) => i.cookedImageUrl)
            .map((i) => ({ id: i.id, recipeTitle: i.recipeTitle, photoUrl: i.cookedImageUrl!, cookedAt: i.cookedAt })),
        };
      }
      return httpApiRequest<HistoryStats>('/history/stats');
    },

    recordCooking: async (data: {
      recipeId: string;
      notes?: string;
      timeSpentMinutes?: number;
      cookedImageUrl?: string;
      usedHandsFree?: boolean;
    }): Promise<{
      historyItem: HistoryItem;
      gamification?: {
        recipeId: string;
        completedRecipesCount: number;
        pointsEarned?: number;
        totalPoints?: number;
        level?: number;
        levelTitle?: string;
        newAchievementsUnlocked?: { id: string; title: string; points?: number }[];
        nanoFeedbackMessage?: string;
      };
    }> => {
      if (DATA_SOURCE === 'mock' || tokenStorage.isGuest() || !tokenStorage.getToken()) {
        const recipe = adaptedMockRecipes.find((r) => r.id === data.recipeId) || adaptedMockRecipes[0];
        const historyItem: HistoryItem = {
          id: `hist_${Date.now()}`,
          recipeId: data.recipeId,
          recipeTitle: recipe.title,
          recipeImageUrl: recipe.imageUrl,
          cookedImageUrl: data.cookedImageUrl,
          notes: data.notes,
          timeSpentMinutes: data.timeSpentMinutes,
          usedHandsFree: Boolean(data.usedHandsFree),
          tags: recipe.tags,
          cookedAt: new Date().toISOString(),
        };
        mockHistoryItems.unshift(historyItem);
        if (data.usedHandsFree) mockHandsFreeBonusPoints += 20;

        const newlyUnlocked: { id: string; title: string; points?: number }[] = [];
        const unlock = (id: string) => {
          if (!mockUnlockedAchievementIds.has(id)) {
            mockUnlockedAchievementIds.add(id);
            const found = MOCK_ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
            if (found) newlyUnlocked.push({ id: found.id, title: found.title, points: found.points });
          }
        };

        if (mockHistoryItems.length >= 1) unlock('FIRST_DISH');
        if (data.usedHandsFree) unlock('HANDS_FREE_MASTER');
        if ((recipe.tags || []).some((t) => /gluten|glúten|lactose|vegan/i.test(t))) {
          unlock('INCLUSIVE_CHEF');
        }
        if ((recipe.estimatedTimeMinutes ?? 30) <= 20) unlock('SPEEDY_CHEF');
        if (mockHistoryItems.length >= 5) unlock('MASTER_CHEF');

        const summary = computeMockGamificationSummary();
        const pointsEarned =
          50 +
          (data.usedHandsFree ? 20 : 0) +
          newlyUnlocked.reduce((sum, a) => sum + (a.points || 0), 0);

        return {
          historyItem,
          gamification: {
            recipeId: data.recipeId,
            completedRecipesCount: summary.completedRecipesCount,
            pointsEarned,
            totalPoints: summary.points,
            level: summary.level,
            levelTitle: summary.levelTitle,
            newAchievementsUnlocked: newlyUnlocked,
            nanoFeedbackMessage: `Incrível! Você preparou ${recipe.title}! (+${pointsEarned} pts)`,
          },
        };
      }
      return httpApiRequest('/history', { method: 'POST', body: JSON.stringify(data) });
    },

    delete: async (historyId: string): Promise<void> => {
      if (DATA_SOURCE === 'mock') {
        mockHistoryItems = mockHistoryItems.filter((item) => item.id !== historyId);
        return;
      }
      await httpApiRequest(`/history/${historyId}`, { method: 'DELETE' });
    },
  },

  // 8. Gamificação & Conquistas
  gamification: {
    getAchievements: async (): Promise<AchievementsResponse> => {
      return httpApiRequest<AchievementsResponse>('/gamification/achievements');
    },
  },

  // 9. Avaliações (Reviews)
  reviews: {
    getSummary: async (recipeId: string): Promise<ReviewsSummary> => {
      if (DATA_SOURCE === 'mock') {
        return {
          recipeId,
          averageRating: 4.9,
          totalReviews: 14,
          starsBreakdown: { 5: 12, 4: 2, 3: 0, 2: 0, 1: 0 },
          topInclusiveTags: [
            { tag: 'zero-lactose', label: '100% Sem Lactose', count: 12 },
            { tag: 'textura-macia', label: 'Textura Macia e Suave', count: 9 },
            { tag: 'facil-iniciante', label: 'Fácil para Iniciantes', count: 7 },
          ],
          reviews: [
            {
              id: 'r1',
              recipeId,
              userId: 'u_1',
              userDisplayName: 'Juliana Mendes',
              rating: 5,
              comment: 'Receita maravilhosa! A textura ficou super aveludada, sem nenhum grumo desagradável.',
              inclusiveTags: ['zero-lactose', 'textura-macia'],
              createdAt: '2026-08-22T14:00:00Z',
            },
          ],
        };
      }
      return httpApiRequest<ReviewsSummary>(`/recipes/${recipeId}/reviews`);
    },

    getMyReview: async (recipeId: string): Promise<Review | null> => {
      if (DATA_SOURCE === 'mock') return null;
      try {
        return await httpApiRequest<Review>(`/recipes/${recipeId}/reviews/me`);
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.status === 404) return null;
        return null;
      }
    },

    create: async (recipeId: string, data: { rating: number; comment?: string; inclusiveTags: string[] }): Promise<Review> => {
      if (DATA_SOURCE === 'mock') return {} as Review;
      return httpApiRequest<Review>(`/recipes/${recipeId}/reviews`, { method: 'POST', body: JSON.stringify(data) });
    },

    update: async (
      recipeId: string,
      targetUserId: string,
      data: { rating?: number; comment?: string; inclusiveTags?: string[]; photoUrl?: string }
    ): Promise<Review> => {
      if (DATA_SOURCE === 'mock') return {} as Review;
      return httpApiRequest<Review>(`/recipes/${recipeId}/reviews/${encodeURIComponent(targetUserId)}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    delete: async (recipeId: string, targetUserId?: string): Promise<void> => {
      if (DATA_SOURCE === 'mock') return;
      const qs = targetUserId ? `?userId=${encodeURIComponent(targetUserId)}` : '';
      await httpApiRequest(`/recipes/${recipeId}/reviews${qs}`, { method: 'DELETE' });
    },
  },

  // 10. Pagamentos & Assinatura
  payments: {
    getPlans: async (): Promise<{ plans: SubscriptionPlan[] }> => {
      if (DATA_SOURCE === 'mock') {
        return {
          plans: [
            {
              id: 'tempera-chef-monthly',
              name: 'Tempera Chef Mensal',
              period: 'monthly',
              priceBrl: 9.9,
              description: 'Acesso completo e ilimitado à IA e sem anúncios.',
              features: ['Gerações de IA Ilimitadas', 'Zero anúncios em todo o aplicativo', 'Planejador Semanal de Cardápios com IA', 'Suporte Prioritário'],
              durationDays: 30,
            },
            {
              id: 'tempera-chef-annual',
              name: 'Tempera Chef Anual',
              period: 'annual',
              priceBrl: 79.9,
              description: 'Melhor custo-benefício (33% de desconto) para o ano inteiro.',
              features: ['Economia de 33%', 'Todas as funções Pro ilimitadas', 'Acesso antecipado a novos recursos'],
              durationDays: 365,
            },
          ],
        };
      }
      return httpApiRequest<{ plans: SubscriptionPlan[] }>('/payments/plans');
    },

    getSubscriptionStatus: async (): Promise<SubscriptionStatus> => {
      if (DATA_SOURCE === 'mock') {
        return {
          tier: 'FREE',
          isActive: false,
          planId: null,
          aiQuotaLimit: 3,
          aiQuotaUsed: 1,
          aiQuotaRemaining: 2,
          rewardedAdBonusToday: 0,
          expiresAt: null,
          hasCpfCnpj: false,
          paymentProvider: 'mock',
          sandboxMode: true,
        };
      }
      const raw = await httpApiRequest<any>('/payments/subscription-status');
      const dailyLimit = raw?.aiQuota?.dailyLimit ?? raw?.aiQuotaLimit ?? 3;
      const bonus = raw?.aiQuota?.rewardedAdBonusToday ?? raw?.rewardedAdBonusToday ?? 0;
      const totalLimit = dailyLimit + bonus;
      const used = raw?.aiQuota?.usedToday ?? raw?.aiQuotaUsed ?? 0;
      const tier = raw?.tier || 'FREE';
      const isPremium = tier !== 'FREE' && Boolean(raw?.active ?? raw?.isActive ?? true);
      return {
        tier,
        isActive: isPremium,
        planId: raw?.planId ?? null,
        aiQuotaLimit: totalLimit,
        aiQuotaUsed: used,
        aiQuotaRemaining: raw?.aiQuotaRemaining ?? Math.max(0, totalLimit - used),
        rewardedAdBonusToday: bonus,
        expiresAt: raw?.expiresAt ?? null,
        hasCpfCnpj: Boolean(raw?.hasCpfCnpj),
        paymentProvider: raw?.paymentProvider,
        sandboxMode: raw?.sandboxMode,
      };
    },

    createPix: async (planId: string, cpfCnpj?: string): Promise<PixChargeResponse> => {
      const cleanCpf = cpfCnpj?.replace(/\D/g, '');
      if (DATA_SOURCE === 'mock') {
        const mockPayload =
          '00020126580014br.gov.bcb.pix0136tempera-tcc-pix-mock-key52040000530398654049.905802BR5915Tempera Culinaria6009Sao Paulo62070503***6304E8A2';
        const mockBase64 =
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        return {
          paymentId: `pix_mock_${Date.now()}`,
          planId,
          status: 'pending',
          qrCodeBase64: mockBase64,
          qrCodePayload: mockPayload,
          pixQrCodeBase64: mockBase64,
          pixCopiaECola: mockPayload,
          invoiceUrl: null,
          provider: 'mock',
          sandboxMode: true,
          amountBrl: planId.includes('annual') ? 79.9 : 9.9,
          expiresAt: new Date(Date.now() + 900 * 1000).toISOString(),
          expiresInSeconds: 900,
        };
      }
      const raw = await httpApiRequest<any>('/payments/create-pix', {
        method: 'POST',
        body: JSON.stringify({
          planId,
          ...(cleanCpf ? { cpfCnpj: cleanCpf } : {}),
        }),
      });
      const expiresAtMs = raw?.expiresAt ? new Date(raw.expiresAt).getTime() : Date.now() + 900 * 1000;
      const expiresInSeconds = Math.max(0, Math.round((expiresAtMs - Date.now()) / 1000));
      const qrBase64 = raw?.pixQrCodeBase64 || raw?.qrCodeBase64 || '';
      const payload = raw?.pixCopiaECola || raw?.qrCodePayload || '';
      return {
        paymentId: raw.paymentId,
        planId: raw.planId ?? planId,
        status: raw.status || 'pending',
        qrCodeBase64: qrBase64,
        qrCodePayload: payload,
        pixQrCodeBase64: qrBase64,
        pixCopiaECola: payload,
        invoiceUrl: raw?.invoiceUrl ?? null,
        provider: raw?.provider,
        sandboxMode: Boolean(raw?.sandboxMode),
        amountBrl: raw.amountBrl,
        expiresAt: raw.expiresAt,
        expiresInSeconds: Number.isFinite(raw?.expiresInSeconds) ? raw.expiresInSeconds : expiresInSeconds,
      };
    },

    getPaymentStatus: async (paymentId: string): Promise<import('../types/api').PaymentStatusResponse> => {
      if (DATA_SOURCE === 'mock') {
        return { paymentId, status: 'pending', provider: 'mock' };
      }
      return httpApiRequest(`/payments/${encodeURIComponent(paymentId)}/status`);
    },

    mockApprove: async (paymentId: string): Promise<{ success: boolean; message: string }> => {
      if (DATA_SOURCE === 'mock') return { success: true, message: 'Assinatura ativada com sucesso!' };
      return httpApiRequest('/payments/mock/approve', { method: 'POST', body: JSON.stringify({ paymentId }) });
    },

    rewardedAdUnlock: async (): Promise<{ success: boolean; bonusRemaining: number; bonusCount?: number; message?: string }> => {
      if (DATA_SOURCE === 'mock') return { success: true, bonusRemaining: 1, bonusCount: 1 };
      const raw = await httpApiRequest<any>('/payments/rewarded-ad-unlock', { method: 'POST' });
      return {
        success: true,
        bonusRemaining: raw?.newRemainingToday ?? raw?.bonusRemaining ?? 1,
        bonusCount: raw?.bonusCount,
        message: raw?.message,
      };
    },
  },

  // 11. Mídia (Upload de Imagens e Vídeos de Receitas / Passos)
  media: {
    upload: async (
      formData: FormData,
      folder: 'recipes' | 'steps' | 'avatars' | 'general' = 'recipes'
    ): Promise<{
      url: string;
      filename: string;
      contentType: string;
      sizeBytes: number;
      folder: string;
    }> => {
      if (DATA_SOURCE === 'mock') {
        return {
          url:
            folder === 'steps'
              ? 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
              : 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
          filename: `mock-${Date.now()}`,
          contentType: folder === 'steps' ? 'video/mp4' : 'image/webp',
          sizeBytes: 1024,
          folder,
        };
      }

      return httpUploadRequest<{
        url: string;
        filename: string;
        contentType: string;
        sizeBytes: number;
        folder: string;
      }>(
        `/media/upload?folder=${encodeURIComponent(folder)}`,
        formData,
        'Não foi possível enviar o arquivo agora. Tente novamente.',
        30000
      );
    },
  },
};

export default api;
