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
  Clock,
  Flame,
  Coffee,
  ArrowUpDown,
  X,
} from 'lucide-react';
import type { DifficultyLevel, Recipe } from '../../types/api';
import {
  CATEGORIES,
  DIFFICULTY_FILTERS,
  FILTER_TAGS,
  MAX_TIME_FILTERS,
  MEAL_CATEGORY_FILTERS,
  RECIPE_SORT_OPTIONS,
  getCountryFlag,
  type RecipeSortOption,
} from './feedConstants';

interface FeedSearchAndFiltersProps {
  recipes: Recipe[];
  searchQuery: string;
  selectedCategory: string | null;
  selectedCountry: string | null;
  selectedTags: string[];
  selectedMealCategory: string | null;
  selectedDifficulty: DifficultyLevel | null;
  selectedMaxTime: number | null;
  sortBy: RecipeSortOption;
  isLoading: boolean;
  onSearchQueryChange: (query: string) => void;
  onSelectCategory: (category: string | null) => void;
  onSelectCountry: (country: string | null) => void;
  onToggleTag: (tag: string) => void;
  onSelectMealCategory: (meal: string | null) => void;
  onSelectDifficulty: (difficulty: DifficultyLevel | null) => void;
  onSelectMaxTime: (maxTime: number | null) => void;
  onSortByChange: (sortBy: RecipeSortOption) => void;
  onClearAllFilters: () => void;
  onRefresh: () => void;
}

/**
 * Barra de busca, popover de filtros (ordenação, refeição, dificuldade, tempo, dieta, país) e carrossel de categorias.
 */
export default function FeedSearchAndFilters({
  recipes,
  searchQuery,
  selectedCategory,
  selectedCountry,
  selectedTags,
  selectedMealCategory,
  selectedDifficulty,
  selectedMaxTime,
  sortBy,
  isLoading,
  onSearchQueryChange,
  onSelectCategory,
  onSelectCountry,
  onToggleTag,
  onSelectMealCategory,
  onSelectDifficulty,
  onSelectMaxTime,
  onSortByChange,
  onClearAllFilters,
  onRefresh,
}: FeedSearchAndFiltersProps) {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [popoverMaxHeight, setPopoverMaxHeight] = useState<number>(480);
  const [, startTransition] = useTransition();
  const filtersPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFiltersOpen) return;

    let rafId: number | null = null;
    const updateMaxHeight = () => {
      if (!filtersPopoverRef.current) return;
      const rect = filtersPopoverRef.current.getBoundingClientRect();
      const availableBelow = window.innerHeight - Math.max(rect.bottom, 64) - 20;
      setPopoverMaxHeight(Math.max(240, Math.min(availableBelow, 560)));
    };

    const scheduleHeightUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateMaxHeight();
      });
    };

    updateMaxHeight();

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
    window.addEventListener('resize', scheduleHeightUpdate);
    window.addEventListener('scroll', scheduleHeightUpdate, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', scheduleHeightUpdate);
      window.removeEventListener('scroll', scheduleHeightUpdate);
    };
  }, [isFiltersOpen]);

  const availableCountries = Array.from(
    new Set(recipes.map((recipe) => recipe.country).filter((country): country is string => Boolean(country)))
  ).sort((first, second) => first.localeCompare(second, 'pt-BR'));

  const activeFiltersCount =
    selectedTags.length +
    Number(Boolean(selectedCountry)) +
    Number(Boolean(selectedMealCategory)) +
    Number(Boolean(selectedDifficulty)) +
    Number(Boolean(selectedMaxTime)) +
    Number(sortBy !== 'default');

  const difficultyLabel = DIFFICULTY_FILTERS.find((d) => d.value === selectedDifficulty)?.label;
  const maxTimeLabel = MAX_TIME_FILTERS.find((t) => t.value === selectedMaxTime)?.label;
  const activeSortLabel = RECIPE_SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label;

  return (
    <>
      {/* BARRA DE PESQUISA & FILTROS */}
      <section className="mb-8 space-y-3">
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
                {activeFiltersCount > 0 && (
                  <span className="min-w-5 h-5 px-1 rounded-full bg-[#FED74C] flex items-center justify-center text-[10px]">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown className={`w-4 h-4 transition-transform ${isFiltersOpen ? 'rotate-180' : ''}`} />
              </button>

              {isFiltersOpen && (
                <div
                  id="recipe-filters-popover"
                  role="region"
                  aria-label="Filtros de receitas"
                  style={{ maxHeight: popoverMaxHeight }}
                  className="absolute right-0 top-full z-30 mt-2 w-[min(30rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain bg-white neo-border neo-shadow-lg rounded-2xl p-4 sm:p-5 space-y-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-sm font-black text-[#0C0A09]">Refinar receitas</h2>
                      <p className="mt-0.5 text-xs font-medium text-[#787878]">
                        Ordene e combine refeição, dificuldade, tempo, dieta e país.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {activeFiltersCount > 0 && (
                        <button
                          type="button"
                          onClick={onClearAllFilters}
                          className="text-xs font-black text-[#F57820] hover:underline cursor-pointer"
                        >
                          Limpar
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Fechar filtros"
                        onClick={() => setIsFiltersOpen(false)}
                        className="p-1 rounded-lg bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm text-[#0C0A09] cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* ORDENAR POR */}
                  <div>
                    <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#F57820]" /> Ordenar por
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {RECIPE_SORT_OPTIONS.map((option) => {
                        const isSelected = sortBy === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSortByChange(option.value)}
                            className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors active:scale-95 ${
                              isSelected ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FED74C]'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* REFEIÇÃO */}
                  <div>
                    <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                      <Coffee className="w-3.5 h-3.5 text-[#F57820]" /> Refeição
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {MEAL_CATEGORY_FILTERS.map((meal) => {
                        const isSelected = selectedMealCategory === meal;
                        return (
                          <button
                            key={meal}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectMealCategory(isSelected ? null : meal)}
                            className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors active:scale-95 ${
                              isSelected ? 'bg-[#F57820] text-white neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FED74C]'
                            }`}
                          >
                            {meal}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* DIFICULDADE E TEMPO MÁXIMO */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                        <Flame className="w-3.5 h-3.5 text-[#F57820]" /> Dificuldade
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {DIFFICULTY_FILTERS.map((diff) => {
                          const isSelected = selectedDifficulty === diff.value;
                          return (
                            <button
                              key={diff.value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onSelectDifficulty(isSelected ? null : diff.value)}
                              className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors active:scale-95 ${
                                isSelected ? 'bg-[#F57820] text-white neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FED74C]'
                              }`}
                            >
                              {diff.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                        <Clock className="w-3.5 h-3.5 text-[#F57820]" /> Tempo máximo
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {MAX_TIME_FILTERS.map((item) => {
                          const isSelected = selectedMaxTime === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onSelectMaxTime(isSelected ? null : item.value)}
                              className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors active:scale-95 ${
                                isSelected ? 'bg-[#F57820] text-white neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FED74C]'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* DIETA E ATRIBUTOS */}
                  <div>
                    <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                      <Filter className="w-3.5 h-3.5 text-[#F57820]" /> Dieta e destaques
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {FILTER_TAGS.map((tag) => {
                        const isSelected =
                          tag === 'Todas' ? selectedTags.length === 0 : selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onToggleTag(tag)}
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

                  {/* CULINÁRIAS DO MUNDO */}
                  {availableCountries.length > 0 && (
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
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CHIPS DE FILTROS ATIVOS */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase text-[#787878]">Ativos:</span>
            {sortBy !== 'default' && activeSortLabel && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#FED74C] px-2.5 py-1 text-xs font-black text-[#0C0A09] neo-border-sm">
                <span>Ordem: {activeSortLabel}</span>
                <button
                  type="button"
                  onClick={() => onSortByChange('default')}
                  aria-label="Restaurar ordenação padrão"
                  className="cursor-pointer hover:opacity-75"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedMealCategory && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#FED74C] px-2.5 py-1 text-xs font-black text-[#0C0A09] neo-border-sm">
                <span>{selectedMealCategory}</span>
                <button
                  type="button"
                  onClick={() => onSelectMealCategory(null)}
                  aria-label="Remover filtro de refeição"
                  className="cursor-pointer hover:opacity-75"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {difficultyLabel && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#FED74C] px-2.5 py-1 text-xs font-black text-[#0C0A09] neo-border-sm">
                <span>{difficultyLabel}</span>
                <button
                  type="button"
                  onClick={() => onSelectDifficulty(null)}
                  aria-label="Remover filtro de dificuldade"
                  className="cursor-pointer hover:opacity-75"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {maxTimeLabel && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#FED74C] px-2.5 py-1 text-xs font-black text-[#0C0A09] neo-border-sm">
                <span>{maxTimeLabel}</span>
                <button
                  type="button"
                  onClick={() => onSelectMaxTime(null)}
                  aria-label="Remover filtro de tempo"
                  className="cursor-pointer hover:opacity-75"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-xl bg-[#F57820] px-2.5 py-1 text-xs font-black text-white neo-border-sm"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => onToggleTag(tag)}
                  aria-label="Remover filtro ativo"
                  className="cursor-pointer hover:opacity-75"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {selectedCountry && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#E0F2FE] px-2.5 py-1 text-xs font-black text-[#0C0A09] neo-border-sm">
                <span>{getCountryFlag(selectedCountry)} {selectedCountry}</span>
                <button
                  type="button"
                  onClick={() => onSelectCountry(null)}
                  aria-label="Remover filtro de país"
                  className="cursor-pointer hover:opacity-75"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={onClearAllFilters}
              className="text-xs font-black text-[#F57820] hover:underline ml-1 cursor-pointer"
            >
              Limpar todos
            </button>
          </div>
        )}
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
