'use client';

import React, { useState, useEffect } from 'react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import { MOCK_RECIPES } from '../../data/mockRecipes';
import type { Recipe } from '../../types/api';
import { toRecipe } from '../../components/feed/feedConstants';
import FeedPageHero from '../../components/feed/FeedPageHero';
import FeedSearchAndFilters from '../../components/feed/FeedSearchAndFilters';
import FeedRecipeGrid from '../../components/feed/FeedRecipeGrid';

export default function FeedPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [featuredRecipe, setFeaturedRecipe] = useState<Recipe | null>(null);
  const [forYouLabel, setForYouLabel] = useState<string>('Receitas para o seu momento');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>('Todas');
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  // Carregar receitas da API Fastify (ou fallback em caso de backend offline)
  const fetchRecipes = async () => {
    setIsLoading(true);
    try {
      // 1. Tenta buscar ForYou e lista de receitas
      const [forYouData, listData] = await Promise.allSettled([
        api.recipes.getForYou(),
        api.recipes.list({ limit: 50 }),
      ]);

      let loadedItems: Recipe[] = [];

      if (listData.status === 'fulfilled' && listData.value.items?.length > 0) {
        const apiItems = listData.value.items;
        const countryRecipes = MOCK_RECIPES.filter((recipe) => recipe.country).map(toRecipe);
        const apiTitles = new Set(apiItems.map((recipe) => recipe.title.trim().toLocaleLowerCase('pt-BR')));
        const combined = [
          ...apiItems,
          ...countryRecipes.filter((recipe) => !apiTitles.has(recipe.title.trim().toLocaleLowerCase('pt-BR'))),
        ];
        const seenIds = new Set<string>();
        loadedItems = combined.filter((recipe) => {
          if (!recipe?.id || seenIds.has(recipe.id)) return false;
          seenIds.add(recipe.id);
          return true;
        });
      } else {
        // Adaptar mock para o formato Recipe
        loadedItems = MOCK_RECIPES.map(toRecipe);
      }

      setRecipes(loadedItems);

      if (forYouData.status === 'fulfilled' && forYouData.value.items?.length > 0) {
        setFeaturedRecipe(forYouData.value.items[0]);
        setForYouLabel(forYouData.value.timeLabel || 'Receitas ideais para agora');
      } else {
        setFeaturedRecipe(loadedItems[0] || null);
      }

      if (tokenStorage.getToken()) {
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
      // Fallback gracioso com os dados locais
      const mockAsRecipe = MOCK_RECIPES.map(toRecipe);
      setRecipes(mockAsRecipe);
      setFeaturedRecipe(mockAsRecipe[0]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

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

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedCountry(null);
    setSelectedTag('Todas');
  };

  // Filtragem de receitas
  const filteredRecipes = recipes.filter((recipe) => {
    const matchSearch =
      searchQuery.trim() === '' ||
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients?.some((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchCategory =
      !selectedCategory ||
      recipe.tags.some((t) => t.toLowerCase().includes(selectedCategory.toLowerCase())) ||
      recipe.title.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchCountry = !selectedCountry || recipe.country === selectedCountry;

    let matchTag = true;
    if (selectedTag === 'Rápidas') {
      matchTag = recipe.estimatedTimeMinutes <= 20;
    } else if (selectedTag !== 'Todas') {
      matchTag = recipe.tags.some((t) => t.toLowerCase().includes(selectedTag.toLowerCase()));
    }

    return matchSearch && matchCategory && matchCountry && matchTag;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HERO / RECEITA DO MOMENTO */}
        {featuredRecipe && !searchQuery && selectedTag === 'Todas' && !selectedCategory && !selectedCountry && (
          <FeedPageHero featuredRecipe={featuredRecipe} forYouLabel={forYouLabel} />
        )}

        {/* BARRA DE PESQUISA, FILTROS E CARROSSEL DE CATEGORIAS */}
        <FeedSearchAndFilters
          recipes={recipes}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          selectedCountry={selectedCountry}
          selectedTag={selectedTag}
          isLoading={isLoading}
          onSearchQueryChange={setSearchQuery}
          onSelectCategory={setSelectedCategory}
          onSelectCountry={setSelectedCountry}
          onSelectTag={setSelectedTag}
          onRefresh={fetchRecipes}
        />

        {/* GRADE DE RECEITAS */}
        <FeedRecipeGrid
          searchQuery={searchQuery}
          isLoading={isLoading}
          totalRecipesCount={recipes.length}
          filteredRecipes={filteredRecipes}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onClearAllFilters={handleClearAllFilters}
        />
      </main>
    </div>
  );
}
