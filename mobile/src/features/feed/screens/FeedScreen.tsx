import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import {
  SearchIcon,
  ClockIcon,
  FlameIcon,
  ChefHatIcon,
  PlusIcon,
  ArrowRightIcon,
  PlayIcon,
  HeartIcon,
  StarIcon,
} from '../../../components/common/VectorIcons';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import api, { adaptedMockRecipes } from '../../../services/api';
import type { DifficultyLevel, Recipe } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { GuestCreateRecipeModal } from '../../../components/common/GuestCreateRecipeModal';
import { formatDifficulty } from '../../../utils/formatters';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

const CANONICAL_TAG_LABELS: Record<string, string> = {
  pratico: 'Prático',
  pratica: 'Prática',
  rapido: 'Rápido',
  rapida: 'Rápida',
  'sem gluten': 'Sem Glúten',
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
  vegana: 'Vegano',
  'low carb': 'Baixo em Carboidratos',
  'baixo carbo': 'Baixo em Carboidratos',
  'baixo carboidrato': 'Baixo em Carboidratos',
  'baixo em carboidrato': 'Baixo em Carboidratos',
  'baixo em carboidratos': 'Baixo em Carboidratos',
  'sem acucar': 'Sem Açúcar',
  'baixo sodio': 'Baixo Sódio',
  proteico: 'Proteico',
  'anti inflamatorio': 'Anti-inflamatório',
  'omega 3': 'Ômega 3',
  energetico: 'Energético',
  'rico em fibras': 'Rico em Fibras',
};

function normalizeTagToken(value?: string | null): string {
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

function formatRecipeTag(rawTag?: string | null): string {
  const cleaned = String(rawTag || '').trim().replace(/^#+/, '').trim();
  if (!cleaned) return '';
  const token = normalizeTagToken(cleaned);
  if (CANONICAL_TAG_LABELS[token]) return CANONICAL_TAG_LABELS[token];
  const looksLikeSlug = /^[-_a-z0-9\s]+$/.test(cleaned) && (cleaned === cleaned.toLowerCase() || /[-_]/.test(cleaned));
  if (!looksLikeSlug) return cleaned;
  return cleaned
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word, idx) =>
      idx > 0 && ['de', 'da', 'do', 'em', 'e', 'com', 'sem'].includes(word.toLowerCase())
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(' ');
}

function hasRecipeVideo(recipe: Recipe): boolean {
  return Boolean(
    recipe.videoUrl ||
      (recipe.videos && recipe.videos.length > 0) ||
      (recipe.steps ?? []).some((step) => Boolean(step.videoUrl)),
  );
}

interface FeedScreenProps {
  onNavigateToRecipe: (recipeId: string) => void;
  onNavigateToCreateRecipe: () => void;
}

const MEAL_CATEGORY_FILTERS = ['Café da Manhã', 'Almoço', 'Lanche', 'Jantar', 'Sobremesa'];

const DIFFICULTY_FILTERS: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'BEGINNER', label: 'Iniciante' },
  { id: 'INTERMEDIATE', label: 'Intermediário' },
  { id: 'ADVANCED', label: 'Avançado' },
];

const MAX_TIME_FILTERS = [
  { minutes: 15, label: 'Até 15 min' },
  { minutes: 30, label: 'Até 30 min' },
  { minutes: 60, label: 'Até 60 min' },
];

const EXTRA_FILTER_TAGS = [
  'Sem Glúten',
  'Zero Lactose',
  'Vegano',
  'Vegetariano',
  'Baixo em Carboidratos',
  'Sem Açúcar',
  'Baixo Sódio',
  'Proteico',
  'Com Vídeo',
  'Nota 4+',
];

const TAG_SYNONYMS: Record<string, string[]> = {
  'sem gluten': ['sem gluten', 'zero gluten'],
  'zero lactose': ['zero lactose', 'sem lactose'],
  vegano: ['vegano', 'vegana'],
  vegetariano: ['vegetariano', 'vegetariana', 'vegano', 'vegana'],
  'low carb': ['baixo em carboidratos', 'baixo em carboidrato', 'low carb', 'baixo carbo', 'baixo carboidrato'],
  'baixo em carboidratos': ['baixo em carboidratos', 'baixo em carboidrato', 'low carb', 'baixo carbo', 'baixo carboidrato'],
  'sem acucar': ['sem acucar', 'zero acucar'],
  'baixo sodio': ['baixo sodio', 'low sodium'],
  proteico: ['proteico', 'proteica'],
};

const MEAL_KEYWORDS: Record<string, string[]> = {
  'cafe da manha': ['cafe da manha', 'smoothie', 'panqueca', 'aveia', 'omelete'],
  almoco: ['almoco', 'frango', 'salada', 'poke', 'quinoa'],
  lanche: ['lanche', 'torta', 'panqueca'],
  jantar: ['jantar', 'sopa', 'risoto', 'moqueca', 'salmao'],
  sobremesa: ['sobremesa', 'acai', 'bolo', 'doce'],
};

const MOCK_CATEGORY_BY_ID: Record<string, string> = Object.fromEntries(
  MOCK_RECIPES.map((r) => [r.id, r.category])
);

function matchesTagFilter(recipe: Recipe, label: string): boolean {
  const token = normalizeTagToken(label);
  if (token === 'com video') return hasRecipeVideo(recipe);
  if (token === 'nota 4+' || token === 'nota 4') return (recipe.averageRating ?? 0) >= 4;

  const acceptable = TAG_SYNONYMS[token] || [token];
  const recipeTags = (recipe.tags ?? []).map((t) => normalizeTagToken(t)).filter(Boolean);
  return recipeTags.some((rt) => acceptable.some((c) => rt === c || rt.includes(c) || c.includes(rt)));
}

function matchesMealCategory(recipe: Recipe, meal: string): boolean {
  const target = normalizeTagToken(meal);
  const recipeTags = (recipe.tags ?? []).map((t) => normalizeTagToken(t));
  if (recipeTags.some((t) => t === target || t.includes(target))) return true;
  const mockCat = normalizeTagToken(MOCK_CATEGORY_BY_ID[recipe.id]);
  if (mockCat && (mockCat.includes(target) || target.includes(mockCat))) return true;
  const haystack = normalizeTagToken(`${recipe.title} ${recipe.description || ''}`);
  return (MEAL_KEYWORDS[target] || [target]).some((kw) => haystack.includes(kw));
}

type RecipeSortOption =
  | 'default'
  | 'time_asc'
  | 'time_desc'
  | 'difficulty_asc'
  | 'difficulty_desc'
  | 'rating_desc'
  | 'title_asc';

const SORT_OPTIONS: Array<{ value: RecipeSortOption; label: string }> = [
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

function sortFeedRecipes(recipes: Recipe[], sortBy: RecipeSortOption): Recipe[] {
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

export const FeedScreen: React.FC<FeedScreenProps> = ({
  onNavigateToRecipe,
  onNavigateToCreateRecipe,
}) => {
  const { isGuest, isAuthenticated, navigateToAuth } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const [search, setSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedMeal, setSelectedMeal] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | null>(null);
  const [selectedMaxTime, setSelectedMaxTime] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<RecipeSortOption>('default');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [forYouRecipe, setForYouRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [togglingFavIds, setTogglingFavIds] = useState<Record<string, boolean>>({});
  const [isGuestCreateModalVisible, setIsGuestCreateModalVisible] = useState(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const hasLoadedRecipesRef = useRef(false);

  const handleCreatePress = () => {
    if (isGuest) {
      setIsGuestCreateModalVisible(true);
      return;
    }
    onNavigateToCreateRecipe();
  };

  const loadData = useCallback(async (isPullRefresh = false) => {
    try {
      if (isPullRefresh) {
        setRefreshing(true);
      } else if (!hasLoadedRecipesRef.current) {
        setLoading(true);
      }
      const [recipesRes, forYouRes] = await Promise.all([
        api.recipes.list({ limit: 50 }),
        api.recipes.getForYou(),
      ]);
      const rawItems: Recipe[] = recipesRes.items && recipesRes.items.length > 0 ? recipesRes.items : adaptedMockRecipes;
      const seenIds = new Set<string>();
      const items = rawItems.filter((recipe) => {
        if (!recipe?.id || seenIds.has(recipe.id)) return false;
        seenIds.add(recipe.id);
        return true;
      });
      hasLoadedRecipesRef.current = items.length > 0;
      setIsOfflineFallback(false);
      setRecipes(items);
      if (forYouRes.items && forYouRes.items.length > 0) {
        setForYouRecipe(forYouRes.items[0]);
      } else if (items.length > 0) {
        setForYouRecipe(items[0]);
      }

      if (!isGuest) {
        try {
          const favRes = await api.favorites.list();
          const favMap: Record<string, boolean> = {};
          for (const fav of favRes.items || []) {
            favMap[fav.id] = true;
          }
          setFavorites(favMap);
        } catch {
          // Ignora falha silenciosa
        }
      } else {
        setFavorites({});
      }
    } catch (err: any) {
      console.warn('Erro ao buscar receitas online, usando receitas padrão:', err?.message);
      setIsOfflineFallback(true);
      setRecipes((prev) => (prev.length > 0 ? prev : adaptedMockRecipes));
      setForYouRecipe((prev) => prev || adaptedMockRecipes[0] || null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isGuest]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const handleToggleFavorite = async (recipeId: string) => {
    if (isGuest || !isAuthenticated) {
      setIsGuestCreateModalVisible(true);
      return;
    }

    if (togglingFavIds[recipeId]) return;

    const prev = Boolean(favorites[recipeId]);
    setTogglingFavIds((cur) => ({ ...cur, [recipeId]: true }));
    setFavorites((cur) => ({ ...cur, [recipeId]: !prev }));
    try {
      const res = await api.favorites.toggle(recipeId);
      setFavorites((cur) => ({ ...cur, [recipeId]: Boolean(res.isFavorite) }));
    } catch {
      setFavorites((cur) => ({ ...cur, [recipeId]: prev }));
    } finally {
      setTogglingFavIds((cur) => ({ ...cur, [recipeId]: false }));
    }
  };

  const toggleTagFilter = (label: string) => {
    setSelectedTags((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const clearAllFilters = () => {
    setSearch('');
    setSelectedTags([]);
    setSelectedMeal(null);
    setSelectedDifficulty(null);
    setSelectedMaxTime(null);
    setSortBy('default');
  };

  const activeCriterionCount =
    selectedTags.length +
    Number(Boolean(selectedMeal)) +
    Number(Boolean(selectedDifficulty)) +
    Number(Boolean(selectedMaxTime));

  const activeFiltersCount = activeCriterionCount + Number(sortBy !== 'default');

  const hasActiveSearchOrFilters = Boolean(search.trim()) || activeCriterionCount > 0;

  const activeSortLabel = SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label;

  const normalizedSearch = normalizeTagToken(search);

  const filteredRecipes = sortFeedRecipes(
    recipes.filter((r) => {
      const matchesSearch =
        normalizedSearch === '' ||
        normalizeTagToken(r.title).includes(normalizedSearch) ||
        normalizeTagToken(r.description).includes(normalizedSearch) ||
        (r.tags ?? []).some((t) => normalizeTagToken(t).includes(normalizedSearch)) ||
        (r.ingredients ?? []).some((i) => normalizeTagToken(i.name).includes(normalizedSearch));

      if (!matchesSearch) return false;
      if (selectedMeal && !matchesMealCategory(r, selectedMeal)) return false;
      if (selectedDifficulty && r.difficultyLevel !== selectedDifficulty) return false;
      if (selectedMaxTime && (r.estimatedTimeMinutes ?? 30) > selectedMaxTime) return false;
      if (selectedTags.length > 0 && !selectedTags.every((tag) => matchesTagFilter(r, tag))) return false;
      return true;
    }),
    sortBy
  );

  return (
    <SafeAreaView
      testID="feed-screen"
      style={[styles.container, { backgroundColor: a11yColors.background }]}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <Image
            source={require('../../../../assets/logo.png')}
            style={styles.headerLogo}
            resizeMode="cover"
          />
          <View>
            <Text style={[styles.headerBrand, { color: a11yColors.textPrimary, fontSize: scaleFont(22) }]}>
              Tempera
            </Text>
            <Text style={[styles.headerSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
              Cozinha Inclusiva & Assistiva
            </Text>
          </View>
        </View>

        <TouchableOpacity testID="feed-create-button" style={styles.createBtn} onPress={handleCreatePress} activeOpacity={0.8}>
          <PlusIcon size={16} color="#0C0A09" />
          <Text style={[styles.createBtnText, { fontSize: scaleFont(13) }]}>Criar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Barra de Pesquisa + Botão de Filtros */}
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <SearchIcon size={18} color={a11yColors.textSecondary} />
            <TextInput
              testID="feed-search-input"
              style={[styles.searchInput, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}
              placeholder="Buscar receitas, ingredientes ou tags..."
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          <TouchableOpacity
            testID="feed-filter-toggle"
            style={[
              styles.filterToggleBtn,
              highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
              (showFiltersPanel || activeFiltersCount > 0) && styles.filterToggleBtnActive,
              highContrastMode && (showFiltersPanel || activeFiltersCount > 0) && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
            ]}
            onPress={() => setShowFiltersPanel((prev) => !prev)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.filterToggleText,
                highContrastMode && {
                  color: showFiltersPanel || activeFiltersCount > 0 ? '#09090B' : a11yColors.textPrimary,
                },
              ]}
            >
              Filtros
            </Text>
            {activeFiltersCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Painel Expansível de Filtros Avançados */}
        {showFiltersPanel && (
          <View
            style={[
              styles.filtersPanel,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={styles.filtersPanelHeader}>
              <Text style={[styles.filtersPanelTitle, { color: a11yColors.textPrimary }]}>Refinar Receitas</Text>
              {activeFiltersCount > 0 && (
                <TouchableOpacity onPress={clearAllFilters} activeOpacity={0.7}>
                  <Text style={[styles.clearFiltersLink, highContrastMode && { color: '#FFA94D' }]}>
                    Limpar tudo
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={[styles.filterGroupTitle, { color: a11yColors.textSecondary }]}>Ordenar por</Text>
            <View style={styles.filterWrap}>
              {SORT_OPTIONS.map((option) => {
                const selected = sortBy === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.filterPill,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                      selected && styles.filterPillSelected,
                      highContrastMode && selected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                    ]}
                    onPress={() => setSortBy(option.value)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        highContrastMode && { color: a11yColors.textPrimary },
                        selected && styles.filterPillTextSelected,
                        highContrastMode && selected && { color: '#09090B' },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterGroupTitle, { color: a11yColors.textSecondary }]}>Refeição</Text>
            <View style={styles.filterWrap}>
              {MEAL_CATEGORY_FILTERS.map((meal) => {
                const selected = selectedMeal === meal;
                return (
                  <TouchableOpacity
                    key={meal}
                    style={[
                      styles.filterPill,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                      selected && styles.filterPillSelected,
                      highContrastMode && selected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                    ]}
                    onPress={() => setSelectedMeal(selected ? null : meal)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        highContrastMode && { color: a11yColors.textPrimary },
                        selected && styles.filterPillTextSelected,
                        highContrastMode && selected && { color: '#09090B' },
                      ]}
                    >
                      {meal}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterGroupTitle, { color: a11yColors.textSecondary }]}>Dificuldade</Text>
            <View style={styles.filterWrap}>
              {DIFFICULTY_FILTERS.map((diff) => {
                const selected = selectedDifficulty === diff.id;
                return (
                  <TouchableOpacity
                    key={diff.id}
                    style={[
                      styles.filterPill,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                      selected && styles.filterPillSelected,
                      highContrastMode && selected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                    ]}
                    onPress={() => setSelectedDifficulty(selected ? null : diff.id)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        highContrastMode && { color: a11yColors.textPrimary },
                        selected && styles.filterPillTextSelected,
                        highContrastMode && selected && { color: '#09090B' },
                      ]}
                    >
                      {diff.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterGroupTitle, { color: a11yColors.textSecondary }]}>Tempo Máximo</Text>
            <View style={styles.filterWrap}>
              {MAX_TIME_FILTERS.map((item) => {
                const selected = selectedMaxTime === item.minutes;
                return (
                  <TouchableOpacity
                    key={item.minutes}
                    style={[
                      styles.filterPill,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                      selected && styles.filterPillSelected,
                      highContrastMode && selected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                    ]}
                    onPress={() => setSelectedMaxTime(selected ? null : item.minutes)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        highContrastMode && { color: a11yColors.textPrimary },
                        selected && styles.filterPillTextSelected,
                        highContrastMode && selected && { color: '#09090B' },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterGroupTitle, { color: a11yColors.textSecondary }]}>Dieta & Destaques</Text>
            <View style={styles.filterWrap}>
              {EXTRA_FILTER_TAGS.map((tag) => {
                const selected = selectedTags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[
                      styles.filterPill,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                      selected && styles.filterPillHighlight,
                      highContrastMode && selected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                    ]}
                    onPress={() => toggleTagFilter(tag)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        highContrastMode && { color: a11yColors.textPrimary },
                        selected && styles.filterPillTextHighlight,
                        highContrastMode && selected && { color: '#09090B' },
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Aviso de modo offline no Feed quando API estiver inacessível */}
        {isOfflineFallback && (
          <View
            style={[
              styles.offlineFallbackBanner,
              highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
            ]}
          >
            <Text
              style={[
                styles.offlineFallbackText,
                { fontSize: scaleFont(12) },
                highContrastMode && { color: '#FDE68A' },
              ]}
            >
              Sem internet ou servidor indisponível · Exibindo receitas locais salvas.
            </Text>
            <TouchableOpacity
              onPress={() => loadData(true)}
              activeOpacity={0.8}
              style={[
                styles.offlineRetryBtn,
                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
              ]}
            >
              <Text style={styles.offlineRetryBtnText}>Atualizar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Recomendação da IA (ForYou) */}
        {forYouRecipe && !hasActiveSearchOrFilters && (
          <TouchableOpacity
            testID="feed-for-you-card"
            style={[
              styles.forYouCard,
              { backgroundColor: a11yColors.surface, borderColor: highContrastMode ? '#FED74C' : a11yColors.border },
            ]}
            onPress={() => onNavigateToRecipe(forYouRecipe.id)}
            activeOpacity={0.85}
          >
            <View style={[styles.forYouBadge, { justifyContent: 'space-between' }]}>
              <View style={styles.forYouBadgeLeft}>
                <ChefHatIcon size={14} color="#0C0A09" />
                <Text style={styles.forYouBadgeText}>RECOMENDAÇÃO DO DIA</Text>
              </View>
              {hasRecipeVideo(forYouRecipe) && (
                <View style={styles.videoPill}>
                  <PlayIcon size={10} color="#FFFFFF" />
                  <Text style={styles.videoPillText}>VÍDEO</Text>
                </View>
              )}
            </View>

            {resolveMediaUrl(forYouRecipe.imageUrl) ? (
              <Image
                source={{ uri: resolveMediaUrl(forYouRecipe.imageUrl)! }}
                style={styles.forYouImage}
              />
            ) : (
              <View style={[styles.forYouImage, styles.imgPlaceholder, highContrastMode && { backgroundColor: a11yColors.surfaceMuted }]}>
                <ChefHatIcon size={32} color={a11yColors.textPrimary} />
              </View>
            )}

            <View style={styles.forYouDetails}>
              <Text style={[styles.forYouTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(17) }]} numberOfLines={2}>
                {forYouRecipe.title}
              </Text>
              <Text style={[styles.forYouDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]} numberOfLines={2}>
                {forYouRecipe.description}
              </Text>

              <View style={styles.forYouMetaRow}>
                <View style={styles.metaItem}>
                  <ClockIcon size={13} color={a11yColors.textSecondary} />
                  <Text style={[styles.metaItemText, { color: a11yColors.textSecondary }]}>
                    {forYouRecipe.estimatedTimeMinutes} min
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <FlameIcon size={13} color={a11yColors.textSecondary} />
                  <Text style={[styles.metaItemText, { color: a11yColors.textSecondary }]}>
                    {forYouRecipe.nutrition?.calories || '320 kcal'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <ChefHatIcon size={13} color={a11yColors.textSecondary} />
                  <Text style={[styles.metaItemText, { color: a11yColors.textSecondary }]}>
                    {formatDifficulty(forYouRecipe.difficultyLevel)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.forYouCta,
                    highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                  ]}
                >
                  <Text style={styles.forYouCtaText}>Cozinhar agora</Text>
                  <ArrowRightIcon size={12} color="#0C0A09" />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* Chips Rápidos Horizontais */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          <TouchableOpacity
            style={[
              styles.catChip,
              highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
              activeFiltersCount === 0 && styles.catChipSelected,
              highContrastMode && activeFiltersCount === 0 && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
            ]}
            onPress={() => {
              setSelectedTags([]);
              setSelectedMeal(null);
              setSelectedDifficulty(null);
              setSelectedMaxTime(null);
              setSortBy('default');
            }}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.catText,
                highContrastMode && { color: a11yColors.textPrimary },
                activeFiltersCount === 0 && styles.catTextSelected,
                highContrastMode && activeFiltersCount === 0 && { color: '#09090B' },
              ]}
            >
              Todas
            </Text>
          </TouchableOpacity>
          {EXTRA_FILTER_TAGS.map((tag) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.catChip,
                  highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                  isSelected && styles.catChipSelected,
                  highContrastMode && isSelected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                ]}
                onPress={() => toggleTagFilter(tag)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.catText,
                    highContrastMode && { color: a11yColors.textPrimary },
                    isSelected && styles.catTextSelected,
                    highContrastMode && isSelected && { color: '#09090B' },
                  ]}
                >
                  {tag}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Lista de Receitas */}
        <View style={styles.listHeader}>
          <Text style={[styles.listTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(18) }]}>
            {hasActiveSearchOrFilters ? 'Receitas Filtradas' : 'Todas as Receitas'}
          </Text>
          <Text style={[styles.listCount, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
            {filteredRecipes.length} disponíveis{sortBy !== 'default' && activeSortLabel ? ` · ${activeSortLabel}` : ''}
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: a11yColors.textSecondary }]}>
              Carregando pratos do catálogo...
            </Text>
          </View>
        ) : filteredRecipes.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <SearchIcon size={36} color={a11yColors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: a11yColors.textPrimary }]}>Nenhuma receita encontrada</Text>
            <Text style={[styles.emptySub, { color: a11yColors.textSecondary }]}>
              Tente buscar com outros termos ou limpar os filtros aplicados.
            </Text>
            {hasActiveSearchOrFilters && (
              <TouchableOpacity
                style={[
                  styles.clearEmptyBtn,
                  highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                ]}
                onPress={clearAllFilters}
                activeOpacity={0.8}
              >
                <Text style={styles.clearEmptyBtnText}>Limpar Filtros</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.recipesList}>
            {filteredRecipes.map((item) => {
              const cardImageUri = resolveMediaUrl(item.imageUrl);
              const showVideoBadge = hasRecipeVideo(item);
              const cleanTags = (item.tags ?? [])
                .map((t) => formatRecipeTag(t))
                .filter(Boolean)
                .slice(0, 2);

              return (
                <View
                  key={item.id}
                  style={[
                    styles.recipeCard,
                    { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                  ]}
                >
                  <TouchableOpacity
                    testID="feed-recipe-card"
                    style={styles.recipeCardMain}
                    onPress={() => onNavigateToRecipe(item.id)}
                    activeOpacity={0.8}
                  >
                    {cardImageUri ? (
                      <Image source={{ uri: cardImageUri }} style={styles.cardImage} />
                    ) : (
                      <View style={[styles.cardImage, styles.imgPlaceholder, highContrastMode && { backgroundColor: a11yColors.surfaceMuted }]}>
                        <ChefHatIcon size={24} color={a11yColors.textPrimary} />
                      </View>
                    )}

                    <View style={styles.cardContent}>
                      <View style={styles.cardTitleRow}>
                        <Text
                          style={[
                            styles.cardTitle,
                            { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
                          ]}
                          numberOfLines={2}
                        >
                          {item.title}
                        </Text>
                      </View>

                      <View style={styles.cardBadgesRow}>
                        <View
                          style={[
                            styles.miniBadge,
                            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                          ]}
                        >
                          <ClockIcon size={11} color={a11yColors.textPrimary} />
                          <Text style={[styles.miniBadgeText, highContrastMode && { color: a11yColors.textPrimary }]}>
                            {item.estimatedTimeMinutes} min
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.miniBadge,
                            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                          ]}
                        >
                          <ChefHatIcon size={11} color={a11yColors.textPrimary} />
                          <Text style={[styles.miniBadgeText, highContrastMode && { color: a11yColors.textPrimary }]}>
                            {formatDifficulty(item.difficultyLevel)}
                          </Text>
                        </View>
                        {typeof item.averageRating === 'number' && item.averageRating > 0 && (
                          <View
                            style={[
                              styles.miniBadge,
                              highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                            ]}
                          >
                            <StarIcon size={11} color={highContrastMode ? '#FED74C' : '#F57820'} />
                            <Text style={[styles.miniBadgeText, highContrastMode && { color: a11yColors.textPrimary }]}>
                              {item.averageRating.toFixed(1)}
                            </Text>
                          </View>
                        )}
                        {showVideoBadge && (
                          <View style={styles.videoMiniBadge}>
                            <PlayIcon size={10} color="#FFFFFF" />
                            <Text style={styles.videoMiniBadgeText}>Vídeo</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.cardTagsRow}>
                        {cleanTags.map((t, i) => (
                          <View
                            key={`${t}-${i}`}
                            style={[
                              styles.tagPill,
                              highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24', borderWidth: 1 },
                            ]}
                          >
                            <Text style={[styles.tagPillText, highContrastMode && { color: '#FDE68A' }]}>{t}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    testID={`feed-fav-${item.id}`}
                    style={[
                      styles.favMiniBtn,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                      favorites[item.id] && styles.favMiniBtnActive,
                      highContrastMode && favorites[item.id] && { backgroundColor: '#2A1215', borderColor: '#F87171' },
                    ]}
                    onPress={() => handleToggleFavorite(item.id)}
                    disabled={Boolean(togglingFavIds[item.id])}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel={favorites[item.id] ? 'Remover dos Pratos Salvos' : 'Salvar receita'}
                  >
                    <HeartIcon
                      size={16}
                      color={favorites[item.id] ? (highContrastMode ? '#F87171' : '#DC2626') : highContrastMode ? '#E4E4E7' : '#4B5563'}
                      filled={Boolean(favorites[item.id])}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Customizado com Nano Chef para Visitantes */}
      <GuestCreateRecipeModal
        visible={isGuestCreateModalVisible}
        onClose={() => setIsGuestCreateModalVisible(false)}
        onCreateAccount={() => {
          setIsGuestCreateModalVisible(false);
          navigateToAuth('Register');
        }}
        onLogin={() => {
          setIsGuestCreateModalVisible(false);
          navigateToAuth('Login');
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 3,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
    overflow: 'hidden',
  },
  headerBrand: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#787878',
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  createBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 110,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0C0A09',
  },
  filterToggleBtn: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingHorizontal: 12,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  filterToggleBtnActive: {
    backgroundColor: '#FED74C',
  },
  filterToggleText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#F57820',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  filtersPanel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  filtersPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filtersPanelTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0C0A09',
  },
  clearFiltersLink: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F57820',
  },
  filterGroupTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#787878',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterPill: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  filterPillSelected: {
    backgroundColor: '#FED74C',
  },
  filterPillHighlight: {
    backgroundColor: '#F57820',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0C0A09',
  },
  filterPillTextSelected: {
    fontWeight: '900',
  },
  filterPillTextHighlight: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  forYouCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  forYouBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    gap: 6,
  },
  forYouBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0C0A09',
  },
  forYouBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  videoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EA580C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  videoPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  forYouImage: {
    width: '100%',
    height: 160,
  },
  imgPlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  forYouDetails: {
    padding: 14,
    gap: 6,
  },
  forYouTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
  },
  forYouDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 17,
  },
  forYouMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItemText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  forYouCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  forYouCtaText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  catScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  catChipSelected: {
    backgroundColor: '#FED74C',
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  catTextSelected: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
  },
  listCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#787878',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: '#787878',
    fontWeight: '600',
  },
  emptyBox: {
    paddingVertical: 36,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 16,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  emptySub: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  clearEmptyBtn: {
    marginTop: 4,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  clearEmptyBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  recipesList: {
    gap: 12,
  },
  recipeCard: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  recipeCardMain: {
    flex: 1,
    flexDirection: 'row',
  },
  cardImage: {
    width: 100,
    height: 106,
  },
  cardContent: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
    flex: 1,
    paddingRight: 38,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  favMiniBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 5,
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favMiniBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  cardBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  miniBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0C0A09',
  },
  videoMiniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  videoMiniBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tagPill: {
    backgroundColor: '#DCFCE7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  offlineFallbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  offlineFallbackText: {
    flex: 1,
    fontWeight: '700',
    color: '#92400E',
  },
  offlineRetryBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  offlineRetryBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0C0A09',
  },
});
