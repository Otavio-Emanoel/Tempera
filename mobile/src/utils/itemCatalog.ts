import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ShoppingCategory } from '../types/api';

export interface SavedItemEntry {
  key: string;
  name: string;
  lastQuantity: string;
  category: ShoppingCategory;
  usageCount: number;
  lastUsedAt: string;
  source: 'user' | 'base';
}

export interface ActiveListItemRef {
  id?: string;
  name: string;
  quantity?: string;
  checked?: boolean;
}

export interface ItemSuggestion extends SavedItemEntry {
  inCurrentList?: ActiveListItemRef;
}

export const CATEGORY_SHORT_LABELS: Record<ShoppingCategory, string> = {
  produce: 'Hortifrúti',
  butchery: 'Açougue',
  dairy: 'Laticínios',
  pantry: 'Mercearia',
  spices: 'Temperos',
  bakery: 'Padaria',
  other: 'Outros',
};

const STORAGE_KEY = 'tempera_saved_items_catalog_v1';

const INVARIABLE_ENDINGS_S = [
  'brocolis',
  'couscous',
  'cuscuz',
  'arroz',
  'noz',
  'pao',
  'alface',
  'paris',
  'champignon',
  'aveia',
  'lapis',
  'oasis',
  'tenis',
  'ananas',
  'gas',
  'mes',
  'tres',
  'seis',
  'dois',
  'pais',
];

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function singularizePtWord(word: string): string {
  if (word.length <= 3) return word;
  if (INVARIABLE_ENDINGS_S.includes(word)) return word;
  if (!word.endsWith('s')) return word;

  if (word.endsWith('oes') && word.length > 4) return `${word.slice(0, -3)}ao`;
  if (word.endsWith('aes') && word.length > 4) return `${word.slice(0, -3)}ao`;
  if (word.endsWith('ais') && word.length > 4) return `${word.slice(0, -3)}al`;
  if (word.endsWith('eis') && word.length > 4) return `${word.slice(0, -3)}el`;
  if (word.endsWith('ois') && word.length > 4) return `${word.slice(0, -3)}ol`;
  if (word.endsWith('uis') && word.length > 4) return `${word.slice(0, -3)}ul`;
  if (word.endsWith('ns') && word.length > 3) return `${word.slice(0, -2)}m`;
  if (/(r|z)es$/.test(word) && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('ss')) return word;

  return word.slice(0, -1);
}

/**
 * Gera chave canônica para deduplicação de itens e ingredientes:
 * ignora acentos, maiúsculas/minúsculas, espaços extras e plurais comuns em PT-BR.
 */
export function normalizeIngredientKey(rawName: string): string {
  const cleaned = stripAccents(rawName || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .filter(Boolean)
    .map(singularizePtWord)
    .join(' ');
}

interface ParsedQuantity {
  val: number;
  canonicalUnit: string;
  displayUnit: string;
}

function normalizeUnitAlias(rawUnit: string): { canonical: string; display: string } {
  const cleaned = stripAccents(rawUnit || '').toLowerCase().trim();
  const singleToken = cleaned.replace(/\.$/, '');

  if (
    !singleToken ||
    singleToken === 'un' ||
    singleToken === 'unid' ||
    singleToken === 'unidade' ||
    singleToken === 'unidades' ||
    singleToken === 'x'
  ) {
    return { canonical: 'un', display: 'un' };
  }
  if (singleToken === 'g' || singleToken === 'gr' || singleToken === 'grama' || singleToken === 'gramas') {
    return { canonical: 'g', display: 'g' };
  }
  if (singleToken === 'kg' || singleToken === 'quilo' || singleToken === 'quilos' || singleToken === 'kilo' || singleToken === 'kilos') {
    return { canonical: 'kg', display: 'kg' };
  }
  if (singleToken === 'ml' || singleToken === 'mililitro' || singleToken === 'mililitros') {
    return { canonical: 'ml', display: 'ml' };
  }
  if (singleToken === 'l' || singleToken === 'lt' || singleToken === 'litro' || singleToken === 'litros') {
    return { canonical: 'l', display: 'L' };
  }

  const canonicalCustom = singleToken
    .split(/\s+/)
    .map(singularizePtWord)
    .join(' ');

  return { canonical: canonicalCustom, display: rawUnit.trim() };
}

function parseQuantity(str: string): ParsedQuantity | null {
  const normalized = (str || '').trim().replace(',', '.');
  const match = normalized.match(/^([\d.]+)\s*(.*)$/);
  if (!match) return null;

  const val = parseFloat(match[1]);
  if (!Number.isFinite(val)) return null;

  const { canonical, display } = normalizeUnitAlias(match[2] || '');
  return { val, canonicalUnit: canonical, displayUnit: display };
}

function formatNumber(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return String(rounded);
}

/**
 * Soma ou combina duas quantidades compatíveis (unidades, kg/g, L/ml e medidas).
 */
export function sumOrCombineQuantities(q1: string, q2: string): string {
  const norm1 = (q1 || '').trim();
  const norm2 = (q2 || '').trim();

  if (!norm1) return norm2 || '1 un';
  if (!norm2) return norm1 || '1 un';

  const p1 = parseQuantity(norm1);
  const p2 = parseQuantity(norm2);

  if (p1 && p2) {
    if (
      (p1.canonicalUnit === 'kg' && p2.canonicalUnit === 'g') ||
      (p1.canonicalUnit === 'g' && p2.canonicalUnit === 'kg') ||
      (p1.canonicalUnit === 'g' && p2.canonicalUnit === 'g')
    ) {
      const g1 = p1.canonicalUnit === 'kg' ? p1.val * 1000 : p1.val;
      const g2 = p2.canonicalUnit === 'kg' ? p2.val * 1000 : p2.val;
      const totalG = g1 + g2;
      if (totalG >= 1000) {
        return `${formatNumber(totalG / 1000)} kg`;
      }
      return `${formatNumber(totalG)} g`;
    }

    if (
      (p1.canonicalUnit === 'l' && p2.canonicalUnit === 'ml') ||
      (p1.canonicalUnit === 'ml' && p2.canonicalUnit === 'l') ||
      (p1.canonicalUnit === 'ml' && p2.canonicalUnit === 'ml')
    ) {
      const ml1 = p1.canonicalUnit === 'l' ? p1.val * 1000 : p1.val;
      const ml2 = p2.canonicalUnit === 'l' ? p2.val * 1000 : p2.val;
      const totalMl = ml1 + ml2;
      if (totalMl >= 1000) {
        return `${formatNumber(totalMl / 1000)} L`;
      }
      return `${formatNumber(totalMl)} ml`;
    }

    if (p1.canonicalUnit === p2.canonicalUnit) {
      const sum = p1.val + p2.val;
      let displayUnit = p2.displayUnit.length >= p1.displayUnit.length ? p2.displayUnit : p1.displayUnit;
      if (sum !== 1 && displayUnit === 'pacote') displayUnit = 'pacotes';
      if (sum !== 1 && displayUnit === 'lata') displayUnit = 'latas';
      if (sum !== 1 && displayUnit === 'caixa') displayUnit = 'caixas';
      if (sum !== 1 && displayUnit === 'dente') displayUnit = 'dentes';
      if (sum !== 1 && displayUnit === 'xicara') displayUnit = 'xícaras';
      if (sum !== 1 && displayUnit === 'colher') displayUnit = 'colheres';
      return `${formatNumber(sum)} ${displayUnit}`.trim();
    }
  }

  return `${norm1} + ${norm2}`;
}

const PRODUCE_KEYWORDS = [
  'tomate', 'cebola', 'alho', 'batata', 'cenoura', 'abobora', 'abobrinha', 'berinjela',
  'pimentao', 'alface', 'rucula', 'espinafre', 'couve', 'brocolis', 'cheiro-verde',
  'salsa', 'salsinha', 'cebolinha', 'coentro', 'manjericao', 'hortela', 'limao',
  'laranja', 'banana', 'maca', 'morango', 'abacate', 'manga', 'abacaxi', 'uva',
  'pepino', 'beterraba', 'mandioca', 'aipim', 'inhame', 'milho verde', 'gengibre',
  'chuchu', 'quiabo', 'vagem', 'couve-flor', 'repolho', 'cogumelo', 'champignon',
];

const BUTCHERY_KEYWORDS = [
  'frango', 'peito de frango', 'coxa', 'sobrecoxa', 'carne', 'patinho', 'acem',
  'alcatra', 'file mignon', 'picanha', 'costela', 'carne moida', 'bacon', 'linguica',
  'calabresa', 'presunto', 'peito de peru', 'salmao', 'tilapia', 'peixe', 'camarao',
  'atum', 'sardinha', 'lombo', 'bisteca', 'pernil', 'porco', 'suino',
];

const DAIRY_KEYWORDS = [
  'leite', 'queijo', 'mussarela', 'mucarela', 'parmesao', 'cheddar', 'requeijao',
  'cream cheese', 'ricota', 'cottage', 'gorgonzola', 'provolone', 'manteiga',
  'margarina', 'creme de leite', 'leite condensado', 'iogurte', 'ovo', 'ovos',
  'nata', 'chantilly',
];

const PANTRY_KEYWORDS = [
  'arroz', 'feijao', 'macarrao', 'espaguete', 'penne', 'farinha', 'trigo',
  'acucar', 'oleo', 'azeite', 'vinagre', 'molho de tomate', 'extrato de tomate',
  'milho', 'ervilha', 'azeitona', 'aveia', 'granola', 'mel', 'cafe', 'cha',
  'achocolatado', 'chocolate', 'cacau', 'fermento', 'amido', 'maizena', 'polvilho',
  'tapioca', 'fuba', 'lentilha', 'grao de bico', 'castanha', 'nozes', 'amendoim',
];

const SPICES_KEYWORDS = [
  'sal', 'pimenta', 'oregano', 'cominho', 'paprica', 'curcuma', 'acafrao',
  'canela', 'cravo', 'noz-moscada', 'louro', 'alecrim', 'tomilho', 'curry',
  'chimichurri', 'tempero', 'caldo', 'shoyu', 'mostarda', 'ketchup', 'maionese',
];

const BAKERY_KEYWORDS = [
  'pao', 'bisnaga', 'baguete', 'torrada', 'biscoito', 'bolacha', 'bolo',
  'massa de pizza', 'massa folhada', 'massa de pastel', 'brioche', 'croissant',
];

export function autoCategorizeIngredient(name: string): ShoppingCategory {
  const normalized = stripAccents((name || '').toLowerCase().trim());

  const matchesAny = (keywords: string[]) =>
    keywords.some((kw) => normalized.includes(stripAccents(kw)));

  if (matchesAny(PRODUCE_KEYWORDS)) return 'produce';
  if (matchesAny(BUTCHERY_KEYWORDS)) return 'butchery';
  if (matchesAny(DAIRY_KEYWORDS)) return 'dairy';
  if (matchesAny(SPICES_KEYWORDS)) return 'spices';
  if (matchesAny(BAKERY_KEYWORDS)) return 'bakery';
  if (matchesAny(PANTRY_KEYWORDS)) return 'pantry';
  return 'other';
}

const BASE_SEEDS: Array<{ name: string; lastQuantity: string; category: ShoppingCategory }> = [
  { name: 'Tomate', lastQuantity: '4 un', category: 'produce' },
  { name: 'Cebola', lastQuantity: '2 un', category: 'produce' },
  { name: 'Alho', lastQuantity: '1 cabeça', category: 'produce' },
  { name: 'Batata', lastQuantity: '1 kg', category: 'produce' },
  { name: 'Cenoura', lastQuantity: '3 un', category: 'produce' },
  { name: 'Limão', lastQuantity: '4 un', category: 'produce' },
  { name: 'Banana', lastQuantity: '6 un', category: 'produce' },
  { name: 'Maçã', lastQuantity: '4 un', category: 'produce' },
  { name: 'Abacate', lastQuantity: '2 un', category: 'produce' },
  { name: 'Pimentão', lastQuantity: '2 un', category: 'produce' },
  { name: 'Alface', lastQuantity: '1 un', category: 'produce' },
  { name: 'Brócolis', lastQuantity: '1 un', category: 'produce' },
  { name: 'Abobrinha', lastQuantity: '2 un', category: 'produce' },
  { name: 'Cheiro-verde', lastQuantity: '1 maço', category: 'produce' },
  { name: 'Manjericão', lastQuantity: '1 maço', category: 'produce' },
  { name: 'Peito de Frango', lastQuantity: '1 kg', category: 'butchery' },
  { name: 'Carne Moída', lastQuantity: '500 g', category: 'butchery' },
  { name: 'Bacon', lastQuantity: '200 g', category: 'butchery' },
  { name: 'Linguiça Calabresa', lastQuantity: '300 g', category: 'butchery' },
  { name: 'Filé de Tilápia', lastQuantity: '500 g', category: 'butchery' },
  { name: 'Salmão', lastQuantity: '400 g', category: 'butchery' },
  { name: 'Presunto', lastQuantity: '200 g', category: 'butchery' },
  { name: 'Ovos', lastQuantity: '12 un', category: 'dairy' },
  { name: 'Leite Integral', lastQuantity: '1 L', category: 'dairy' },
  { name: 'Manteiga', lastQuantity: '200 g', category: 'dairy' },
  { name: 'Queijo Muçarela', lastQuantity: '300 g', category: 'dairy' },
  { name: 'Queijo Parmesão', lastQuantity: '100 g', category: 'dairy' },
  { name: 'Requeijão', lastQuantity: '200 g', category: 'dairy' },
  { name: 'Creme de Leite', lastQuantity: '1 caixa', category: 'dairy' },
  { name: 'Leite Condensado', lastQuantity: '1 lata', category: 'dairy' },
  { name: 'Iogurte Natural', lastQuantity: '170 g', category: 'dairy' },
  { name: 'Arroz Branco', lastQuantity: '1 kg', category: 'pantry' },
  { name: 'Feijão Carioca', lastQuantity: '1 kg', category: 'pantry' },
  { name: 'Macarrão Espaguete', lastQuantity: '500 g', category: 'pantry' },
  { name: 'Farinha de Trigo', lastQuantity: '1 kg', category: 'pantry' },
  { name: 'Açúcar', lastQuantity: '1 kg', category: 'pantry' },
  { name: 'Azeite de Oliva', lastQuantity: '500 ml', category: 'pantry' },
  { name: 'Óleo de Soja', lastQuantity: '900 ml', category: 'pantry' },
  { name: 'Molho de Tomate', lastQuantity: '1 sachê', category: 'pantry' },
  { name: 'Aveia em Flocos', lastQuantity: '200 g', category: 'pantry' },
  { name: 'Café em Pó', lastQuantity: '500 g', category: 'pantry' },
  { name: 'Fermento em Pó', lastQuantity: '100 g', category: 'pantry' },
  { name: 'Amido de Milho', lastQuantity: '200 g', category: 'pantry' },
  { name: 'Castanha de Caju', lastQuantity: '150 g', category: 'pantry' },
  { name: 'Sal Refinado', lastQuantity: '1 kg', category: 'spices' },
  { name: 'Pimenta-do-reino', lastQuantity: '50 g', category: 'spices' },
  { name: 'Orégano', lastQuantity: '30 g', category: 'spices' },
  { name: 'Páprica Defumada', lastQuantity: '50 g', category: 'spices' },
  { name: 'Cúrcuma', lastQuantity: '50 g', category: 'spices' },
  { name: 'Molho Shoyu', lastQuantity: '150 ml', category: 'spices' },
  { name: 'Pão Francês', lastQuantity: '6 un', category: 'bakery' },
  { name: 'Pão de Forma', lastQuantity: '1 pacote', category: 'bakery' },
  { name: 'Massa de Pastel', lastQuantity: '500 g', category: 'bakery' },
];

export const BASE_CULINARY_ITEMS: SavedItemEntry[] = BASE_SEEDS.map((seed) => ({
  key: normalizeIngredientKey(seed.name),
  name: seed.name,
  lastQuantity: seed.lastQuantity,
  category: seed.category,
  usageCount: 0,
  lastUsedAt: '',
  source: 'base',
}));

let cachedUserItems: SavedItemEntry[] | null = null;

function mergeWithBaseCatalog(userItems: SavedItemEntry[]): SavedItemEntry[] {
  const byKey = new Map<string, SavedItemEntry>();

  for (const base of BASE_CULINARY_ITEMS) {
    byKey.set(base.key, base);
  }

  for (const userItem of userItems) {
    const canonicalKey = normalizeIngredientKey(userItem.name) || userItem.key;
    byKey.set(canonicalKey, {
      ...userItem,
      key: canonicalKey,
      source: 'user',
    });
  }

  return Array.from(byKey.values());
}

async function readUserStoredItems(): Promise<SavedItemEntry[]> {
  if (cachedUserItems) return [...cachedUserItems];
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedUserItems = [];
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedUserItems = [];
      return [];
    }
    cachedUserItems = parsed.filter(
      (item): item is SavedItemEntry => Boolean(item && item.key && item.name)
    );
    return [...cachedUserItems];
  } catch {
    cachedUserItems = [];
    return [];
  }
}

async function writeUserStoredItems(items: SavedItemEntry[]): Promise<void> {
  const trimmed = items
    .filter((item) => item.source === 'user')
    .sort((a, b) => (b.lastUsedAt || '').localeCompare(a.lastUsedAt || ''))
    .slice(0, 180);
  cachedUserItems = trimmed;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore AsyncStorage write failures silently
  }
}

/**
 * Carrega o catálogo completo do dispositivo (AsyncStorage + sugestões base).
 */
export async function loadSavedCatalog(): Promise<SavedItemEntry[]> {
  const userItems = await readUserStoredItems();
  return mergeWithBaseCatalog(userItems);
}

/**
 * Registra ou incrementa o uso de um item localmente no dispositivo.
 */
export async function recordSavedItem(input: {
  name: string;
  quantity?: string;
  category?: ShoppingCategory;
}): Promise<SavedItemEntry[]> {
  const trimmedName = (input.name || '').trim();
  const key = normalizeIngredientKey(trimmedName);
  const existingUserItems = await readUserStoredItems();
  if (!trimmedName || !key) return mergeWithBaseCatalog(existingUserItems);

  const now = new Date().toISOString();
  const existingIdx = existingUserItems.findIndex(
    (entry) => entry.key === key || normalizeIngredientKey(entry.name) === key
  );

  const resolvedCategory = input.category || autoCategorizeIngredient(trimmedName);
  const resolvedQty = (input.quantity || '').trim() || '1 un';

  if (existingIdx >= 0) {
    const prev = existingUserItems[existingIdx];
    existingUserItems[existingIdx] = {
      ...prev,
      key,
      name: prev.name.length >= trimmedName.length ? prev.name : trimmedName,
      lastQuantity: input.quantity?.trim() ? resolvedQty : prev.lastQuantity,
      category: input.category || prev.category || resolvedCategory,
      usageCount: (prev.usageCount || 0) + 1,
      lastUsedAt: now,
      source: 'user',
    };
  } else {
    existingUserItems.unshift({
      key,
      name: trimmedName,
      lastQuantity: resolvedQty,
      category: resolvedCategory,
      usageCount: 1,
      lastUsedAt: now,
      source: 'user',
    });
  }

  await writeUserStoredItems(existingUserItems);
  return mergeWithBaseCatalog(existingUserItems);
}

/**
 * Sincroniza itens carregados da API para o catálogo local do dispositivo.
 */
export async function syncCatalogFromItems(
  items: Array<{ name: string; quantity?: string; category?: ShoppingCategory }>
): Promise<SavedItemEntry[]> {
  const existingUserItems = await readUserStoredItems();
  const byKey = new Map<string, SavedItemEntry>();

  for (const item of existingUserItems) {
    byKey.set(item.key, item);
  }

  let changed = false;
  const now = new Date().toISOString();

  for (const item of items) {
    const trimmed = (item?.name || '').trim();
    const key = normalizeIngredientKey(trimmed);
    if (!trimmed || !key) continue;

    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, {
        key,
        name: trimmed,
        lastQuantity: (item.quantity || '').trim() || '1 un',
        category: item.category || autoCategorizeIngredient(trimmed),
        usageCount: 1,
        lastUsedAt: now,
        source: 'user',
      });
      changed = true;
    } else if (item.quantity && current.lastQuantity !== item.quantity) {
      byKey.set(key, {
        ...current,
        lastQuantity: item.quantity.trim(),
        category: item.category || current.category,
      });
      changed = true;
    }
  }

  const nextUserItems = Array.from(byKey.values());
  if (changed) {
    await writeUserStoredItems(nextUserItems);
  }

  return mergeWithBaseCatalog(nextUserItems);
}

/**
 * Remove um item salvo localmente pelo usuário.
 */
export async function removeSavedItem(key: string): Promise<SavedItemEntry[]> {
  const current = await readUserStoredItems();
  const next = current.filter((entry) => entry.key !== key);
  await writeUserStoredItems(next);
  return mergeWithBaseCatalog(next);
}

/**
 * Retorna os itens salvos recentemente/mais usados pelo usuário.
 */
export function getRecentSavedItems(catalog: SavedItemEntry[], limit = 8): SavedItemEntry[] {
  return catalog
    .filter((entry) => entry.source === 'user')
    .sort((a, b) => {
      const scoreDiff = (b.usageCount || 0) - (a.usageCount || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (b.lastUsedAt || '').localeCompare(a.lastUsedAt || '');
    })
    .slice(0, limit);
}

/**
 * Busca sugestões inteligentes enquanto o usuário digita.
 */
export function getItemSuggestions(
  query: string,
  catalog: SavedItemEntry[],
  activeItems: ActiveListItemRef[] = [],
  limit = 6
): ItemSuggestion[] {
  const rawQuery = stripAccents((query || '').toLowerCase()).trim();
  const normalizedQueryKey = normalizeIngredientKey(query);

  if (!rawQuery) return [];

  const activeByKey = new Map<string, ActiveListItemRef>();
  for (const item of activeItems) {
    const k = normalizeIngredientKey(item.name);
    if (k && !activeByKey.has(k)) {
      activeByKey.set(k, item);
    }
  }

  const scored: Array<{ suggestion: ItemSuggestion; score: number }> = [];

  for (const entry of catalog) {
    const normalizedName = stripAccents(entry.name.toLowerCase());
    const entryKey = entry.key;

    let matchScore = 0;
    if (entryKey === normalizedQueryKey || normalizedName === rawQuery) {
      matchScore = 100;
    } else if (normalizedName.startsWith(rawQuery) || (normalizedQueryKey && entryKey.startsWith(normalizedQueryKey))) {
      matchScore = 80;
    } else if (
      normalizedName.split(/\s+/).some((word) => word.startsWith(rawQuery)) ||
      (normalizedQueryKey && entryKey.split(' ').some((word) => word.startsWith(normalizedQueryKey)))
    ) {
      matchScore = 60;
    } else if (normalizedName.includes(rawQuery) || (normalizedQueryKey && entryKey.includes(normalizedQueryKey))) {
      matchScore = 35;
    }

    if (matchScore === 0) continue;

    const inCurrentList = activeByKey.get(entryKey);
    const userBoost = entry.source === 'user' ? 22 + Math.min(entry.usageCount * 2, 20) : 0;
    const activeBoost = inCurrentList ? 12 : 0;

    scored.push({
      suggestion: {
        ...entry,
        inCurrentList,
      },
      score: matchScore + userBoost + activeBoost,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.suggestion.name.localeCompare(b.suggestion.name, 'pt-BR');
  });

  return scored.slice(0, limit).map((item) => item.suggestion);
}
