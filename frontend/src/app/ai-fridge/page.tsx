'use client';

import React, { useState, useEffect } from 'react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import { useSessionGate } from '../../hooks/useSessionGate';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import type { MatchedRecipe } from '../../types/api';
import { MOCK_RECIPES } from '../../data/mockRecipes';
import { sortMatchedRecipesByEase, toRecipe } from '../../components/feed/feedConstants';
import {
  loadSavedCatalog,
  normalizeIngredientKey,
  type SavedItemEntry,
} from '../../utils/itemCatalog';
import AiFridgeHeaderBar from '../../components/ai-fridge/AiFridgeHeaderBar';
import IngredientWorkbenchCard from '../../components/ai-fridge/IngredientWorkbenchCard';
import GeneratedAiRecipeCard from '../../components/ai-fridge/GeneratedAiRecipeCard';
import IngredientSubstitutionCard from '../../components/ai-fridge/IngredientSubstitutionCard';

function matchLocalCatalogFallback(ingredients: string[]): MatchedRecipe[] {
  const searchedKeys = ingredients
    .map((item) => normalizeIngredientKey(item) || item.trim().toLowerCase())
    .filter(Boolean);

  if (searchedKeys.length === 0) return [];

  const localMatches = MOCK_RECIPES.map(toRecipe)
    .map((recipe) => {
      const matchedIngredients: string[] = [];
      const missingIngredients: string[] = [];

      for (const ing of recipe.ingredients) {
        const ingKey = normalizeIngredientKey(ing.name) || ing.name.trim().toLowerCase();
        const hasIng = searchedKeys.some((key) => ingKey.includes(key) || key.includes(ingKey));
        if (hasIng) {
          matchedIngredients.push(ing.name);
        } else {
          missingIngredients.push(ing.name);
        }
      }

      const total = recipe.ingredients.length || 1;
      return {
        ...recipe,
        steps: (recipe.steps || []).map((step, idx) => ({
          ...step,
          order: typeof step.order === 'number' && step.order >= 1 ? step.order : idx + 1,
        })),
        matchedIngredients,
        missingIngredients,
        matchPercentage: Math.round((matchedIngredients.length / total) * 100),
        matchedCount: matchedIngredients.length,
      };
    })
    .filter((item) => item.matchedCount > 0);

  return sortMatchedRecipesByEase(localMatches);
}

export default function AiFridgePage() {
  const gate = useSessionGate('guest-or-auth');
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [matchedRecipes, setMatchedRecipes] = useState<MatchedRecipe[]>([]);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  // Buscar receitas reais no banco de dados com base nos ingredientes selecionados
  const handleSearchRecipes = async () => {
    if (selectedIngredients.length === 0) return;

    setIsSearching(true);
    setHasSearched(true);
    setSearchNotice(null);
    setSearchError(null);

    try {
      const res = await api.recipes.matchByIngredients(selectedIngredients, 12);
      const normalizedItems = (res.items || []).map((item) => ({
        ...item,
        steps: (item.steps || []).map((step, idx) => ({
          ...step,
          order: typeof step.order === 'number' && step.order >= 1 ? step.order : idx + 1,
        })),
      }));
      setMatchedRecipes(sortMatchedRecipesByEase(normalizedItems));
    } catch (err: unknown) {
      const statusCode =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? Number((err as { statusCode?: unknown }).statusCode)
          : undefined;
      const errorCode =
        typeof err === 'object' && err !== null && 'errorCode' in err
          ? String((err as { errorCode?: unknown }).errorCode || '')
          : '';

      if (statusCode === 0 || errorCode === 'NETWORK_ERROR' || errorCode === 'OFFLINE_ERROR') {
        setSearchNotice('Sem conexão no momento: exibindo receitas compatíveis disponíveis no aplicativo.');
        setMatchedRecipes(matchLocalCatalogFallback(selectedIngredients));
      } else {
        setSearchError(
          sanitizeErrorMessage(
            err,
            'Não foi possível buscar receitas agora. Tente novamente.',
            'carregar-receita'
          )
        );
        setMatchedRecipes([]);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearResults = () => {
    setHasSearched(false);
    setMatchedRecipes([]);
    setSearchNotice(null);
    setSearchError(null);
  };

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

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        <AiFridgeHeaderBar />

        <IngredientWorkbenchCard
          selectedIngredients={selectedIngredients}
          catalog={catalog}
          isSearching={isSearching}
          onSelectedIngredientsChange={setSelectedIngredients}
          onCatalogChange={setCatalog}
          onSearchRecipes={handleSearchRecipes}
        />

        {hasSearched && (
          <GeneratedAiRecipeCard
            matchedRecipes={matchedRecipes}
            isSearching={isSearching}
            searchNotice={searchNotice}
            searchError={searchError}
            onClose={handleClearResults}
            onRetry={handleSearchRecipes}
          />
        )}

        <IngredientSubstitutionCard />
      </main>
    </div>
  );
}
