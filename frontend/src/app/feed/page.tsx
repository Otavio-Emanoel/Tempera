'use client';

import React, { useState, useEffect } from 'react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import { useSessionGate } from '../../hooks/useSessionGate';
import { MOCK_RECIPES } from '../../data/mockRecipes';
import type { DifficultyLevel, Recipe } from '../../types/api';
import {
  CATEGORIES,
  recipeMatchesMealCategory,
  recipeMatchesTagFilter,
  sortRecipes,
  toRecipe,
  type RecipeSortOption,
} from '../../components/feed/feedConstants';
import FeedPageHero from '../../components/feed/FeedPageHero';
import FeedSearchAndFilters from '../../components/feed/FeedSearchAndFilters';
import FeedRecipeGrid from '../../components/feed/FeedRecipeGrid';
import {
  formatRecipeTags,
  isSessionAuthenticated,
  normalizeTagToken,
} from '../../utils/recipeFormatting';

export default function FeedPage() {
  const gate = useSessionGate('guest-or-auth');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [featuredRecipe, setFeaturedRecipe] = useState<Recipe | null>(null);
  const [forYouLabel, setForYouLabel] = useState<string>('Receitas para o seu momento');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedMealCategory, setSelectedMealCategory] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | null>(null);
  const [selectedMaxTime, setSelectedMaxTime] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<RecipeSortOption>('default');
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  // Carregar receitas da API Fastify (ou fallback em caso de backend offline)
  const fetchRecipes = async () => {
    setIsLoading(true);
    try {
      const [forYouData, listData] = await Promise.allSettled([
        api.recipes.getForYou(),
        api.recipes.list({ limit: 50 }),
      ]);

      let loadedItems: Recipe[] = [];

      if (listData.status === 'fulfilled' && listData.value.items?.length > 0) {
        const apiItems = listData.value.items;
        const seenIds = new Set<string>();
        loadedItems = apiItems
          .filter((recipe) => {
            if (!recipe?.id || seenIds.has(recipe.id)) return false;
            seenIds.add(recipe.id);
            return true;
          })
          .map((recipe) => ({
            ...recipe,
            tags: formatRecipeTags(recipe.tags),
          }));
      } else {
        loadedItems = MOCK_RECIPES.map(toRecipe);
      }

      setRecipes(loadedItems);

      if (forYouData.status === 'fulfilled' && forYouData.value.items?.length > 0) {
        const hero = forYouData.value.items[0];
        setFeaturedRecipe({
          ...hero,
          tags: formatRecipeTags(hero.tags),
        });
        setForYouLabel(forYouData.value.timeLabel || 'Receitas ideais para agora');
      } else {
        setFeaturedRecipe(loadedItems[0] || null);
      }

      if (isSessionAuthenticated()) {
        try {
          const favRes = await api.favorites.list();
          const favMap: Record<string, boolean> = {};
          for (const favItem of favRes.items || []) {
            favMap[favItem.id] = true;
          }
          setFavorites(favMap);
        } catch {
          // Ignora falha ao hidratar favoritos
        }
      }
    } catch {
      const mockAsRecipe = MOCK_RECIPES.map(toRecipe);
      setRecipes(mockAsRecipe);
      setFeaturedRecipe(mockAsRecipe[0]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (gate.status !== 'authenticated' && gate.status !== 'guest') return;
    fetchRecipes();
  }, [gate.status]);

  // Alternar favorito
  const handleToggleFavorite = async (e: React.MouseEvent, recipeId: string) => {
    e.preventDefault();
    e.stopPropagation();

    const prevFav = Boolean(favorites[recipeId]);
    const isFav = !prevFav;
    setFavorites((prev) => ({ ...prev, [recipeId]: isFav }));

    try {
      const res = await api.favorites.toggle(recipeId);
      setFavorites((prev) => ({ ...prev, [recipeId]: Boolean(res.isFavorite) }));
    } catch {
      setFavorites((prev) => ({ ...prev, [recipeId]: prevFav }));
    }
  };

  const handleToggleTag = (tag: string) => {
    if (tag === 'Todas') {
      setSelectedTags([]);
      return;
    }
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedCountry(null);
    setSelectedTags([]);
    setSelectedMealCategory(null);
    setSelectedDifficulty(null);
    setSelectedMaxTime(null);
    setSortBy('default');
  };

  const hasAnyActiveFilter =
    Boolean(searchQuery.trim()) ||
    selectedTags.length > 0 ||
    Boolean(selectedCategory) ||
    Boolean(selectedCountry) ||
    Boolean(selectedMealCategory) ||
    Boolean(selectedDifficulty) ||
    Boolean(selectedMaxTime);

  const normalizedSearch = normalizeTagToken(searchQuery);

  const filteredRecipes = recipes.filter((recipe) => {
    const matchSearch =
      normalizedSearch === '' ||
      normalizeTagToken(recipe.title).includes(normalizedSearch) ||
      normalizeTagToken(recipe.description).includes(normalizedSearch) ||
      (recipe.tags ?? []).some((t) => normalizeTagToken(t).includes(normalizedSearch)) ||
      (recipe.ingredients ?? []).some((i) => normalizeTagToken(i.name).includes(normalizedSearch));

    let matchCategory = true;
    if (selectedCategory) {
      const catDef = CATEGORIES.find((c) => c.name === selectedCategory);
      const catToken = normalizeTagToken(selectedCategory);
      const catTagToken = catDef ? normalizeTagToken(catDef.tag) : '';
      matchCategory =
        (recipe.tags ?? []).some((t) => {
          const rt = normalizeTagToken(t);
          return rt.includes(catToken) || (catTagToken && rt.includes(catTagToken));
        }) || normalizeTagToken(recipe.title).includes(catToken);
    }

    const matchCountry = !selectedCountry || recipe.country === selectedCountry;
    const matchMeal = !selectedMealCategory || recipeMatchesMealCategory(recipe, selectedMealCategory);
    const matchDifficulty = !selectedDifficulty || recipe.difficultyLevel === selectedDifficulty;
    const matchMaxTime = !selectedMaxTime || (recipe.estimatedTimeMinutes ?? 30) <= selectedMaxTime;
    const matchTags =
      selectedTags.length === 0 ||
      selectedTags.every((tag) => recipeMatchesTagFilter(recipe, tag));

    return (
      matchSearch &&
      matchCategory &&
      matchCountry &&
      matchMeal &&
      matchDifficulty &&
      matchMaxTime &&
      matchTags
    );
  });

  const sortedFilteredRecipes = sortRecipes(filteredRecipes, sortBy);

  if (gate.status === 'checking' || gate.status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HERO / RECEITA DO MOMENTO */}
        {featuredRecipe && !hasAnyActiveFilter && (
          <FeedPageHero featuredRecipe={featuredRecipe} forYouLabel={forYouLabel} />
        )}

        {/* BARRA DE PESQUISA, FILTROS E CARROSSEL DE CATEGORIAS */}
        <FeedSearchAndFilters
          recipes={recipes}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          selectedCountry={selectedCountry}
          selectedTags={selectedTags}
          selectedMealCategory={selectedMealCategory}
          selectedDifficulty={selectedDifficulty}
          selectedMaxTime={selectedMaxTime}
          sortBy={sortBy}
          isLoading={isLoading}
          onSearchQueryChange={setSearchQuery}
          onSelectCategory={setSelectedCategory}
          onSelectCountry={setSelectedCountry}
          onToggleTag={handleToggleTag}
          onSelectMealCategory={setSelectedMealCategory}
          onSelectDifficulty={setSelectedDifficulty}
          onSelectMaxTime={setSelectedMaxTime}
          onSortByChange={setSortBy}
          onClearAllFilters={handleClearAllFilters}
          onRefresh={fetchRecipes}
        />

        {/* GRADE DE RECEITAS */}
        <FeedRecipeGrid
          searchQuery={searchQuery}
          isLoading={isLoading}
          totalRecipesCount={recipes.length}
          filteredRecipes={sortedFilteredRecipes}
          favorites={favorites}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          onToggleFavorite={handleToggleFavorite}
          onClearAllFilters={handleClearAllFilters}
        />
      </main>
    </div>
  );
}
