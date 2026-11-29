'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ChefHat,
  Clock,
  ArrowRight,
  Check,
  ShoppingCart,
  Search,
  X,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import {
  autoCategorizeIngredient,
  normalizeIngredientKey,
  sumOrCombineQuantities,
} from '../../utils/itemCatalog';
import type { MatchedRecipe, ShoppingItem } from '../../types/api';

const GUEST_SHOPPING_LIST_KEY = 'tempera_guest_shopping_list_v1';

function isUserAuthenticated(): boolean {
  if (tokenStorage.isGuest()) return false;
  const storage = tokenStorage as typeof tokenStorage & { isAuthenticated?: () => boolean };
  if (typeof storage.isAuthenticated === 'function') {
    return storage.isAuthenticated();
  }
  return Boolean(tokenStorage.getToken());
}

function formatDifficultyLabel(level?: string): string {
  switch (String(level || '').toUpperCase()) {
    case 'BEGINNER':
      return 'Iniciante';
    case 'INTERMEDIATE':
      return 'Intermediário';
    case 'ADVANCED':
      return 'Avançado';
    default:
      return level || 'Iniciante';
  }
}

function formatTagLabel(tag: string): string {
  return tag.replace(/^#+/, '').trim();
}

function addMissingIngredientsLocally(recipe: MatchedRecipe): number {
  const existingRaw = typeof window !== 'undefined' ? localStorage.getItem(GUEST_SHOPPING_LIST_KEY) : null;
  let items: ShoppingItem[] = [];
  if (existingRaw) {
    try {
      const parsed = JSON.parse(existingRaw);
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      items = [];
    }
  }

  const missingSet = new Set(
    recipe.missingIngredients.map((name) => normalizeIngredientKey(name) || name.toLowerCase().trim())
  );

  let addedCount = 0;
  for (const missingName of recipe.missingIngredients) {
    const key = normalizeIngredientKey(missingName) || missingName.toLowerCase().trim();
    const matchedRecipeIng = recipe.ingredients?.find(
      (ing) => (normalizeIngredientKey(ing.name) || ing.name.toLowerCase().trim()) === key
    );
    const qty = matchedRecipeIng?.quantity?.trim() || '1 un';
    const existing = items.find(
      (it) => (normalizeIngredientKey(it.name) || it.name.toLowerCase().trim()) === key
    );

    if (existing) {
      existing.quantity = existing.checked ? qty : sumOrCombineQuantities(existing.quantity, qty);
      existing.checked = false;
      existing.sourceRecipeId = recipe.id;
      existing.sourceRecipeTitle = recipe.title;
      addedCount += 1;
    } else if (missingSet.has(key)) {
      items.unshift({
        id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: missingName,
        quantity: qty,
        category: autoCategorizeIngredient(missingName),
        checked: false,
        sourceRecipeId: recipe.id,
        sourceRecipeTitle: recipe.title,
      });
      addedCount += 1;
    }
  }

  localStorage.setItem(GUEST_SHOPPING_LIST_KEY, JSON.stringify(items));
  const pendingCount = items.filter((i) => !i.checked).length;
  localStorage.setItem('tempera_unread_notifications', String(pendingCount));
  window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));

  return addedCount;
}

interface GeneratedAiRecipeCardProps {
  matchedRecipes: MatchedRecipe[];
  isSearching: boolean;
  searchNotice: string | null;
  searchError: string | null;
  onClose: () => void;
  onRetry?: () => void;
}

/**
 * Exibe a lista de receitas reais do catálogo compatíveis com os ingredientes da geladeira.
 */
export default function GeneratedAiRecipeCard({
  matchedRecipes,
  isSearching,
  searchNotice,
  searchError,
  onClose,
  onRetry,
}: GeneratedAiRecipeCardProps) {
  const [addingRecipeId, setAddingRecipeId] = useState<string | null>(null);
  const [cartFeedback, setCartFeedback] = useState<Record<string, { type: 'success' | 'error'; message: string }>>({});
  const [expandedStepsId, setExpandedStepsId] = useState<string | null>(null);

  const handleAddMissingToShoppingList = async (recipe: MatchedRecipe) => {
    if (recipe.missingIngredients.length === 0 || addingRecipeId) return;

    setAddingRecipeId(recipe.id);
    setCartFeedback((prev) => {
      const next = { ...prev };
      delete next[recipe.id];
      return next;
    });

    if (!isUserAuthenticated()) {
      try {
        const count = addMissingIngredientsLocally(recipe);
        setCartFeedback((prev) => ({
          ...prev,
          [recipe.id]: {
            type: 'success',
            message: `${count} ${count === 1 ? 'ingrediente faltante salvo' : 'ingredientes faltantes salvos'} na Lista de Compras!`,
          },
        }));
      } catch {
        setCartFeedback((prev) => ({
          ...prev,
          [recipe.id]: {
            type: 'error',
            message: 'Não foi possível salvar os ingredientes localmente.',
          },
        }));
      } finally {
        setAddingRecipeId(null);
      }
      return;
    }

    try {
      const res = await api.shoppingList.addRecipe({
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        selectedIngredients: recipe.missingIngredients,
      });
      const count = res?.addedCount ?? recipe.missingIngredients.length;
      setCartFeedback((prev) => ({
        ...prev,
        [recipe.id]: {
          type: 'success',
          message: `${count} ${count === 1 ? 'ingrediente faltante adicionado' : 'ingredientes faltantes adicionados'} à Lista de Compras!`,
        },
      }));
    } catch (err: unknown) {
      const msg = sanitizeErrorMessage(
        err,
        'Não foi possível adicionar os ingredientes faltantes agora.',
        'exportar'
      );
      setCartFeedback((prev) => ({
        ...prev,
        [recipe.id]: {
          type: 'error',
          message: msg,
        },
      }));
    } finally {
      setAddingRecipeId(null);
    }
  };

  if (isSearching) {
    return (
      <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-8 mb-8 text-center space-y-3">
        <div className="w-10 h-10 border-4 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin mx-auto" />
        <p className="font-display font-black text-sm text-[#0C0A09]">
          Buscando receitas no catálogo...
        </p>
        <p className="text-xs text-[#787878]">
          Comparando seus ingredientes com as receitas cadastradas no Tempera.
        </p>
      </div>
    );
  }

  return (
    <section data-testid="matched-recipes-list" className="mb-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg sm:text-xl font-black text-[#0C0A09] font-display">
            Receitas encontradas no catálogo
          </h2>
          <span className="bg-[#FED74C] neo-border-sm px-2.5 py-0.5 rounded-lg text-xs font-black text-[#0C0A09]">
            {matchedRecipes.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-xs font-bold text-[#787878] hover:text-[#DC2626] flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Limpar resultados</span>
        </button>
      </div>

      {searchNotice && (
        <div className="bg-[#FEF08A] neo-border-sm p-3.5 rounded-2xl text-xs font-bold text-[#0C0A09]">
          {searchNotice}
        </div>
      )}

      {searchError && (
        <div className="bg-[#FEE2E2] neo-border-sm p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#991B1B]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{searchError}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="bg-white text-[#0C0A09] px-3 py-1.5 rounded-xl neo-border-sm text-xs font-black cursor-pointer"
            >
              Tentar novamente
            </button>
          )}
        </div>
      )}

      {!searchError && matchedRecipes.length === 0 && (
        <div className="bg-white neo-border neo-shadow rounded-3xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF9F2] neo-border-sm flex items-center justify-center mx-auto">
            <Search className="w-5 h-5 text-[#F57820]" />
          </div>
          <h3 className="text-base font-black text-[#0C0A09] font-display">
            Nenhuma receita encontrada com esses ingredientes
          </h3>
          <p className="text-xs text-[#787878] max-w-md mx-auto">
            Tente selecionar outros ingredientes básicos (como Ovos, Frango, Tomate ou Arroz) ou explore todo o catálogo de receitas.
          </p>
          <Link
            href="/feed"
            className="inline-flex items-center gap-1.5 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black"
          >
            <span>Explorar receitas no Feed</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5">
        {matchedRecipes.map((recipe) => {
          const imageSrc = resolveMediaUrl(recipe.imageUrl);
          const feedback = cartFeedback[recipe.id];
          const cleanTags = (recipe.tags || []).map(formatTagLabel).filter(Boolean);
          const orderedSteps = [...(recipe.steps || [])]
            .map((step, idx) => ({
              ...step,
              order: typeof step.order === 'number' && step.order >= 1 ? step.order : idx + 1,
            }))
            .sort((a, b) => a.order - b.order);
          const isStepsExpanded = expandedStepsId === recipe.id;

          return (
            <article
              key={recipe.id}
              data-testid="matched-recipe-card"
              className="bg-white neo-border neo-shadow-lg rounded-3xl p-5 sm:p-6 space-y-4 animate-spring-pop"
            >
              <div className="flex flex-col sm:flex-row gap-4">
                {imageSrc ? (
                  <div className="relative w-full sm:w-40 h-40 sm:h-36 rounded-2xl neo-border-sm overflow-hidden bg-[#FFF9F2] shrink-0">
                    <Image
                      src={imageSrc}
                      alt={recipe.title}
                      fill
                      sizes="160px"
                      className="object-cover"
                      referrerPolicy="no-referrer"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="w-full sm:w-40 h-32 sm:h-36 rounded-2xl neo-border-sm bg-[#FFF9F2] flex items-center justify-center shrink-0">
                    <ChefHat className="w-10 h-10 text-[#F57820]" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black font-display ${
                        recipe.matchPercentage >= 70
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FED74C] text-[#0C0A09]'
                      }`}
                    >
                      {recipe.matchPercentage}% compatível ({recipe.matchedCount} de {recipe.ingredients?.length || recipe.matchedCount})
                    </span>

                    <div className="flex items-center gap-2 text-xs font-black text-[#0C0A09]">
                      <span className="flex items-center gap-1 bg-[#FFF9F2] neo-border-sm px-2.5 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5 text-[#F57820]" />
                        <span>{recipe.estimatedTimeMinutes} min</span>
                      </span>
                      <span className="flex items-center gap-1 bg-[#FFF9F2] neo-border-sm px-2.5 py-1 rounded-lg">
                        <ChefHat className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>{formatDifficultyLabel(recipe.difficultyLevel)}</span>
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg sm:text-xl font-black text-[#0C0A09] font-display leading-snug">
                    {recipe.title}
                  </h3>

                  {recipe.description && (
                    <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed line-clamp-2">
                      {recipe.description}
                    </p>
                  )}

                  {cleanTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {cleanTags.map((tag, idx) => (
                        <span
                          key={`${recipe.id}-tag-${idx}`}
                          className="bg-[#FFF9F2] neo-border-sm px-2.5 py-0.5 rounded-lg text-[11px] font-bold text-[#44403C]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* INGREDIENTES COMPATÍVEIS VS FALTANTES */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#0C0A09]/10">
                <div className="bg-[#DCFCE7]/40 neo-border-sm rounded-2xl p-3 space-y-1.5">
                  <span className="text-[11px] font-black uppercase text-[#15803D] font-display block">
                    Você já tem ({recipe.matchedIngredients.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {recipe.matchedIngredients.map((name, idx) => (
                      <span
                        key={`${recipe.id}-matched-${idx}`}
                        className="inline-flex items-center gap-1 bg-white neo-border-sm px-2 py-0.5 rounded-lg text-[11px] font-bold text-[#0C0A09]"
                      >
                        <Check className="w-3 h-3 text-[#16A34A]" />
                        <span>{name}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FFF9F2] neo-border-sm rounded-2xl p-3 space-y-1.5">
                  <span className="text-[11px] font-black uppercase text-[#B45309] font-display block">
                    {recipe.missingIngredients.length === 0
                      ? 'Ingredientes completos!'
                      : `Faltam (${recipe.missingIngredients.length})`}
                  </span>
                  {recipe.missingIngredients.length === 0 ? (
                    <p className="text-xs font-bold text-[#15803D]">
                      Você já tem todos os ingredientes desta receita!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {recipe.missingIngredients.map((name, idx) => (
                        <span
                          key={`${recipe.id}-missing-${idx}`}
                          className="bg-white neo-border-sm px-2 py-0.5 rounded-lg text-[11px] font-bold text-[#44403C]"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* PRÉVIA DE PASSOS (NUMERAÇÃO INICIANDO EM 1) */}
              {orderedSteps.length > 0 && isStepsExpanded && (
                <div className="bg-[#FFF9F2] neo-border-sm rounded-2xl p-4 space-y-2">
                  <h4 className="text-xs font-black text-[#0C0A09] font-display">
                    Passos de Preparo ({orderedSteps.length}):
                  </h4>
                  <div className="space-y-2">
                    {orderedSteps.map((step, idx) => (
                      <div key={`${recipe.id}-step-${idx}`} className="flex items-start gap-2.5 text-xs font-medium">
                        <span className="w-5 h-5 rounded-md bg-[#F57820] text-white font-black flex items-center justify-center shrink-0 text-[10px] font-display">
                          {step.order}
                        </span>
                        <p className="flex-1 leading-snug text-[#0C0A09]">{step.instruction}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {feedback && (
                <div
                  className={`neo-border-sm rounded-xl px-3.5 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  <span>{feedback.message}</span>
                  {feedback.type === 'success' && (
                    <Link href="/shopping-list" className="underline font-black text-[#0C0A09]">
                      Ver Lista de Compras →
                    </Link>
                  )}
                </div>
              )}

              {/* AÇÕES DA RECEITA */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#0C0A09]/10">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/recipes/${recipe.id}`}
                    className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                  >
                    <span>Ver Receita Completa</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  {orderedSteps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedStepsId(isStepsExpanded ? null : recipe.id)}
                      className="bg-white hover:bg-[#FFF9F2] text-[#0C0A09] px-3 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer"
                    >
                      {isStepsExpanded ? 'Ocultar passos' : `Ver passos (${orderedSteps.length})`}
                    </button>
                  )}
                </div>

                {recipe.missingIngredients.length > 0 && (
                  <button
                    type="button"
                    disabled={addingRecipeId === recipe.id}
                    onClick={() => handleAddMissingToShoppingList(recipe)}
                    className="bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] px-3.5 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 disabled:opacity-50"
                  >
                    <ShoppingCart className="w-3.5 h-3.5 text-[#F57820]" />
                    <span>
                      {addingRecipeId === recipe.id
                        ? 'Adicionando...'
                        : 'Adicionar faltantes à Lista de Compras'}
                    </span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
