'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Clock,
  Star,
  Flame,
  Heart,
  RefreshCw,
  ChefHat,
  Play,
  ArrowUpDown,
} from 'lucide-react';
import type { Recipe } from '../../types/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import {
  RECIPE_SORT_OPTIONS,
  formatCalories,
  hasRecipeVideo,
  type RecipeSortOption,
} from './feedConstants';

interface FeedRecipeGridProps {
  searchQuery: string;
  isLoading: boolean;
  totalRecipesCount: number;
  filteredRecipes: Recipe[];
  favorites: Record<string, boolean>;
  sortBy: RecipeSortOption;
  onSortByChange: (sortBy: RecipeSortOption) => void;
  onToggleFavorite: (e: React.MouseEvent, recipeId: string) => void;
  onClearAllFilters: () => void;
}

/**
 * Grade de receitas da página principal de Feed com estados de carregamento, vazio e cards interativos.
 */
export default function FeedRecipeGrid({
  searchQuery,
  isLoading,
  totalRecipesCount,
  filteredRecipes,
  favorites,
  sortBy,
  onSortByChange,
  onToggleFavorite,
  onClearAllFilters,
}: FeedRecipeGridProps) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-black text-[#0C0A09] font-display">
          {searchQuery ? `Resultados para "${searchQuery}"` : 'Explorar Receitas'} ({filteredRecipes.length})
        </h2>

        <label className="inline-flex items-center gap-2 bg-white neo-border-sm neo-shadow-sm rounded-xl px-3 py-2 text-xs font-black text-[#0C0A09] font-display">
          <ArrowUpDown className="w-3.5 h-3.5 text-[#F57820] shrink-0" aria-hidden="true" />
          <span className="text-[#787878] hidden sm:inline">Ordenar:</span>
          <select
            aria-label="Ordenar receitas"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as RecipeSortOption)}
            className="bg-transparent border-0 text-xs font-black text-[#0C0A09] font-display focus:outline-none cursor-pointer pr-1"
          >
            {RECIPE_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isLoading && totalRecipesCount === 0 ? (
        <div className="bg-white neo-border neo-shadow rounded-3xl p-10 text-center space-y-3">
          <RefreshCw className="w-10 h-10 text-[#F57820] mx-auto animate-spin" />
          <p className="text-sm font-black text-[#0C0A09] font-display">
            Carregando receitas...
          </p>
        </div>
      ) : filteredRecipes.length === 0 ? (
        <div className="bg-white neo-border neo-shadow rounded-3xl p-10 text-center space-y-3">
          <ChefHat className="w-12 h-12 text-[#F57820] mx-auto" />
          <h3 className="text-lg font-black text-[#0C0A09] font-display">
            Nenhuma receita encontrada para os filtros aplicados
          </h3>
          <p className="text-xs text-[#787878] max-w-md mx-auto">
            Tente limpar a pesquisa ou selecionar outra categoria para descobrir novas delícias culinárias.
          </p>
          <button
            onClick={onClearAllFilters}
            className="bg-[#FED74C] text-[#0C0A09] font-black text-xs px-4 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer"
          >
            Limpar Todos os Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe) => (
            <div
              key={recipe.id}
              className="group bg-white neo-border neo-shadow-sm rounded-3xl overflow-hidden flex flex-col hover:scale-101 hover:shadow-xl transition-all duration-300 ease-out animate-in fade-in slide-in-from-bottom-2"
            >
              {/* IMAGEM DO CARD COM BADGES */}
              <div className="relative w-full h-48 bg-[#FFF9F2] overflow-hidden">
                {resolveMediaUrl(recipe.imageUrl) ? (
                  <Image
                    src={resolveMediaUrl(recipe.imageUrl)!}
                    alt={recipe.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    referrerPolicy="no-referrer"
                    unoptimized
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#FED74C]/40 gap-1.5 px-4 text-center">
                    <ChefHat className="w-10 h-10 text-[#F57820]" />
                    <span className="text-[11px] font-black text-[#0C0A09]/70 font-display line-clamp-1">
                      {recipe.title}
                    </span>
                  </div>
                )}

                {/* BADGE DE VÍDEO DISPONÍVEL */}
                {hasRecipeVideo(recipe) && (
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-2 py-0.5 text-[10px] font-black text-[#0C0A09]">
                    <Play className="h-3 w-3 fill-[#0C0A09]" />
                    <span>Vídeo</span>
                  </div>
                )}

                {/* BOTÃO DE FAVORITO */}
                <button
                  onClick={(e) => onToggleFavorite(e, recipe.id)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-white/90 backdrop-blur-xs neo-border-sm flex items-center justify-center cursor-pointer hover:bg-white hover:scale-110 active:scale-90 transition-all duration-200"
                  aria-label="Favoritar"
                >
                  <Heart
                    className={`w-4 h-4 transition-all duration-300 ${
                      favorites[recipe.id]
                        ? 'text-[#DC2626] fill-[#DC2626] animate-[heart-pop_0.35s_ease-out]'
                        : 'text-[#0C0A09] group-hover:text-[#DC2626]'
                    }`}
                  />
                </button>

                {/* BADGE DE DIFICULDADE */}
                <div className="absolute bottom-3 left-3 bg-[#0C0A09]/80 backdrop-blur-xs text-white px-2.5 py-1 rounded-lg text-[10px] font-black font-display uppercase tracking-wider transition-transform duration-300 group-hover:translate-x-1">
                  {recipe.difficultyLevel === 'BEGINNER' ? 'Fácil' : recipe.difficultyLevel === 'INTERMEDIATE' ? 'Médio' : 'Chef'}
                </div>
              </div>

              {/* CONTEÚDO DO CARD */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  {/* TAGS */}
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {recipe.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-black text-[#F57820] transition-colors duration-200 hover:bg-[#FED74C]"
                      >
                        {tag}
                      </span>
                    ))}
                    {recipe.country && (
                      <span className="bg-[#E0F2FE] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-black text-[#0C0A09]">
                        {recipe.country}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-black text-[#0C0A09] font-display line-clamp-2 leading-snug mb-2">
                    {recipe.title}
                  </h3>

                  <p className="text-xs text-[#787878] font-medium line-clamp-2 mb-4 leading-relaxed">
                    {recipe.description}
                  </p>
                  {recipe.sourceUrl && (
                    <a
                      href={recipe.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] font-bold text-[#0C0A09] underline underline-offset-2 mb-3 inline-block"
                    >
                      Fonte da receita
                    </a>
                  )}
                </div>

                <div>
                  {/* META INFO */}
                  <div className="flex items-center justify-between pt-3 neo-border-t text-xs font-black text-[#0C0A09] mb-4">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#F57820]" />
                      <span>{recipe.estimatedTimeMinutes} min</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
                      <span>{formatCalories(recipe.nutrition?.calories, 320)}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" />
                      <span>{recipe.averageRating ? recipe.averageRating.toFixed(1) : 'Sem nota'}</span>
                    </span>
                  </div>

                  {/* BOTÕES DE AÇÃO */}
                  <div className="grid gap-2">
                    <Link
                      href={`/recipes/${recipe.id}/`}
                      className="bg-[#F57820] hover:bg-[#D8620D] hover:-translate-y-0.5 hover:shadow-md text-white py-2.5 rounded-xl neo-border-sm font-display text-xs font-black text-center flex items-center justify-center gap-1 transition-all duration-200 active:translate-y-0"
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                      <span>Cozinhar</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
