'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Clock3, Plus, Search, Utensils, X } from 'lucide-react';
import { ModalPortal } from '../common/ModalPortal';
import { api } from '../../services/api';
import { MOCK_RECIPES } from '../../data/mockRecipes';
import { toRecipe } from '../feed/feedConstants';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import type { Recipe } from '../../types/api';
import {
  SLOTS,
  type DaySettings,
  type SlotModalState,
} from './mealPlannerConstants';

interface SlotRecipePickerModalProps {
  selectedSlot: SlotModalState;
  daySettings: DaySettings;
  isAssigningSlot: boolean;
  onSelectRecipe: (recipe: Recipe) => Promise<void> | void;
  onClose: () => void;
}

export default function SlotRecipePickerModal({
  selectedSlot,
  daySettings,
  isAssigningSlot,
  onSelectRecipe,
  onClose,
}: SlotRecipePickerModalProps) {
  const [recipeSearch, setRecipeSearch] = useState('');
  const [catalogRecipes, setCatalogRecipes] = useState<Recipe[]>([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);

  const loadRecipes = useCallback(async () => {
    setIsLoadingRecipes(true);
    setIsOfflineFallback(false);
    try {
      const res = await api.recipes.list({ limit: 50 });
      setCatalogRecipes(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setCatalogRecipes(MOCK_RECIPES.map(toRecipe));
      setIsOfflineFallback(true);
    } finally {
      setIsLoadingRecipes(false);
    }
  }, []);

  useEffect(() => {
    void loadRecipes();
  }, [loadRecipes]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const filteredRecipes = useMemo(() => {
    const query = recipeSearch.trim().toLocaleLowerCase('pt-BR');

    if (!query) return catalogRecipes;

    return catalogRecipes.filter((recipe) => {
      const ingredientsText = (recipe.ingredients || []).map((ing) => ing.name).join(' ');
      const tagsText = (recipe.tags || []).join(' ');
      const caloriesText = recipe.nutrition?.calories || '';
      const searchable = `${recipe.title} ${recipe.description || ''} ${recipe.estimatedTimeMinutes} ${caloriesText} ${tagsText} ${ingredientsText}`
        .toLocaleLowerCase('pt-BR');
      return searchable.includes(query);
    });
  }, [catalogRecipes, recipeSearch]);

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Escolher receita para o cardápio"
        onClick={onClose}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0C0A09]/70 p-3 backdrop-blur-sm sm:p-6"
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border-2 border-[#0C0A09] bg-[#FFF9F2] shadow-[8px_8px_0_rgba(0,0,0,0.3)]"
        >
          <div className="border-b-2 border-[#0C0A09] bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E5] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#B84B0B]">
                  <Plus className="h-3.5 w-3.5" />
                  Nova refeição
                </div>
                <h2 className="text-xl font-black sm:text-2xl">
                  Encontre sua próxima receita
                </h2>
                <p className="mt-1 text-sm text-[#78716C]">
                  {daySettings[selectedSlot.day].label} ·{' '}
                  {
                    SLOTS.find((slot) => slot.key === selectedSlot.slot)?.label
                  }
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="rounded-xl border border-[#E7E0D8] bg-white p-2 transition hover:bg-[#FFF0E5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-[#0C0A09] bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-[#FED74C]">
              <Search className="h-5 w-5 shrink-0 text-[#78716C]" />
              <input
                type="search"
                value={recipeSearch}
                onChange={(event) => setRecipeSearch(event.target.value)}
                placeholder="Pesquisar por nome, ingrediente, tempo ou tag..."
                autoFocus
                className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[#A8A29E]"
              />
              {recipeSearch && (
                <button
                  type="button"
                  onClick={() => setRecipeSearch('')}
                  aria-label="Limpar pesquisa"
                  className="rounded-lg p-1 text-[#78716C] hover:bg-[#FFF9F2]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#78716C]">
                {isLoadingRecipes
                  ? 'Carregando catálogo de receitas...'
                  : `${filteredRecipes.length} ${filteredRecipes.length === 1 ? 'receita encontrada' : 'receitas encontradas'}`}
              </p>
              {isOfflineFallback && (
                <span className="rounded-lg bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
                  Sem conexão: exibindo receitas salvas no aplicativo
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {isLoadingRecipes ? (
              <div className="flex min-h-52 flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#0C0A09] border-t-[#F57820]" />
                <p className="text-sm font-bold text-[#78716C]">
                  Carregando receitas reais do catálogo...
                </p>
              </div>
            ) : filteredRecipes.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredRecipes.map((recipe) => {
                  const imageSrc = resolveMediaUrl(recipe.imageUrl);
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      disabled={isAssigningSlot}
                      onClick={() => void onSelectRecipe(recipe)}
                      className="group flex min-w-0 gap-3 rounded-2xl border-2 border-[#E7E0D8] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#0C0A09] hover:shadow-[3px_3px_0_#0C0A09] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5F0E8] sm:h-28 sm:w-28 flex items-center justify-center">
                        {imageSrc ? (
                          <Image
                            src={imageSrc}
                            alt={recipe.title}
                            fill
                            sizes="112px"
                            className="object-cover transition duration-300 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                            unoptimized
                          />
                        ) : (
                          <Utensils className="h-7 w-7 text-[#F57820]" />
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <h3 className="line-clamp-3 text-sm font-black leading-snug">
                          {recipe.title}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF9F2] px-2 py-1 text-[11px] font-bold text-[#68635D]">
                            <Clock3 className="h-3 w-3" />
                            {recipe.estimatedTimeMinutes || 20} min
                          </span>
                          {recipe.nutrition?.calories && (
                            <span className="rounded-lg bg-[#F1F8E7] px-2 py-1 text-[11px] font-bold text-[#4D7C0F]">
                              {recipe.nutrition.calories}
                            </span>
                          )}
                        </div>
                        <span className="mt-auto pt-3 text-xs font-black text-[#D8620D]">
                          {isAssigningSlot
                            ? 'Adicionando...'
                            : 'Adicionar ao cardápio →'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D6CEC5] bg-white/70 p-6 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E5]">
                  <Search className="h-5 w-5 text-[#F57820]" />
                </div>
                <h3 className="font-black">Nenhuma receita encontrada</h3>
                <p className="mt-1 max-w-xs text-sm text-[#78716C]">
                  Tente pesquisar por outro nome ou limpar os termos da
                  busca.
                </p>
                {recipeSearch ? (
                  <button
                    type="button"
                    onClick={() => setRecipeSearch('')}
                    className="mt-4 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-4 py-2 text-xs font-black"
                  >
                    Limpar pesquisa
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void loadRecipes()}
                    className="mt-4 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-4 py-2 text-xs font-black"
                  >
                    Recarregar catálogo
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#E7E0D8] bg-white px-5 py-4">
            <p className="text-xs text-[#78716C]">
              Escolha uma receita para preencher este horário.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border-2 border-[#0C0A09] px-4 py-2 text-xs font-black transition hover:bg-[#FFF9F2]"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
