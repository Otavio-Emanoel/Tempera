import { MOCK_RECIPES, type RecipeItem } from '../../data/mockRecipes';
import type { DifficultyLevel, MatchedRecipe, Recipe } from '../../types/api';
import { formatRecipeTags, normalizeTagToken } from '../../utils/recipeFormatting';

export type NavTab = 'home' | 'search' | 'aiFridge' | 'handsFree' | 'profile';

export interface CategoryItem {
  name: string;
  tag: string;
  description: string;
  color: string;
  border?: string;
  img: string;
}

export const CATEGORIES: CategoryItem[] = [
  { name: 'Aves & Grelhados', tag: 'Proteico', description: 'Proteínas saudáveis e suculentas com temperos naturais.', color: 'bg-[#FEF3C7]', img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80' },
  { name: 'Especiais Brasileiros', tag: 'Anti-inflamatório', description: 'Pratos brasileiros adaptados para digestão leve.', color: 'bg-[#DCFCE7]', img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80' },
  { name: 'Massas & Risotos', tag: 'Sem Glúten', description: 'Massas aveludadas 100% livres de glúten e lactose.', color: 'bg-[#E0F2FE]', img: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80' },
  { name: 'Lanches & FIT', tag: 'Rápido', description: 'Lanches nutritivos prontos em menos de 15 minutos.', color: 'bg-[#FEE2E2]', img: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sopas & Cremes', tag: 'Zero Lactose', description: 'Caldos restauradores para noites confortáveis.', color: 'bg-[#FFEDD5]', img: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80' },
  { name: 'Saladas & Fresh', tag: 'Vegano', description: 'Folhas verdes crocantes e molhos funcionais.', color: 'bg-[#E9D5FF]', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
  { name: 'Asiáticos & Poke', tag: 'Ômega 3', description: 'Bowls de peixes nobres e sementes selecionadas.', color: 'bg-[#CCFBF1]', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80' },
  { name: 'Bowls & Açaí', tag: 'Energético', description: 'Superalimentos energéticos e frutas tropicais.', color: 'bg-[#FCE7F3]', img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80' },
];

export const MEAL_CATEGORY_FILTERS = [
  'Café da Manhã',
  'Almoço',
  'Lanche',
  'Jantar',
  'Sobremesa',
] as const;

export const DIFFICULTY_FILTERS: Array<{ value: DifficultyLevel; label: string }> = [
  { value: 'BEGINNER', label: 'Iniciante' },
  { value: 'INTERMEDIATE', label: 'Intermediário' },
  { value: 'ADVANCED', label: 'Avançado' },
];

export const MAX_TIME_FILTERS: Array<{ value: number; label: string }> = [
  { value: 15, label: 'Até 15 min' },
  { value: 30, label: 'Até 30 min' },
  { value: 60, label: 'Até 60 min' },
];

export type RecipeSortOption =
  | 'default'
  | 'time_asc'
  | 'time_desc'
  | 'difficulty_asc'
  | 'difficulty_desc'
  | 'rating_desc'
  | 'title_asc';

export const RECIPE_SORT_OPTIONS: Array<{ value: RecipeSortOption; label: string }> = [
  { value: 'default', label: 'Padrão' },
  { value: 'time_asc', label: 'Mais rápidas' },
  { value: 'time_desc', label: 'Mais longas' },
  { value: 'difficulty_asc', label: 'Mais fáceis' },
  { value: 'difficulty_desc', label: 'Mais difíceis' },
  { value: 'rating_desc', label: 'Melhor avaliadas' },
  { value: 'title_asc', label: 'A–Z' },
];

const DIFFICULTY_RANK: Record<string, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
};

/**
 * Ordena receitas por critério selecionado sem mutar o array original.
 */
export function sortRecipes(recipes: Recipe[], sortBy: RecipeSortOption): Recipe[] {
  const list = [...recipes];
  if (sortBy === 'default') return list;

  const compareTitle = (a: Recipe, b: Recipe) =>
    (a.title || '').localeCompare(b.title || '', 'pt-BR', { sensitivity: 'base' });
  const getTime = (r: Recipe) =>
    typeof r.estimatedTimeMinutes === 'number' && Number.isFinite(r.estimatedTimeMinutes)
      ? r.estimatedTimeMinutes
      : 30;
  const getDiffRank = (r: Recipe) => DIFFICULTY_RANK[r.difficultyLevel] ?? 2;

  return list.sort((a, b) => {
    switch (sortBy) {
      case 'time_asc':
        return getTime(a) - getTime(b) || compareTitle(a, b);
      case 'time_desc':
        return getTime(b) - getTime(a) || compareTitle(a, b);
      case 'difficulty_asc':
        return getDiffRank(a) - getDiffRank(b) || getTime(a) - getTime(b) || compareTitle(a, b);
      case 'difficulty_desc':
        return getDiffRank(b) - getDiffRank(a) || getTime(a) - getTime(b) || compareTitle(a, b);
      case 'rating_desc': {
        const diffRating = (b.averageRating ?? 0) - (a.averageRating ?? 0);
        if (diffRating !== 0) return diffRating;
        const diffReviews = (b.totalReviews ?? 0) - (a.totalReviews ?? 0);
        if (diffReviews !== 0) return diffReviews;
        return compareTitle(a, b);
      }
      case 'title_asc':
        return compareTitle(a, b);
      default:
        return 0;
    }
  });
}

/**
 * Prioriza receitas compatíveis que exigem menos ingredientes faltantes,
 * depois maior percentual de compatibilidade, mais fáceis, mais rápidas e melhor avaliadas.
 */
export function sortMatchedRecipesByEase(items: MatchedRecipe[]): MatchedRecipe[] {
  return [...items].sort((a, b) => {
    const missingDiff = (a.missingIngredients?.length ?? 0) - (b.missingIngredients?.length ?? 0);
    if (missingDiff !== 0) return missingDiff;
    if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    const diffRank = (DIFFICULTY_RANK[a.difficultyLevel] ?? 2) - (DIFFICULTY_RANK[b.difficultyLevel] ?? 2);
    if (diffRank !== 0) return diffRank;
    const timeDiff = (a.estimatedTimeMinutes ?? 30) - (b.estimatedTimeMinutes ?? 30);
    if (timeDiff !== 0) return timeDiff;
    return (b.averageRating ?? 0) - (a.averageRating ?? 0);
  });
}

export const FILTER_TAGS = [
  'Todas',
  'Sem Glúten',
  'Zero Lactose',
  'Vegano',
  'Vegetariano',
  'Baixo em Carboidratos',
  'Sem Açúcar',
  'Baixo Sódio',
  'Proteico',
  'Anti-inflamatório',
  'Com Vídeo',
  'Nota 4+',
];

// Categorias visuais no estilo iFood com descrições ricas (FeedScreen)
export const FEED_SCREEN_CATEGORIES: CategoryItem[] = [
  { name: 'Aves & Grelhados', tag: 'Proteico', description: 'Proteínas grelhadas e suculentas com temperos naturais e vegetais no vapor.', color: 'bg-[#FEF3C7]', border: 'border-[#F57820]', img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80' },
  { name: 'Especiais Brasileiros', tag: 'Anti-inflamatório', description: 'Pratos com alma brasileira e ingredientes adaptados para fácil digestão.', color: 'bg-[#DCFCE7]', border: 'border-[#16A34A]', img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80' },
  { name: 'Bowls & Açaí', tag: 'Energético', description: 'Superalimentos energéticos com frutas tropicais, grãos e sementes selecionadas.', color: 'bg-[#FCE7F3]', border: 'border-[#EC4899]', img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80' },
  { name: 'Massas & Risotos', tag: 'Sem Glúten', description: 'Massas italianas e risotos aveludados 100% livres de glúten e lactose.', color: 'bg-[#E0F2FE]', border: 'border-[#0284C7]', img: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80' },
  { name: 'Lanches & FIT', tag: 'Rápido', description: 'Panquecas, crepes e lanches nutritivos prontos em menos de 15 minutos.', color: 'bg-[#FEE2E2]', border: 'border-[#EF4444]', img: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80' },
  { name: 'Sopas & Cremes', tag: 'Zero Lactose', description: 'Sopas quentinhas e caldos restauradores ideais para uma digestão leve.', color: 'bg-[#FFEDD5]', border: 'border-[#EA580C]', img: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=800&q=80' },
  { name: 'Saladas & Fresh', tag: 'Vegano', description: 'Saladas crocantes, folhas verdes organicas e molhos funcionais proteicos.', color: 'bg-[#E9D5FF]', border: 'border-[#9333EA]', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80' },
  { name: 'Asiáticos & Poke', tag: 'Ômega 3', description: 'Poke bowls frescos de salmão marinados e sementes de gergelim tostadas.', color: 'bg-[#CCFBF1]', border: 'border-[#14B8A6]', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80' },
];

export const FEED_SCREEN_FILTER_OPTIONS = [
  'Todas',
  'Rápidas',
  'Sem Glúten',
  'Zero Lactose',
  'Veganas',
  'Anti-inflamatórias',
  'Proteicas',
];

export const DEFAULT_RECENT_SEARCHES = [
  'Frango Grelhado',
  'Risoto',
  'Sem Glúten',
  'Açaí Bowl',
];

const MOCK_CATEGORY_BY_ID: Record<string, string> = Object.fromEntries(
  MOCK_RECIPES.map((r) => [r.id, r.category])
);

const TAG_SYNONYMS: Record<string, string[]> = {
  'sem gluten': ['sem gluten', 'zero gluten', 'gluten free'],
  'zero lactose': ['zero lactose', 'sem lactose', 'lactose free'],
  vegano: ['vegano', 'vegana', 'vegan'],
  vegetariano: ['vegetariano', 'vegetariana', 'vegano', 'vegana'],
  'low carb': ['baixo em carboidratos', 'baixo em carboidrato', 'low carb', 'baixo carbo', 'baixo carboidrato'],
  'baixo em carboidratos': ['baixo em carboidratos', 'baixo em carboidrato', 'low carb', 'baixo carbo', 'baixo carboidrato'],
  'sem acucar': ['sem acucar', 'zero acucar', 'sugar free'],
  'baixo sodio': ['baixo sodio', 'low sodium', 'pouco sal'],
  proteico: ['proteico', 'proteica', 'alto teor proteico'],
  'anti inflamatorio': ['anti inflamatorio', 'antiinflamatorio'],
  rapido: ['rapido', 'rapida', 'rapidas'],
  pratico: ['pratico', 'pratica'],
};

const MEAL_CATEGORY_KEYWORDS: Record<string, string[]> = {
  'cafe da manha': ['cafe da manha', 'cafe', 'smoothie', 'panqueca', 'aveia', 'omelete', 'tapioca'],
  almoco: ['almoco', 'frango', 'salada', 'poke', 'quinoa', 'arroz', 'feijao', 'chana', 'ratatouille'],
  lanche: ['lanche', 'torta', 'panqueca', 'sanduiche', 'snack', 'pao'],
  jantar: ['jantar', 'sopa', 'risoto', 'moqueca', 'creme', 'ratatouille', 'chana', 'salmao'],
  sobremesa: ['sobremesa', 'acai', 'bolo', 'doce', 'pudim', 'mousse', 'torta doce'],
};

export function hasRecipeVideo(recipe: Recipe): boolean {
  return Boolean(
    recipe.videoUrl ||
      (recipe.videos && recipe.videos.length > 0) ||
      (recipe.steps ?? []).some((step) => Boolean(step.videoUrl))
  );
}

export function recipeMatchesTagFilter(recipe: Recipe, filterLabel: string): boolean {
  const token = normalizeTagToken(filterLabel);
  if (!token || token === 'todas') return true;
  if (token === 'com video') return hasRecipeVideo(recipe);
  if (token === 'nota 4+' || token === 'nota 4') return (recipe.averageRating ?? 0) >= 4;
  if (token === 'rapidas' || token === 'rapido') return (recipe.estimatedTimeMinutes ?? 30) <= 20;

  const acceptableTokens = TAG_SYNONYMS[token] || [token];
  const recipeTagTokens = (recipe.tags ?? []).map((t) => normalizeTagToken(t)).filter(Boolean);

  return recipeTagTokens.some((rt) =>
    acceptableTokens.some((cand) => rt === cand || rt.includes(cand) || cand.includes(rt))
  );
}

export function recipeMatchesMealCategory(recipe: Recipe, mealCategory: string): boolean {
  const targetToken = normalizeTagToken(mealCategory);
  if (!targetToken) return true;

  const recipeTags = (recipe.tags ?? []).map((t) => normalizeTagToken(t));
  if (recipeTags.some((t) => t === targetToken || t.includes(targetToken))) {
    return true;
  }

  const mockCategory = normalizeTagToken(MOCK_CATEGORY_BY_ID[recipe.id]);
  if (mockCategory && (mockCategory.includes(targetToken) || targetToken.includes(mockCategory))) {
    return true;
  }

  const haystack = normalizeTagToken(`${recipe.title} ${recipe.description || ''}`);
  const keywords = MEAL_CATEGORY_KEYWORDS[targetToken] || [targetToken];
  return keywords.some((kw) => haystack.includes(kw));
}

export const toRecipe = (recipe: RecipeItem): Recipe => ({
  id: recipe.id,
  title: recipe.title,
  description: recipe.description,
  country: recipe.country,
  sourceUrl: recipe.sourceUrl,
  difficultyLevel: recipe.difficulty === 'Fácil' ? 'BEGINNER' : recipe.difficulty === 'Intermediário' ? 'INTERMEDIATE' : 'ADVANCED',
  estimatedTimeMinutes: parseInt(recipe.time) || 20,
  servings: recipe.servings,
  imageUrl: recipe.imageUrl,
  videoUrl: recipe.videoUrl,
  tags: formatRecipeTags(recipe.tags),
  isOfficial: true,
  authorName: recipe.author.name,
  averageRating: recipe.rating > 0 ? recipe.rating : undefined,
  totalReviews: recipe.reviewsCount,
  nutrition: {
    calories: recipe.calories,
    carbs: recipe.nutrition.carbs,
    protein: recipe.nutrition.protein,
    fat: recipe.nutrition.fat,
    fiber: recipe.nutrition.fiber,
  },
  ingredients: recipe.ingredients.map((ingredient) => ({ name: ingredient.item, quantity: ingredient.amount })),
  steps: recipe.steps.map((step) => ({ order: step.stepNumber, instruction: step.description, estimatedTimeMinutes: 5 })),
});

export const formatCalories = (val?: string | number | null, fallback = 320): string => {
  if (val === undefined || val === null || val === '') return `${fallback} kcal`;
  const str = String(val).trim();
  if (str.toLowerCase().includes('kcal')) return str;
  return `${str} kcal`;
};

export const getCountryFlag = (country: string): string => {
  if (country === 'Brasil') return '🇧🇷';
  if (country === 'Itália') return '🇮🇹';
  if (country.startsWith('Estados Unidos') || country === 'EUA') return '🇺🇸';
  if (country === 'França') return '🇫🇷';
  if (country === 'Índia') return '🇮🇳';
  if (country === 'Grécia') return '🇬🇷';
  return '🌍';
};
