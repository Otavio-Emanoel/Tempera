'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Clock3, Plus, Search, X } from 'lucide-react';
import { ModalPortal } from '../common/ModalPortal';
import { MOCK_RECIPES, type RecipeItem } from '../../data/mockRecipes';
import {
  SLOTS,
  type DaySettings,
  type SlotModalState,
} from './mealPlannerConstants';

interface SlotRecipePickerModalProps {
  selectedSlot: SlotModalState;
  daySettings: DaySettings;
  isAssigningSlot: boolean;
  onSelectRecipe: (recipe: RecipeItem) => Promise<void> | void;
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

    if (!query) return MOCK_RECIPES;

    return MOCK_RECIPES.filter((recipe) =>
      `${recipe.title} ${recipe.time} ${recipe.calories}`
        .toLocaleLowerCase('pt-BR')
        .includes(query),
    );
  }, [recipeSearch]);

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
                placeholder="Pesquisar por nome, tempo ou calorias..."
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

            <p className="mt-2 text-xs font-semibold text-[#78716C]">
              {filteredRecipes.length}{' '}
              {filteredRecipes.length === 1
                ? 'receita encontrada'
                : 'receitas encontradas'}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {filteredRecipes.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredRecipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    type="button"
                    disabled={isAssigningSlot}
                    onClick={() => void onSelectRecipe(recipe)}
                    className="group flex min-w-0 gap-3 rounded-2xl border-2 border-[#E7E0D8] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#0C0A09] hover:shadow-[3px_3px_0_#0C0A09] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5F0E8] sm:h-28 sm:w-28">
                      <Image
                        src={recipe.imageUrl}
                        alt={recipe.title}
                        fill
                        sizes="112px"
                        className="object-cover transition duration-300 group-hover:scale-105"
                        unoptimized
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <h3 className="line-clamp-3 text-sm font-black leading-snug">
                        {recipe.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF9F2] px-2 py-1 text-[11px] font-bold text-[#68635D]">
                          <Clock3 className="h-3 w-3" />
                          {recipe.time}
                        </span>
                        <span className="rounded-lg bg-[#F1F8E7] px-2 py-1 text-[11px] font-bold text-[#4D7C0F]">
                          {recipe.calories}
                        </span>
                      </div>
                      <span className="mt-auto pt-3 text-xs font-black text-[#D8620D]">
                        {isAssigningSlot
                          ? 'Adicionando...'
                          : 'Adicionar ao cardápio →'}
                      </span>
                    </div>
                  </button>
                ))}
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
                <button
                  type="button"
                  onClick={() => setRecipeSearch('')}
                  className="mt-4 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-4 py-2 text-xs font-black"
                >
                  Limpar pesquisa
                </button>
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
