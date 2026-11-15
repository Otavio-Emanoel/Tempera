'use client';

import React, { useState, useEffect, useRef, useTransition } from 'react';
import Image from 'next/image';
import {
  Search,
  Utensils,
  Filter,
  RefreshCw,
  Globe2,
  ChevronDown,
} from 'lucide-react';
import type { Recipe } from '../../types/api';
import { CATEGORIES, FILTER_TAGS, getCountryFlag } from './feedConstants';

interface FeedSearchAndFiltersProps {
  recipes: Recipe[];
  searchQuery: string;
  selectedCategory: string | null;
  selectedCountry: string | null;
  selectedTag: string;
  isLoading: boolean;
  onSearchQueryChange: (query: string) => void;
  onSelectCategory: (category: string | null) => void;
  onSelectCountry: (country: string | null) => void;
  onSelectTag: (tag: string) => void;
  onRefresh: () => void;
}

/**
 * Barra de busca, popover de filtros (dieta/país) e carrossel de categorias gastronômicas.
 */
export default function FeedSearchAndFilters({
  recipes,
  searchQuery,
  selectedCategory,
  selectedCountry,
  selectedTag,
  isLoading,
  onSearchQueryChange,
  onSelectCategory,
  onSelectCountry,
  onSelectTag,
  onRefresh,
}: FeedSearchAndFiltersProps) {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [, startTransition] = useTransition();
  const filtersPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFiltersOpen) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const bodyPaddingRight = Number.parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${bodyPaddingRight + scrollbarWidth}px`;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!filtersPopoverRef.current?.contains(event.target as Node)) {
        setIsFiltersOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFiltersOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.paddingRight = previousBodyPaddingRight;
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFiltersOpen]);

  const availableCountries = Array.from(
    new Set(recipes.map((recipe) => recipe.country).filter((country): country is string => Boolean(country)))
  ).sort((first, second) => first.localeCompare(second, 'pt-BR'));

  return (
    <>
      {/* BARRA DE PESQUISA & FILTROS */}
      <section className="mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#787878] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Buscar receitas, ingredientes ou restrições alimentares"
              placeholder="Buscar por receita, ingrediente ou restrição (ex: Sem Glúten, Frango, Risoto)..."
              value={searchQuery}
              onChange={(e) => startTransition(() => onSearchQueryChange(e.target.value))}
              className={`w-full pl-11 ${searchQuery ? 'pr-20' : 'pr-4'} py-3.5 bg-white neo-border neo-shadow-sm rounded-2xl text-sm font-bold text-[#0C0A09] placeholder:text-[#787878] focus:outline-none focus:ring-2 focus:ring-[#0C0A09]`}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpar texto de busca"
                onClick={() => onSearchQueryChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-md cursor-pointer transition-colors"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              className="bg-white hover:bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-3.5 rounded-2xl font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap"
              title="Recarregar receitas"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <div className="relative shrink-0" ref={filtersPopoverRef}>
              <button
                type="button"
                aria-expanded={isFiltersOpen}
                aria-controls="recipe-filters-popover"
                onClick={() => setIsFiltersOpen((isOpen) => !isOpen)}
                className="bg-white hover:bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-3.5 rounded-2xl font-display text-xs font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
              >
                <Filter className="w-4 h-4 text-[#F57820]" />
                <span>Filtros</span>
                {(selectedTag !== 'Todas' || selectedCountry) && (
                  <span className="min-w-5 h-5 px-1 rounded-full bg-[#FED74C] flex items-center justify-center text-[10px]">
                    {Number(selectedTag !== 'Todas') + Number(Boolean(selectedCountry))}
                  </span>
                )}
                <ChevronDown className={`w-4 h-4 transition-transform ${isFiltersOpen ? 'rotate-180' : ''}`} />
              </button>

              {isFiltersOpen && (
                <div
                  id="recipe-filters-popover"
                  role="region"
                  aria-label="Filtros de receitas"
                  className="absolute right-0 top-full z-30 mt-2 w-[min(24rem,calc(100vw-2rem))] max-h-[min(70vh,34rem)] overflow-y-auto overscroll-contain bg-white neo-border neo-shadow-lg rounded-2xl p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h2 className="font-display text-sm font-black text-[#0C0A09]">Refinar receitas</h2>
                      <p className="mt-1 text-xs font-medium text-[#787878]">Combine preferências e culinárias.</p>
                    </div>
                    {(selectedTag !== 'Todas' || selectedCountry) && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTag('Todas');
                          onSelectCountry(null);
                        }}
                        className="text-xs font-black text-[#F57820] hover:underline cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>

                  <div className="mb-5">
                    <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                      <Filter className="w-3.5 h-3.5 text-[#F57820]" /> Dieta e tempo
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {FILTER_TAGS.map((tag) => {
                        const isSelected = selectedTag === tag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectTag(tag)}
                            className={`px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors active:scale-95 ${
                              isSelected ? 'bg-[#F57820] text-white neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FED74C]'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                      <Globe2 className="w-3.5 h-3.5 text-[#F57820]" /> Culinárias do mundo
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {['Todos os países', ...availableCountries].map((country) => {
                        const isAllCountries = country === 'Todos os países';
                        const isSelected = isAllCountries ? !selectedCountry : selectedCountry === country;
                        const recipeCount = isAllCountries
                          ? recipes.length
                          : recipes.filter((recipe) => recipe.country === country).length;
                        return (
                          <button
                            key={country}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectCountry(isAllCountries ? null : country)}
                            className={`min-w-0 px-2.5 py-2 rounded-xl neo-border-sm flex items-center gap-2 text-left cursor-pointer transition-colors active:scale-95 ${
                              isSelected ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FDE9D8]'
                            }`}
                          >
                            <span className="text-base leading-none" aria-hidden="true">
                              {isAllCountries ? '🌍' : getCountryFlag(country)}
                            </span>
                            <span className="min-w-0 flex-1 break-words text-xs font-black leading-tight">{country}</span>
                            <span className="text-[10px] font-bold text-[#787878]">{recipeCount}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CARROSSEL DE CATEGORIAS ESTILO IFOOD */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-black text-[#0C0A09] font-display flex items-center gap-2">
            <Utensils className="w-4 h-4 text-[#F57820]" />
            <span>Categorias Gastronômicas</span>
          </h2>
          {selectedCategory && (
            <button
              onClick={() => onSelectCategory(null)}
              className="text-xs font-black text-[#F57820] hover:underline cursor-pointer"
            >
              Limpar categoria ({selectedCategory})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.name;
            return (
              <div
                key={cat.name}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Filtrar por categoria ${cat.name}`}
                onClick={() => onSelectCategory(isSelected ? null : cat.name)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onSelectCategory(isSelected ? null : cat.name);
                  }
                }}
                className={`${cat.color} ${
                  isSelected ? 'ring-3 ring-[#0C0A09] scale-105 neo-shadow' : ''
                } neo-border neo-shadow-sm rounded-2xl p-2.5 flex flex-col items-center text-center cursor-pointer transition-all hover:scale-105 active:scale-95`}
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden neo-border-sm mb-2 relative bg-white shrink-0">
                  <Image src={cat.img} alt={cat.name} fill sizes="48px" className="object-cover" />
                </div>
                <span className="font-black text-[11px] text-[#0C0A09] font-display leading-tight line-clamp-1">
                  {cat.name}
                </span>
                <span className="text-[9px] font-bold text-[#F57820] tracking-tight mt-0.5">
                  {cat.tag}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
