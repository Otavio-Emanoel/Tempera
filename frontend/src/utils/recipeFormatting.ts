import { tokenStorage } from '../services/tokenStorage';
import type { Nutrition, ShoppingItem, UserProfile } from '../types/api';
import {
  autoCategorizeIngredient,
  normalizeIngredientKey,
  sumOrCombineQuantities,
} from './itemCatalog';

export const GUEST_SHOPPING_LIST_KEY = 'tempera_guest_shopping_list_v1';

const CANONICAL_RECIPE_TAGS: Record<string, string> = {
  pratico: 'Prático',
  pratica: 'Prática',
  rapido: 'Rápido',
  rapida: 'Rápida',
  rapidas: 'Rápidas',
  'sem gluten': 'Sem Glúten',
  'zero gluten': 'Sem Glúten',
  'sem lactose': 'Sem Lactose',
  'zero lactose': 'Zero Lactose',
  'cafe da manha': 'Café da Manhã',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  sobremesa: 'Sobremesa',
  vegetariano: 'Vegetariano',
  vegetariana: 'Vegetariana',
  vegano: 'Vegano',
  vegana: 'Vegana',
  proteico: 'Proteico',
  proteica: 'Proteico',
  'low carb': 'Baixo em Carboidratos',
  'baixo carbo': 'Baixo em Carboidratos',
  'baixo carboidrato': 'Baixo em Carboidratos',
  'baixo em carboidrato': 'Baixo em Carboidratos',
  'baixo em carboidratos': 'Baixo em Carboidratos',
  'sem acucar': 'Sem Açúcar',
  'zero acucar': 'Sem Açúcar',
  'baixo sodio': 'Baixo Sódio',
  'low sodium': 'Baixo Sódio',
  'anti inflamatorio': 'Anti-inflamatório',
  antiinflamatorio: 'Anti-inflamatório',
  'omega 3': 'Ômega 3',
  energetico: 'Energético',
  'rico em fibras': 'Rico em Fibras',
  'baixo fodmap': 'Baixo FODMAP',
  'dieta mind': 'Dieta MIND',
  'textura macia': 'Textura Macia',
  'textura suave': 'Textura Suave',
  facil: 'Fácil',
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
  'ia tempera': 'IA Tempera',
  'geladeira inteligente': 'Geladeira Inteligente',
  saudavel: 'Saudável',
  nutritivo: 'Nutritivo',
  nutritiva: 'Nutritiva',
  caseiro: 'Caseiro',
  caseira: 'Caseira',
  fit: 'FIT',
};

const LOWERCASE_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'e', 'com', 'sem', 'para', 'ao', 'a', 'o']);

/**
 * Normaliza uma tag ou termo de busca removendo `#`, acentos e separadores de slug.
 */
export function normalizeTagToken(value?: string | null): string {
  return String(value || '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Formata uma tag de receita para exibição limpa em português (ex.: `#pratico` -> `Prático`).
 */
export function formatRecipeTag(rawTag?: string | null): string {
  const cleaned = String(rawTag || '').trim().replace(/^#+/, '').trim();
  if (!cleaned) return '';

  const token = normalizeTagToken(cleaned);
  if (!token) return '';

  if (CANONICAL_RECIPE_TAGS[token]) {
    return CANONICAL_RECIPE_TAGS[token];
  }

  // Se o texto já possui acentuação ou mistura de maiúsculas/minúsculas (sem slug), preserva limpo
  const looksLikeSlug = /^[-_a-z0-9\s]+$/.test(cleaned) && (cleaned === cleaned.toLowerCase() || /[-_]/.test(cleaned));
  if (!looksLikeSlug) {
    return cleaned;
  }

  return cleaned
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && LOWERCASE_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/**
 * Formata e remove duplicidades de uma lista de tags mantendo a ordem original.
 */
export function formatRecipeTags(tags?: string[] | null): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    const formatted = formatRecipeTag(tag);
    const key = normalizeTagToken(formatted);
    if (!formatted || !key || seen.has(key)) continue;
    seen.add(key);
    result.push(formatted);
  }
  return result;
}

/**
 * Faz o parse de campo de tags separado por vírgula removendo `#` e formatando cada tag.
 */
export function parseRecipeTagsInput(rawInput: string): string[] {
  return formatRecipeTags(rawInput.split(','));
}

const INCLUSIVE_REVIEW_TAG_LABELS: Record<string, string> = {
  LACTOSE_FREE_FRIENDLY: '100% Sem Lactose',
  'zero lactose': '100% Sem Lactose',
  'sem lactose': '100% Sem Lactose',
  GLUTEN_FREE_FRIENDLY: '100% Sem Glúten',
  'sem gluten': '100% Sem Glúten',
  SOFT_EASY_TEXTURE: 'Textura Suave / Macia',
  'textura macia': 'Textura Suave / Macia',
  CRISPY_TEXTURE: 'Textura Crocante',
  'textura crocante': 'Textura Crocante',
  CLEAR_FOR_BEGINNERS: 'Fácil para Iniciantes',
  'facil iniciante': 'Fácil para Iniciantes',
  LOW_SODIUM: 'Baixo Sódio',
  'baixo sodio': 'Baixo Sódio',
  MOTOR_ACCESSIBLE: 'Acessibilidade Motora',
  'acessivel gestos': 'Acessibilidade Motora',
  QUICK_AND_EASY: 'Rápido & Prático',
  'rapido e pratico': 'Rápido & Prático',
};

/**
 * Traduz identificadores técnicos de destaque inclusivo em avaliações para rótulos legíveis.
 */
export function formatInclusiveTagLabel(tag: string): string {
  const cleaned = String(tag || '').trim().replace(/^#+/, '');
  if (!cleaned) return '';
  if (INCLUSIVE_REVIEW_TAG_LABELS[cleaned]) {
    return INCLUSIVE_REVIEW_TAG_LABELS[cleaned];
  }
  const normalized = normalizeTagToken(cleaned);
  if (INCLUSIVE_REVIEW_TAG_LABELS[normalized]) {
    return INCLUSIVE_REVIEW_TAG_LABELS[normalized];
  }
  return formatRecipeTag(cleaned);
}

/**
 * Calcula prévia em tempo real dos pontos de gamificação ao criar uma receita.
 */
export function calculateCreationGamificationPreview(nutrition?: Partial<Nutrition> | null): {
  filledCount: number;
  basePoints: number;
  nutritionPoints: number;
  completeBonus: number;
  totalPoints: number;
  maxPoints: number;
} {
  const fields = [
    nutrition?.calories,
    nutrition?.carbs,
    nutrition?.protein,
    nutrition?.fat,
    nutrition?.fiber,
  ];
  const filledCount = fields.filter((v) => typeof v === 'string' && v.trim().length > 0).length;
  const basePoints = 30;
  const nutritionPoints = filledCount * 5;
  const completeBonus = filledCount === 5 ? 10 : 0;
  return {
    filledCount,
    basePoints,
    nutritionPoints,
    completeBonus,
    totalPoints: basePoints + nutritionPoints + completeBonus,
    maxPoints: 65,
  };
}

/**
 * Verifica se há sessão autenticada compatível com token em memória, cookie/sessionStorage ou legado.
 */
export function isSessionAuthenticated(): boolean {
  const ts = tokenStorage as unknown as {
    isAuthenticated?: () => boolean;
    isGuest: () => boolean;
    getToken: () => string | null;
    getUser: <T>() => T | null;
  };
  if (typeof ts.isAuthenticated === 'function') {
    return ts.isAuthenticated();
  }
  if (ts.isGuest()) return false;
  if (ts.getToken()) return true;
  if (ts.getUser()) return true;
  if (typeof window !== 'undefined') {
    try {
      if (window.sessionStorage.getItem('tempera_user_data')) return true;
    } catch {
      // ignore storage access errors
    }
  }
  return false;
}

/**
 * Recupera o perfil do usuário armazenado na sessão atual.
 */
export function getStoredUser(): UserProfile | null {
  const fromStorage = tokenStorage.getUser<UserProfile>();
  if (fromStorage) return fromStorage;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem('tempera_user_data');
      if (raw) return JSON.parse(raw) as UserProfile;
    } catch {
      // ignore malformed JSON
    }
  }
  return null;
}

/**
 * Salva os ingredientes escalados de uma receita na lista de compras local do visitante.
 */
export function saveRecipeIngredientsToGuestShoppingList(params: {
  recipeId: string;
  recipeTitle: string;
  ingredients: Array<{ name: string; quantity: string }>;
}): { items: ShoppingItem[]; addedCount: number } {
  if (typeof window === 'undefined') {
    return { items: [], addedCount: 0 };
  }

  let currentItems: ShoppingItem[] = [];
  try {
    const raw = window.localStorage.getItem(GUEST_SHOPPING_LIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        currentItems = parsed.filter(
          (item): item is ShoppingItem =>
            Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')
        );
      }
    }
  } catch {
    currentItems = [];
  }

  const now = new Date().toISOString();
  const nextItems = [...currentItems];
  let addedCount = 0;

  for (const ing of params.ingredients) {
    const name = (ing.name || '').trim();
    if (!name) continue;
    const quantity = (ing.quantity || '').trim() || '1 un';
    const key = normalizeIngredientKey(name) || name.toLowerCase();

    const existingIndex = nextItems.findIndex((item) => {
      const existingKey = normalizeIngredientKey(item.name) || item.name.trim().toLowerCase();
      return existingKey === key;
    });

    if (existingIndex >= 0) {
      const existing = nextItems[existingIndex];
      nextItems[existingIndex] = {
        ...existing,
        quantity: existing.checked ? quantity : sumOrCombineQuantities(existing.quantity, quantity),
        checked: false,
        sourceRecipeId: params.recipeId,
        sourceRecipeTitle: params.recipeTitle,
        updatedAt: now,
      };
      addedCount += 1;
    } else {
      const uniqueId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `guest-${crypto.randomUUID()}`
          : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      nextItems.push({
        id: uniqueId,
        name,
        quantity,
        category: autoCategorizeIngredient(name),
        checked: false,
        sourceRecipeId: params.recipeId,
        sourceRecipeTitle: params.recipeTitle,
        createdAt: now,
        updatedAt: now,
      });
      addedCount += 1;
    }
  }

  window.localStorage.setItem(GUEST_SHOPPING_LIST_KEY, JSON.stringify(nextItems));

  try {
    const pendingCount = nextItems.filter((item) => !item.checked).length;
    window.localStorage.setItem('tempera_unread_notifications', String(pendingCount));
    window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));
  } catch {
    // ignore notification storage failure
  }

  return { items: nextItems, addedCount };
}
