'use client';

import React from 'react';
import {
  Sparkles,
  Search,
  Clock,
  Star,
  X,
  ArrowRight,
  ArrowLeft,
  Camera,
  Mic,
  Utensils,
  History,
  TrendingUp,
} from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';
import type { RecipeItem } from '../../data/mockRecipes';
import {
  FEED_SCREEN_CATEGORIES,
  FEED_SCREEN_FILTER_OPTIONS,
  type CategoryItem,
} from './feedConstants';

interface FeedSearchTabProps {
  searchQuery: string;
  selectedCategory: CategoryItem | null;
  selectedTagFilter: string | null;
  recentSearches: string[];
  filteredRecipes: RecipeItem[];
  onSearchChange: (query: string) => void;
  onSelectCategory: (category: CategoryItem) => void;
  onClearSelectedCategory: () => void;
  onToggleTagFilter: (tag: string) => void;
  onClearAllFilters: () => void;
  onSelectRecipe: (recipe: RecipeItem) => void;
  onNavigateToAiFridge: () => void;
}

function RecipeCardsGrid({
  recipes,
  gridClassName,
  onSelectRecipe,
}: {
  recipes: RecipeItem[];
  gridClassName: string;
  onSelectRecipe: (recipe: RecipeItem) => void;
}) {
  return (
    <div className={gridClassName}>
      {recipes.map((recipe) => (
        <div
          key={recipe.id}
          onClick={() => onSelectRecipe(recipe)}
          className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-2 hover:shadow-2xl active:scale-98 transition-all duration-300 flex flex-col justify-between"
        >
          <div className="h-48 w-full relative neo-border-b bg-zinc-800 overflow-hidden">
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3">
              <span className="bg-white/90 backdrop-blur-xs neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#0C0A09]" />
                <span>{recipe.time}</span>
              </span>

              <span className="bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                <Star className="w-3 h-3 text-[#0C0A09] fill-[#0C0A09]" />
                <span>{recipe.rating}</span>
              </span>
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-[#F57820] uppercase tracking-wider font-display block mb-1">
                {recipe.category}
              </span>

              <h3 className="text-lg font-black text-[#0C0A09] font-display leading-snug mb-2.5 group-hover:text-[#F57820] transition-colors line-clamp-2">
                {recipe.title}
              </h3>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {recipe.tags.slice(0, 3).map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-bold text-[#0C0A09]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t-2 border-zinc-100 flex items-center justify-between">
              <span className="text-xs font-bold text-[#4A4A4A]">
                {recipe.difficulty} • {recipe.calories}
              </span>

              <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3.5 py-1.5 rounded-xl neo-border-sm transition-all duration-200 font-display flex items-center gap-1">
                <span>Ver Prato</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Aba de pesquisa adaptativa, filtros de restrições e páginas de categoria do FeedScreen.
 */
export default function FeedSearchTab({
  searchQuery,
  selectedCategory,
  selectedTagFilter,
  recentSearches,
  filteredRecipes,
  onSearchChange,
  onSelectCategory,
  onClearSelectedCategory,
  onToggleTagFilter,
  onClearAllFilters,
  onSelectRecipe,
  onNavigateToAiFridge,
}: FeedSearchTabProps) {
  return (
    <div className="flex flex-col gap-8 animate-spring-pop">
      {/* SE UMA CATEGORIA FOI SELECIONADA, EXIBE A PÁGINA EXCLUSIVA DA CATEGORIA */}
      {selectedCategory ? (
        <div className="flex flex-col gap-6 animate-page-enter">
          {/* BOTÃO VOLTAR */}
          <div className="flex items-center justify-between">
            <button
              onClick={onClearSelectedCategory}
              className="inline-flex items-center gap-2 bg-white neo-border-sm px-4 py-2.5 rounded-xl text-xs font-black font-display text-[#0C0A09] hover:bg-[#FED74C] active:scale-95 transition-all duration-200 cursor-pointer neo-shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para Categorias Populares</span>
            </button>

            <button
              onClick={onClearAllFilters}
              className="text-xs font-bold text-[#F57820] hover:underline cursor-pointer"
            >
              Limpar Todos os Filtros ✕
            </button>
          </div>

          {/* HERO BANNER DA CATEGORIA SELECIONADA */}
          <div className="relative w-full min-h-[220px] sm:min-h-[260px] neo-border neo-shadow-lg rounded-3xl overflow-hidden flex flex-col justify-end p-6 sm:p-8 group">
            <img
              src={selectedCategory.img}
              alt={selectedCategory.name}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />

            <div className="relative z-10">
              <span className="bg-[#FED74C] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-full text-xs font-black uppercase font-display inline-block mb-2">
                {selectedCategory.tag}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white font-display tracking-tight drop-shadow-md mb-2">
                {selectedCategory.name}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-zinc-200 max-w-xl leading-relaxed mb-4">
                {selectedCategory.description}
              </p>

              <span className="bg-white/90 backdrop-blur-xs text-[#0C0A09] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold font-display inline-flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-[#F57820]" />
                <span>{filteredRecipes.length} receitas disponíveis nesta categoria</span>
              </span>
            </div>
          </div>

          {/* LISTA DE RECEITAS DA CATEGORIA */}
          {filteredRecipes.length > 0 ? (
            <RecipeCardsGrid
              recipes={filteredRecipes}
              gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2"
              onSelectRecipe={onSelectRecipe}
            />
          ) : (
            <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 text-center flex flex-col items-center justify-center">
              <div className="w-20 h-20 mb-3 flex items-center justify-center">
                <NanoMascot scale={0.42} showSweat={false} hatTilted={false} isFloating eyesOpen />
              </div>
              <h4 className="text-2xl font-black text-[#0C0A09] font-display mb-2">
                Nenhuma receita cadastrada especificamente nesta subcategoria ainda!
              </h4>
              <button
                onClick={onClearAllFilters}
                className="bg-[#0C0A09] text-white hover:bg-[#F57820] font-black text-xs sm:text-sm px-6 py-3 rounded-xl neo-border-sm font-display transition-colors cursor-pointer mt-4"
              >
                Ver Todas as Receitas
              </button>
            </div>
          )}
        </div>
      ) : (
        /* PÁGINA PRINCIPAL DO HUB DE PESQUISA */
        <>
          {/* HERO SEARCH BAR ESTILO IFOOD */}
          <div className="bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[10px] font-black bg-[#FED74C] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-full uppercase tracking-wider font-display">
                  Hub de Busca Adaptativa
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display tracking-tight mt-1">
                  O que você quer cozinhar hoje?
                </h2>
              </div>
              <div className="w-12 h-12 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center font-black text-xl flex-shrink-0">
                <Search className="w-6 h-6 text-[#0C0A09]" />
              </div>
            </div>

            {/* INPUT DE PESQUISA COM RECURSOS VETORIAIS E LIMPEZA COMPLETA */}
            <div className="relative flex items-center w-full mb-4">
              <Search className="absolute left-4 w-5 h-5 text-[#787878] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar pratos, ingredientes (ex: Frango, Salmão, Risoto, Panqueca)..."
                className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm pl-12 pr-32 py-4 rounded-2xl font-bold text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-all duration-200"
              />

              <div className="absolute right-3 flex items-center gap-1.5 z-20">
                {(searchQuery || selectedTagFilter) && (
                  <button
                    onClick={onClearAllFilters}
                    className="w-7 h-7 bg-red-100 hover:bg-red-200 border border-red-400 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer active:scale-90 transition-transform"
                    title="Limpar busca e filtros"
                  >
                    <X className="w-4 h-4 text-red-600" />
                  </button>
                )}
                <button
                  onClick={() => onSearchChange('Frango')}
                  className="p-2 bg-[#E0F2FE] hover:bg-[#BAE6FD] neo-border-sm rounded-xl cursor-pointer active:scale-95 transition-all"
                  title="Busca por voz"
                >
                  <Mic className="w-4 h-4 text-[#0284C7]" />
                </button>
                <button
                  onClick={() => onSearchChange('Salmão')}
                  className="p-2 bg-[#FED74C] hover:bg-[#F57820] hover:text-white neo-border-sm rounded-xl cursor-pointer active:scale-95 transition-all"
                  title="Busca por foto"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* BOTÃO VISÍVEL DE LIMPAR TUDO CASO HAJA FILTRO */}
            {(searchQuery || selectedTagFilter) && (
              <div className="flex items-center justify-between bg-[#FFF9F2] neo-border-sm p-3 rounded-2xl mb-3">
                <span className="text-xs font-bold text-[#0C0A09]">
                  Filtro ativo: <span className="font-black text-[#F57820]">&quot;{searchQuery || selectedTagFilter}&quot;</span>
                </span>
                <button
                  onClick={onClearAllFilters}
                  className="bg-[#F57820] text-white neo-border-sm px-3 py-1 rounded-xl text-xs font-black font-display cursor-pointer hover:bg-red-600 transition-colors"
                >
                  Limpar Busca ✕
                </button>
              </div>
            )}

            {/* BUSCAS RECENTES */}
            {recentSearches.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="text-xs font-black text-[#787878] uppercase font-display flex items-center gap-1">
                  <History className="w-3.5 h-3.5" />
                  <span>Recentes:</span>
                </span>
                {recentSearches.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSearchChange(item)}
                    className="bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 hover:scale-105 active:scale-95"
                  >
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* FILTROS RÁPIDOS DE SAÚDE & DIETA */}
          <div className="bg-white neo-border neo-shadow rounded-3xl p-6">
            <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#F57820]" />
              <span>Restrições & Filtros em Alta</span>
            </h3>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={onClearAllFilters}
                className={`px-4 py-2 rounded-xl text-xs font-black font-display neo-border-sm transition-all duration-200 whitespace-nowrap cursor-pointer hover:scale-105 active:scale-95 ${!selectedTagFilter
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                  : 'bg-[#FFF9F2] text-[#4A4A4A] hover:text-[#0C0A09]'
                  }`}
              >
                Todas as Restrições
              </button>

              {FEED_SCREEN_FILTER_OPTIONS.slice(1).map((filter) => {
                const isSelected = selectedTagFilter === filter;
                return (
                  <button
                    key={filter}
                    onClick={() => onToggleTagFilter(filter)}
                    className={`px-4 py-2 rounded-xl text-xs font-black font-display neo-border-sm transition-all duration-200 whitespace-nowrap cursor-pointer hover:scale-105 active:scale-95 ${isSelected
                      ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                      : 'bg-[#FFF9F2] text-[#4A4A4A] hover:text-[#0C0A09]'
                      }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CATEGORIAS POPULARES ESTILO IFOOD - AO CLICAR ABRE A PÁGINA DA CATEGORIA */}
          {!searchQuery && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-[#F57820]" />
                  <span>Categorias Culinárias Populares</span>
                </h3>
                <span className="text-xs font-bold text-[#787878]">Toque no card para abrir a categoria</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {FEED_SCREEN_CATEGORIES.map((cat, idx) => (
                  <div
                    key={idx}
                    onClick={() => onSelectCategory(cat)}
                    className="relative border-3 neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-1.5 hover:scale-103 active:scale-95 transition-all duration-300 min-h-[160px] sm:min-h-[170px] flex flex-col justify-between p-4 group"
                  >
                    <img
                      src={cat.img}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10 transition-opacity" />

                    <div className="relative z-10">
                      <span className="text-[10px] font-black uppercase text-[#0C0A09] bg-[#FED74C] neo-border-sm px-2.5 py-0.5 rounded-md inline-block font-display">
                        {cat.tag}
                      </span>
                    </div>

                    <div className="relative z-10">
                      <h4 className="text-base sm:text-lg font-black text-white font-display leading-snug drop-shadow-md group-hover:text-[#FED74C] transition-colors">
                        {cat.name}
                      </h4>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RESULTADOS DA PESQUISA / FILTROS */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display flex items-center gap-2">
                <span>Pratos Encontrados</span>
                {(searchQuery || selectedTagFilter) && (
                  <button
                    onClick={onClearAllFilters}
                    className="text-xs font-bold text-[#F57820] underline ml-2 cursor-pointer"
                  >
                    Limpar Filtros ✕
                  </button>
                )}
              </h3>
              <span className="text-xs font-bold text-[#787878] bg-white neo-border-sm px-3 py-1 rounded-full">
                {filteredRecipes.length} receitas
              </span>
            </div>

            {filteredRecipes.length > 0 ? (
              <RecipeCardsGrid
                recipes={filteredRecipes}
                gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                onSelectRecipe={onSelectRecipe}
              />
            ) : (
              <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 text-center flex flex-col items-center justify-center animate-spring-pop">
                <div className="w-20 h-20 mb-3 flex items-center justify-center">
                  <NanoMascot scale={0.42} showSweat={false} hatTilted={false} isFloating eyesOpen />
                </div>
                <h4 className="text-2xl font-black text-[#0C0A09] font-display mb-2">
                  Nenhuma receita encontrada para essa busca!
                </h4>
                <p className="text-xs sm:text-sm font-semibold text-[#0C0A09] opacity-90 max-w-md mb-6">
                  Que tal tentar buscar por termos como &quot;Frango&quot;, &quot;Salmão&quot; ou usar a nossa Geladeira IA com ingredientes disponíveis?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={onClearAllFilters}
                    className="bg-[#0C0A09] text-white hover:bg-[#F57820] font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm font-display transition-colors cursor-pointer"
                  >
                    Limpar Pesquisa
                  </button>
                  <button
                    onClick={onNavigateToAiFridge}
                    className="bg-white text-[#0C0A09] hover:bg-[#FFF9F2] font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm font-display transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#F57820]" />
                    <span>Usar Geladeira IA</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
