import { tokenStorage } from './tokenStorage';
import { sanitizeErrorMessage } from '../utils/friendlyError';
import type {
  Recipe,
  UserProfile,
  WeeklyPlan,
  ShoppingListSummary,
  ShoppingItem,
  ShoppingCategory,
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
  PaymentSubscriptionData,
  PaymentStatusResponse,
  SystemMetrics,
  HostServerMetrics,
  RouteUsageStat,
  TrafficTimelinePoint,
  UserRole,
  SavedAiRecipe,
  MatchedRecipe,
  CreatedRecipeResponse,
  UserLgpdConsent,
  UpdateLgpdConsentPayload,
  UpdateLgpdConsentResponse,
  LgpdDataExportPayload,
  LgpdDataExportResponse,
  DeleteAccountResponse,
} from '../types/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api';

let refreshRequest: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (tokenStorage.isGuest()) return null;
  const refreshToken = tokenStorage.getRefreshToken();
  if (refreshRequest) return refreshRequest;

  refreshRequest = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
      if (!response.ok) return null;

      const data = (await response.json()) as { idToken?: string; refreshToken?: string };
      if (!data.idToken) return null;

      tokenStorage.setToken(data.idToken);
      if (data.refreshToken) tokenStorage.setRefreshToken(data.refreshToken);
      return data.idToken;
    } catch {
      return null;
    } finally {
      refreshRequest = null;
    }
  })();

  return refreshRequest;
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

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = tokenStorage.getToken();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedEndpoint}`;

  try {
    const sendRequest = (accessToken: string | null) => fetch(url, {
      ...options,
      credentials: 'include',
      headers: {
        ...headers,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });

    let response = await sendRequest(token);
    if (
      response.status === 401 &&
      normalizedEndpoint !== '/auth/refresh' &&
      normalizedEndpoint !== '/auth/login' &&
      normalizedEndpoint !== '/auth/register' &&
      normalizedEndpoint !== '/auth/logout'
    ) {
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken) response = await sendRequest(refreshedToken);
    }

    if (response.status === 204) {
      return null as T;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) {
        tokenStorage.removeToken();
      }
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
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const message = isOffline
      ? 'Você está sem conexão com a internet. Verifique sua conexão e tente novamente.'
      : 'Não foi possível conectar no momento. Verifique sua conexão com a internet e tente novamente.';
    throw new ApiError(
      message,
      0,
      isOffline ? 'OFFLINE_ERROR' : 'NETWORK_ERROR'
    );
  }
}

interface RawAdminMetrics {
  timestamp?: string;
  uptimeSeconds?: number;
  memoryUsage?: {
    heapUsedMb?: number;
    heapTotalMb?: number;
    rssMb?: number;
  };
  security?: {
    totalBlocked?: number;
    byReason?: Record<string, number>;
  };
  http?: {
    totalRequests?: number;
    status2xx?: number;
    status3xx?: number;
    status4xx?: number;
    status5xx?: number;
    requestsPerSecond?: number;
    topRoutes?: RouteUsageStat[];
    timeline?: TrafficTimelinePoint[];
    latencyMs?: {
      p50?: number;
      p95?: number;
      p99?: number;
    };
  };
  users?: {
    activeLast5m?: number;
  };
  ai?: {
    totalOperations?: number;
    successRatePercent?: number;
    avgDurationMs?: number;
  };
  server?: HostServerMetrics | SystemMetrics['server'];
  host?: HostServerMetrics;
  httpLatencyPercentilesMs?: SystemMetrics['httpLatencyPercentilesMs'];
  aiEngine?: SystemMetrics['aiEngine'];
}

function isHostServerMetrics(value: unknown): value is HostServerMetrics {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'cpu' in value &&
      'memory' in value
  );
}

function mapRawAdminMetrics(raw: RawAdminMetrics): SystemMetrics {
  if (raw && (raw.memoryUsage || raw.http)) {
    const hostMetrics = isHostServerMetrics(raw.server)
      ? raw.server
      : isHostServerMetrics(raw.host)
        ? raw.host
        : undefined;

    return {
      timestamp: raw.timestamp,
      server: {
        uptimeSeconds: raw.uptimeSeconds || 0,
        nodeEnv: process.env.NODE_ENV || 'development',
        heapUsedMB: raw.memoryUsage?.heapUsedMb || 0,
        heapTotalMB: raw.memoryUsage?.heapTotalMb || 0,
        rssMB: raw.memoryUsage?.rssMb || 0,
      },
      host: hostMetrics,
      traffic: {
        totalRequests: raw.http?.totalRequests || 0,
        status2xx: raw.http?.status2xx || 0,
        status3xx: raw.http?.status3xx || 0,
        status4xx: raw.http?.status4xx || 0,
        status5xx: raw.http?.status5xx || 0,
        requestsPerSecond: raw.http?.requestsPerSecond || 0,
        activeUsers5m: raw.users?.activeLast5m || 0,
        topRoutes: raw.http?.topRoutes || [],
        timeline: raw.http?.timeline || [],
      },
      security: {
        blockedIpCount: raw.security?.byReason?.['rate_limit_exceeded'] || 0,
        rateLimitHits: raw.security?.byReason?.['rate_limit_exceeded'] || 0,
        suspiciousRequestsBlocked: raw.security?.totalBlocked || 0,
      },
      httpLatencyPercentilesMs: {
        p50: raw.http?.latencyMs?.p50 || 0,
        p95: raw.http?.latencyMs?.p95 || 0,
        p99: raw.http?.latencyMs?.p99 || 0,
      },
      aiEngine: {
        totalCalls: raw.ai?.totalOperations || 0,
        successRate: raw.ai?.successRatePercent || 100,
        averageResponseTimeMs: raw.ai?.avgDurationMs || 0,
      },
    };
  }
  return raw as unknown as SystemMetrics;
}

export const api = {
  // =====================
  // 1. HEALTH & CONEXÃO
  // =====================
  health: {
    check: async (): Promise<{ status: string }> => {
      return request<{ status: string }>('/health');
    },
  },

  // =====================
  // 2. AUTENTICAÇÃO
  // =====================
  auth: {
    login: async (credentials: { email: string; password: string }): Promise<{
      user: UserProfile;
      customToken?: string;
      idToken?: string;
      refreshToken?: string;
    }> => {
      const res = await request<{
        user: UserProfile;
        customToken?: string;
        idToken?: string;
        refreshToken?: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      // Se idToken ou customToken vier, salva
      const token = res.idToken || res.customToken;
      if (token) tokenStorage.setToken(token);
      if (res.refreshToken) tokenStorage.setRefreshToken(res.refreshToken);
      if (res.user) tokenStorage.setUser(res.user);

      return res;
    },

    register: async (data: {
      email: string;
      password: string;
      displayName?: string;
      birthDate?: string;
      culinaryLiteracyLevel?: string;
      diseases?: string[];
      diets?: string[];
      dietaryRestrictions?: string[];
      textureAversions?: string[];
      lgpdConsent?: {
        termsAccepted: boolean;
        privacyAccepted: boolean;
        sensitiveHealthDataConsent?: boolean;
        aiPersonalizationConsent?: boolean;
        termsVersion?: string;
      };
    }): Promise<{
      user: UserProfile;
      customToken?: string;
      idToken?: string;
      refreshToken?: string;
    }> => {
      const res = await request<{
        user: UserProfile;
        customToken?: string;
        idToken?: string;
        refreshToken?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      const token = res.idToken || res.customToken;
      if (token) tokenStorage.setToken(token);
      if (res.refreshToken) tokenStorage.setRefreshToken(res.refreshToken);
      if (res.user) tokenStorage.setUser(res.user);

      return res;
    },

    googleAuth: async (data?: {
      oauthCompletionToken?: string;
      firebaseIdToken?: string;
      refreshToken?: string;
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
    }): Promise<{
      user: UserProfile;
      customToken?: string;
      idToken?: string;
      refreshToken?: string;
    }> => {
      const res = await request<{
        user: UserProfile;
        customToken?: string;
        idToken?: string;
        refreshToken?: string;
      }>('/auth/google', {
        method: 'POST',
        body: JSON.stringify(data || {}),
      });

      const token = res.idToken || res.customToken;
      if (token) tokenStorage.setToken(token);
      if (res.refreshToken) tokenStorage.setRefreshToken(res.refreshToken);
      if (res.user) tokenStorage.setUser(res.user);

      return res;
    },

    startGoogleOAuth: async (params?: {
      platform?: 'web' | 'mobile';
      appReturnUri?: string;
      origin?: string;
    }): Promise<{ state: string; authUrl: string; redirectUri: string }> => {
      return request('/auth/google/oauth/start', {
        method: 'POST',
        body: JSON.stringify(params || { platform: 'web' }),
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
      return request(`/auth/google/oauth/session/${encodeURIComponent(state)}`);
    },

    getMe: async (): Promise<UserProfile> => {
      const user = await request<UserProfile>('/auth/me');
      tokenStorage.setUser(user);
      return user;
    },

    updateMe: async (data: Partial<UserProfile>): Promise<UserProfile> => {
      const user = await request<UserProfile>('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      tokenStorage.setUser(user);
      return user;
    },

    logout: async (): Promise<void> => {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          credentials: 'include',
        });
      } catch {
        // Limpa estado local mesmo em falha de rede
      } finally {
        tokenStorage.removeToken();
      }
    },

    uploadAvatar: async (file: File): Promise<{ user: UserProfile; photoURL: string }> => {
      const formData = new FormData();
      formData.append('file', file);
      const data = await request<{ user: UserProfile; photoURL: string }>('/auth/avatar', {
        method: 'POST',
        body: formData,
      });
      if (data.user) tokenStorage.setUser(data.user);
      return data;
    },

    removeAvatar: async (): Promise<{ user: UserProfile; message: string }> => {
      const res = await request<{ user: UserProfile; message: string }>('/auth/avatar', {
        method: 'DELETE',
      });
      if (res.user) tokenStorage.setUser(res.user);
      return res;
    },

    exportData: async (): Promise<LgpdDataExportPayload> => {
      const res = await request<LgpdDataExportResponse>('/auth/me/export');
      return res.data;
    },

    getConsent: async (): Promise<UserLgpdConsent> => {
      return request<UserLgpdConsent>('/auth/me/consent');
    },

    updateConsent: async (payload: UpdateLgpdConsentPayload): Promise<UpdateLgpdConsentResponse> => {
      const res = await request<UpdateLgpdConsentResponse>('/auth/me/consent', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (res.profile) tokenStorage.setUser(res.profile);
      return res;
    },

    deleteAccount: async (): Promise<DeleteAccountResponse> => {
      const res = await request<DeleteAccountResponse>('/auth/me', {
        method: 'DELETE',
      });
      tokenStorage.removeToken();
      return res;
    },
  },

  // =====================
  // 3. RECEITAS
  // =====================
  recipes: {
    list: async (params?: {
      search?: string;
      tags?: string;
      difficulty?: string;
      limit?: number;
      cursor?: string;
    }): Promise<{ items: Recipe[]; nextCursor?: string | null }> => {
      const query = new URLSearchParams();
      if (params?.search?.trim()) query.set('search', params.search.trim());
      if (params?.tags?.trim()) query.set('tags', params.tags.trim());
      if (params?.difficulty?.trim()) query.set('difficulty', params.difficulty.trim());
      if (typeof params?.limit === 'number' && !Number.isNaN(params.limit)) query.set('limit', String(params.limit));
      if (params?.cursor?.trim()) query.set('cursor', params.cursor.trim());

      const qs = query.toString();
      return request<{ items: Recipe[]; nextCursor?: string | null }>(
        `/recipes${qs ? `?${qs}` : ''}`
      );
    },

    getForYou: async (clientHour?: number): Promise<{
      timePeriod: string;
      timeLabel: string;
      items: Recipe[];
    }> => {
      const hour = typeof clientHour === 'number' && !Number.isNaN(clientHour) ? clientHour : new Date().getHours();
      return request<{ timePeriod: string; timeLabel: string; items: Recipe[] }>(
        `/recipes/for-you?clientHour=${encodeURIComponent(hour)}`
      );
    },

    listMine: async (): Promise<{ items: Recipe[] }> => {
      return request<{ items: Recipe[] }>('/recipes/mine');
    },

    matchByIngredients: async (
      ingredients: string[],
      limit: number = 10
    ): Promise<{
      matchedFromDatabase: true;
      searchedIngredients: string[];
      items: MatchedRecipe[];
    }> => {
      return request('/recipes/match-ingredients', {
        method: 'POST',
        body: JSON.stringify({ ingredients, limit }),
      });
    },

    getById: async (id: string): Promise<Recipe> => {
      return request<Recipe>(`/recipes/${encodeURIComponent(id)}`);
    },

    getNextStep: async (id: string, currentStep: number): Promise<{
      finished: boolean;
      step?: {
        order: number;
        instruction: string;
        estimatedTimeMinutes?: number;
        videoUrl?: string | null;
      } | null;
      totalSteps: number;
    }> => {
      return request(`/recipes/${encodeURIComponent(id)}/next-step?currentStep=${encodeURIComponent(currentStep)}`);
    },

    create: async (data: Partial<Recipe>): Promise<CreatedRecipeResponse> => {
      return request<CreatedRecipeResponse>('/recipes', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: async (id: string, data: Partial<Recipe>): Promise<Recipe> => {
      return request<Recipe>(`/recipes/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    },

    delete: async (id: string): Promise<void> => {
      return request<void>(`/recipes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
  },

  // =====================
  // 4. AVALIAÇÕES (REVIEWS)
  // =====================
  reviews: {
    getSummary: async (recipeId: string): Promise<ReviewsSummary> => {
      return request<ReviewsSummary>(`/recipes/${recipeId}/reviews`);
    },

    getMyReview: async (recipeId: string): Promise<Review> => {
      return request<Review>(`/recipes/${recipeId}/reviews/me`);
    },

    createOrUpdate: async (
      recipeId: string,
      data: {
        rating: number;
        comment?: string;
        inclusiveTags?: string[];
        photoUrl?: string;
      }
    ): Promise<Review> => {
      return request<Review>(`/recipes/${recipeId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: async (
      recipeId: string,
      targetUserId: string,
      data: {
        rating?: number;
        comment?: string;
        inclusiveTags?: string[];
        photoUrl?: string;
      }
    ): Promise<Review> => {
      return request<Review>(`/recipes/${recipeId}/reviews/${encodeURIComponent(targetUserId)}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    delete: async (recipeId: string, targetUserId?: string): Promise<void> => {
      const qs = targetUserId ? `?userId=${encodeURIComponent(targetUserId)}` : '';
      return request<void>(`/recipes/${recipeId}/reviews${qs}`, {
        method: 'DELETE',
      });
    },
  },

  // =====================
  // 5. FAVORITOS
  // =====================
  favorites: {
    list: async (): Promise<{ total: number; items: Recipe[] }> => {
      return request<{ total: number; items: Recipe[] }>('/recipes/favorites');
    },

    toggle: async (recipeId: string): Promise<{
      recipeId: string;
      isFavorite: boolean;
      message: string;
    }> => {
      return request(`/recipes/favorites/${recipeId}`, {
        method: 'POST',
      });
    },

    getStatus: async (recipeId: string): Promise<{ recipeId: string; isFavorite: boolean }> => {
      return request(`/recipes/favorites/${recipeId}/status`);
    },
  },

  // =====================
  // 6. PLANEJADOR SEMANAL
  // =====================
  mealPlanner: {
    getWeeklyPlan: async (): Promise<WeeklyPlan> => {
      return request<WeeklyPlan>('/meal-planner');
    },

    setSlot: async (data: {
      dayOfWeek: DayOfWeek;
      slot: MealSlot;
      recipeId?: string;
      customTitle?: string;
      notes?: string;
    }): Promise<WeeklyPlan> => {
      return request<WeeklyPlan>('/meal-planner/slot', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    removeSlot: async (data: {
      dayOfWeek: DayOfWeek;
      slot: MealSlot;
    }): Promise<WeeklyPlan> => {
      return request<WeeklyPlan>('/meal-planner/slot', {
        method: 'DELETE',
        body: JSON.stringify(data),
      });
    },

    generateAiPlan: async (): Promise<WeeklyPlan> => {
      return request<WeeklyPlan>('/meal-planner/generate-ai-plan', {
        method: 'POST',
      });
    },

    exportToShoppingList: async (): Promise<{
      addedItemsCount: number;
      recipesCount: number;
    }> => {
      return request('/meal-planner/to-shopping-list', {
        method: 'POST',
      });
    },
  },

  // =====================
  // 7. LISTA DE COMPRAS
  // =====================
  shoppingList: {
    getSummary: async (): Promise<ShoppingListSummary> => {
      return request<ShoppingListSummary>('/shopping-list');
    },

    addItem: async (item: {
      name: string;
      quantity: string;
      category?: ShoppingCategory;
    }): Promise<ShoppingItem> => {
      return request<ShoppingItem>('/shopping-list', {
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
      return request('/shopping-list/add-recipe', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    updateItem: async (
      id: string,
      updates: Partial<{
        name: string;
        quantity: string;
        category: ShoppingCategory;
        checked: boolean;
      }>
    ): Promise<ShoppingItem> => {
      return request<ShoppingItem>(`/shopping-list/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    },

    deleteItem: async (id: string): Promise<void> => {
      return request<void>(`/shopping-list/${id}`, {
        method: 'DELETE',
      });
    },

    clearChecked: async (): Promise<{ deletedCount: number }> => {
      return request<{ deletedCount: number }>('/shopping-list/clear-checked', {
        method: 'DELETE',
      });
    },

    clearAll: async (): Promise<{ deletedCount: number }> => {
      return request<{ deletedCount: number }>('/shopping-list/clear-all', {
        method: 'DELETE',
      });
    },
  },

  // =====================
  // 8. INTELIGÊNCIA ARTIFICIAL
  // =====================
  ai: {
    generateFromFridge: async (data: {
      ingredients: string[];
      mealType?: string;
      maxTimeMinutes?: number;
    }): Promise<SavedAiRecipe> => {
      return request<SavedAiRecipe>('/ai/generate-from-fridge', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    getHistory: async (): Promise<{ items: SavedAiRecipe[] }> => {
      return request<{ items: SavedAiRecipe[] }>('/ai/history');
    },

    getRecipe: async (id: string): Promise<SavedAiRecipe> => {
      return request<SavedAiRecipe>(`/ai/history/${id}`);
    },

    refineRecipe: async (id: string, instruction: string): Promise<SavedAiRecipe> => {
      return request<SavedAiRecipe>(`/ai/history/${id}/refine`, {
        method: 'POST',
        body: JSON.stringify({ instruction, allowFallback: true }),
      });
    },

    deleteRecipe: async (id: string): Promise<{ success: boolean }> => {
      return request<{ success: boolean }>(`/ai/history/${id}`, {
        method: 'DELETE',
      });
    },

    substitute: async (data: {
      targetIngredient: string;
      reason?: string;
      recipeContext?: string;
    }): Promise<{
      targetIngredient: string;
      options: {
        name: string;
        ratio: string;
        textureImpact: string;
        preparationTip: string;
      }[];
      nanoAdvice?: string;
    }> => {
      return request('/ai/substitute', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    nanoTip: async (topic: string): Promise<{
      topic: string;
      tip: string;
      safetyWarning?: string | null;
    }> => {
      return request('/ai/nano-tip', {
        method: 'POST',
        body: JSON.stringify({ topic }),
      });
    },
  },

  // =====================
  // 9. HISTÓRICO & MEUS PRATOS
  // =====================
  history: {
    list: async (limit = 20): Promise<{ items: HistoryItem[]; total: number }> => {
      return request<{ items: HistoryItem[]; total: number }>(`/history?limit=${limit}`);
    },

    getStats: async (): Promise<HistoryStats> => {
      return request<HistoryStats>('/history/stats');
    },

    recordCooking: async (data: {
      recipeId: string;
      cookedImageUrl?: string;
      notes?: string;
      timeSpentMinutes?: number;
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
        newAchievementsUnlocked?: { id: string; title: string; icon?: string; points?: number }[];
        totalAchievementsUnlocked?: number;
        nanoFeedbackMessage?: string;
      };
    }> => {
      return request('/history', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    delete: async (id: string): Promise<void> => {
      return request<void>(`/history/${id}`, {
        method: 'DELETE',
      });
    },
  },

  // =====================
  // 10. GAMIFICAÇÃO & CONQUISTAS
  // =====================
  gamification: {
    getAchievements: async (): Promise<AchievementsResponse> => {
      return request<AchievementsResponse>('/gamification/achievements');
    },

    completeRecipe: async (
      recipeId: string,
      data?: { usedHandsFree?: boolean; notes?: string }
    ): Promise<{
      recipeId: string;
      completedRecipesCount: number;
      pointsEarned?: number;
      totalPoints?: number;
      level?: number;
      levelTitle?: string;
      newAchievementsUnlocked: { id: string; title: string; icon?: string; points?: number }[];
      totalAchievementsUnlocked: number;
      nanoFeedbackMessage: string;
    }> => {
      return request(`/gamification/recipes/${recipeId}/complete`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      });
    },
  },

  // =====================
  // 11. PAGAMENTOS & ASSINATURA
  // =====================
  payments: {
    getPlans: async (): Promise<{ plans: SubscriptionPlan[] }> => {
      return request<{ plans: SubscriptionPlan[] }>('/payments/plans');
    },

    getSubscriptionStatus: async (): Promise<SubscriptionStatus> => {
      const raw = await request<PaymentSubscriptionData>('/payments/subscription-status');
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

    createPix: async (
      planId: 'tempera-chef-monthly' | 'tempera-chef-annual',
      cpfCnpj?: string
    ): Promise<PixChargeResponse> => {
      const cleanCpf = cpfCnpj?.replace(/\D/g, '');
      const raw = await request<Partial<PixChargeResponse>>('/payments/create-pix', {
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
        paymentId: raw.paymentId || '',
        planId: raw.planId ?? planId,
        status: raw.status || 'pending',
        qrCodeBase64: qrBase64,
        qrCodePayload: payload,
        pixQrCodeBase64: qrBase64,
        pixCopiaECola: payload,
        invoiceUrl: raw?.invoiceUrl ?? null,
        provider: raw?.provider,
        sandboxMode: Boolean(raw?.sandboxMode),
        amountBrl: raw.amountBrl ?? 0,
        expiresAt: raw.expiresAt,
        expiresInSeconds:
          typeof raw?.expiresInSeconds === 'number' && Number.isFinite(raw.expiresInSeconds)
            ? raw.expiresInSeconds
            : expiresInSeconds,
      };
    },

    getPaymentStatus: async (paymentId: string): Promise<PaymentStatusResponse> => {
      return request<PaymentStatusResponse>(`/payments/${encodeURIComponent(paymentId)}/status`);
    },

    rewardedAdUnlock: async (): Promise<{ success: boolean; bonusRemaining: number }> => {
      const raw = await request<{ newRemainingToday?: number; bonusRemaining?: number }>(
        '/payments/rewarded-ad-unlock',
        {
          method: 'POST',
        }
      );
      return {
        success: true,
        bonusRemaining: raw?.newRemainingToday ?? raw?.bonusRemaining ?? 1,
      };
    },
  },

  // =====================
  // 12. ADMIN & TELEMETRIA
  // =====================
  admin: {
    getUsers: async (): Promise<{ total: number; users: UserProfile[] }> => {
      return request<{ total: number; users: UserProfile[] }>('/admin/users');
    },

    updateUserRole: async (uid: string, role: UserRole): Promise<UserProfile> => {
      return request<UserProfile>(`/admin/users/${uid}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
    },

    getMetrics: async (): Promise<SystemMetrics> => {
      const raw = await request<RawAdminMetrics>('/admin/metrics');
      return mapRawAdminMetrics(raw);
    },

    streamMetrics: async (
      callbacks: {
        onMetrics: (metrics: SystemMetrics) => void;
        onOpen?: () => void;
        onError?: (error: Error) => void;
      },
      signal: AbortSignal
    ): Promise<void> => {
      const connect = (accessToken: string | null) =>
        fetch(`${API_BASE_URL}/admin/metrics/stream`, {
          method: 'GET',
          credentials: 'include',
          signal,
          headers: {
            Accept: 'text/event-stream',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
        });

      let response = await connect(tokenStorage.getToken());
      if (response.status === 401 && !signal.aborted) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          response = await connect(refreshed);
        }
      }

      if (!response.ok) {
        const err = new ApiError(
          response.status === 403
            ? 'Acesso restrito a administradores.'
            : 'Falha ao conectar no stream de métricas.',
          response.status
        );
        callbacks.onError?.(err);
        throw err;
      }

      if (!response.body) {
        const err = new Error('Navegador não suporta streaming de resposta.');
        callbacks.onError?.(err);
        throw err;
      }

      callbacks.onOpen?.();

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (!signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const dataLines = rawEvent
              .split('\n')
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim());
            if (dataLines.length === 0) continue;

            try {
              const parsed = JSON.parse(dataLines.join('\n')) as RawAdminMetrics;
              callbacks.onMetrics(mapRawAdminMetrics(parsed));
            } catch {
              // Ignora frame malformado pontual
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    },
  },

  // =====================
  // 13. MÍDIA & UPLOAD
  // =====================
  media: {
    upload: async (
      file: File | Blob,
      folder: 'recipes' | 'steps' | 'dishes' | 'avatars' | 'general' = 'recipes'
    ): Promise<{
      url: string;
      filename: string;
      contentType: string;
      sizeBytes: number;
    }> => {
      const formData = new FormData();
      formData.append('folder', folder);
      formData.append('file', file);

      const token = tokenStorage.getToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      try {
        const res = await fetch(`${API_BASE_URL}/media/upload?folder=${encodeURIComponent(folder)}`, {
          method: 'POST',
          credentials: 'include',
          headers,
          body: formData,
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          const friendlyMessage = sanitizeErrorMessage(
            {
              statusCode: res.status,
              errorCode: errorData.errorCode,
              message: errorData.message,
            },
            'Não foi possível enviar o arquivo agora. Tente novamente.',
            'midia'
          );
          throw new ApiError(friendlyMessage, res.status, errorData.errorCode, errorData.details);
        }

        return res.json();
      } catch (error) {
        if (error instanceof ApiError) {
          throw error;
        }
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        throw new ApiError(
          isOffline
            ? 'Você está sem conexão com a internet. Verifique sua conexão e tente novamente.'
            : 'Não foi possível enviar o arquivo agora. Verifique sua conexão e tente novamente.',
          0,
          isOffline ? 'OFFLINE_ERROR' : 'NETWORK_ERROR'
        );
      }
    },
  },
};

export default api;
