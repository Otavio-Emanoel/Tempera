'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ChefHat,
  Check,
  ArrowRight,
  Clock,
  RefreshCw,
  AlertCircle,
  Refrigerator,
} from 'lucide-react';
import { api } from '../../services/api';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import { sortMatchedRecipesByEase } from '../feed/feedConstants';
import type { DifficultyLevel, MatchedRecipe } from '../../types/api';

const INITIAL_INGREDIENTS = [
  'Ovos',
  'Tomate',
  'Frango',
  'Batata',
  'Cebola',
  'Azeite',
  'Abobrinha',
  'Queijo',
];

function formatDifficulty(level: DifficultyLevel): string {
  if (level === 'BEGINNER') return 'Fácil';
  if (level === 'INTERMEDIATE') return 'Médio';
  return 'Chef';
}

/**
 * Widget interativo de busca real por ingredientes no banco de receitas do Tempera.
 */
export default function GoalFridgeSimulator() {
  const [availableIngredients, setAvailableIngredients] = useState<string[]>(INITIAL_INGREDIENTS);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(['Ovos', 'Tomate']);
  const [customIngredient, setCustomIngredient] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [matchedRecipes, setMatchedRecipes] = useState<MatchedRecipe[]>([]);

  const toggleIngredient = (item: string) => {
    setSearchError(null);
    if (selectedIngredients.includes(item)) {
      setSelectedIngredients(selectedIngredients.filter((i) => i !== item));
    } else {
      setSelectedIngredients([...selectedIngredients, item]);
    }
  };

  const handleAddCustomIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    const item = customIngredient.trim();
    if (!item) return;
    if (!availableIngredients.includes(item)) {
      setAvailableIngredients([...availableIngredients, item]);
    }
    if (!selectedIngredients.includes(item)) {
      setSelectedIngredients([...selectedIngredients, item]);
    }
    setCustomIngredient('');
    setSearchError(null);
  };

  const handleSearchRecipes = async () => {
    if (selectedIngredients.length === 0) {
      setSearchError('Selecione pelo menos um ingrediente para buscar receitas.');
      return;
    }

    setIsSearching(true);
    setSearchError(null);

    try {
      const response = await api.recipes.matchByIngredients(selectedIngredients, 6);
      setMatchedRecipes(sortMatchedRecipesByEase(response.items || []));
      setHasSearched(true);
    } catch (err: unknown) {
      setSearchError(
        sanitizeErrorMessage(
          err,
          'Não foi possível buscar receitas agora. Tente novamente em instantes.',
          'carregar-receita'
        )
      );
      setMatchedRecipes([]);
      setHasSearched(true);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <section id="simulador" className="w-full bg-[#FFFFFF] neo-border-y py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center">
        <div className="bg-[#F57820] text-white neo-border neo-shadow px-6 py-2 rounded-2xl mb-4 font-display font-black text-sm uppercase flex items-center gap-2">
          <Refrigerator className="w-4 h-4" />
          <span>Busca por Ingredientes</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight mb-4">
          O que tem na sua geladeira hoje?
        </h2>

        <p className="text-sm sm:text-base text-[#4A4A4A] font-medium max-w-2xl mb-8">
          Selecione ou digite os ingredientes disponíveis e encontre receitas reais do nosso catálogo sem desperdício!
        </p>

        {/* Seleção de Ingredientes */}
        <div className="w-full bg-[#FFF9F2] neo-border neo-shadow rounded-3xl p-6 sm:p-8 mb-8 text-left">
          <label className="text-xs sm:text-sm font-black text-[#0C0A09] font-display block mb-3">
            1. Selecione os ingredientes disponíveis:
          </label>

          <div className="flex flex-wrap gap-2.5 mb-6">
            {availableIngredients.map((item) => {
              const active = selectedIngredients.includes(item);
              return (
                <button
                  type="button"
                  key={item}
                  onClick={() => toggleIngredient(item)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black neo-border-sm transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                      : 'bg-white text-[#787878] hover:text-[#0C0A09]'
                  }`}
                >
                  {active ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <span>+</span>}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>

          {/* Adicionar Ingrediente Customizado */}
          <form onSubmit={handleAddCustomIngredient} className="flex gap-2 mb-6">
            <input
              type="text"
              value={customIngredient}
              onChange={(e) => setCustomIngredient(e.target.value)}
              placeholder="Outro ingrediente (ex: Espinafre, Molho de Tomate)..."
              className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:border-[#F57820]"
            />
            <button
              type="submit"
              className="bg-[#0C0A09] text-white font-black px-5 py-2.5 rounded-xl neo-border-sm text-xs sm:text-sm font-display cursor-pointer hover:bg-[#F57820] transition-colors"
            >
              + Adicionar
            </button>
          </form>

          {/* Botão de Buscar Receitas Reais */}
          <button
            type="button"
            onClick={handleSearchRecipes}
            disabled={isSearching || selectedIngredients.length === 0}
            aria-busy={isSearching}
            className="w-full bg-[#F57820] hover:bg-[#D8620D] disabled:opacity-60 disabled:cursor-not-allowed active:scale-98 text-white font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2"
          >
            {isSearching ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Buscando receitas...</span>
              </>
            ) : (
              <>
                <Search className="w-5 h-5" />
                <span>Buscar Receitas agora</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {/* ESTADO DE ERRO */}
        {searchError && (
          <div className="w-full bg-[#FEE2E2] text-[#991B1B] neo-border rounded-3xl p-6 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-[#DC2626]" />
              <div>
                <h3 className="font-black text-sm font-display">Não foi possível concluir a busca</h3>
                <p className="text-xs sm:text-sm font-medium mt-0.5">{searchError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSearchRecipes}
              className="bg-white text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer hover:bg-[#FED74C] shrink-0"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* ESTADO VAZIO */}
        {hasSearched && !isSearching && !searchError && matchedRecipes.length === 0 && (
          <div className="w-full bg-[#FFF9F2] neo-border neo-shadow rounded-3xl p-8 text-center">
            <ChefHat className="w-10 h-10 text-[#F57820] mx-auto mb-3" />
            <h3 className="text-xl font-black text-[#0C0A09] font-display mb-2">
              Nenhuma receita encontrada com essa combinação
            </h3>
            <p className="text-xs sm:text-sm text-[#4A4A4A] font-medium max-w-md mx-auto">
              Experimente selecionar mais ingredientes básicos como Ovos, Tomate, Cebola ou Frango para encontrar opções compatíveis no catálogo.
            </p>
          </div>
        )}

        {/* RESULTADOS REAIS DO BANCO DE DADOS */}
        {matchedRecipes.length > 0 && (
          <div className="w-full space-y-4 text-left animate-spring-pop">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
                {matchedRecipes.length}{' '}
                {matchedRecipes.length === 1 ? 'receita encontrada' : 'receitas encontradas'}
              </h3>
              <Link
                href="/feed"
                className="text-xs sm:text-sm font-black text-[#F57820] hover:underline font-display flex items-center gap-1"
              >
                <span>Ver catálogo completo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {matchedRecipes.map((recipe) => {
                const matchPct = Math.max(0, Math.min(100, Math.round(recipe.matchPercentage || 0)));
                return (
                  <article
                    key={recipe.id}
                    className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="bg-[#0C0A09] text-[#FED74C] text-xs font-black px-3 py-1 rounded-full font-display">
                          {matchPct}% compatível
                        </span>

                        <div className="flex items-center gap-2">
                          <span className="bg-white px-2.5 py-1 rounded-xl neo-border-sm font-bold text-xs flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{recipe.estimatedTimeMinutes} min</span>
                          </span>
                          <span className="bg-white px-2.5 py-1 rounded-xl neo-border-sm font-bold text-xs flex items-center gap-1">
                            <ChefHat className="w-3.5 h-3.5" />
                            <span>{formatDifficulty(recipe.difficultyLevel)}</span>
                          </span>
                        </div>
                      </div>

                      <h4 className="text-xl font-black text-[#0C0A09] font-display mb-1.5">
                        {recipe.title}
                      </h4>

                      {recipe.description && (
                        <p className="text-xs sm:text-sm font-medium text-[#0C0A09]/80 line-clamp-2 mb-4">
                          {recipe.description}
                        </p>
                      )}

                      {recipe.matchedIngredients?.length > 0 && (
                        <div className="mb-3">
                          <span className="text-[11px] font-black uppercase tracking-wider text-[#0C0A09] font-display block mb-1.5">
                            Você já tem ({recipe.matchedIngredients.length}):
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {recipe.matchedIngredients.slice(0, 5).map((ing) => (
                              <span
                                key={ing}
                                className="bg-white text-xs font-bold px-2.5 py-1 rounded-lg neo-border-sm flex items-center gap-1"
                              >
                                <Check className="w-3 h-3 text-[#16A34A]" />
                                <span>{ing}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {recipe.missingIngredients?.length > 0 && (
                        <div>
                          <span className="text-[11px] font-black uppercase tracking-wider text-[#0C0A09]/75 font-display block mb-1.5">
                            Faltam ({recipe.missingIngredients.length}):
                          </span>
                          <p className="text-xs font-semibold text-[#0C0A09]/85">
                            {recipe.missingIngredients.slice(0, 4).join(', ')}
                            {recipe.missingIngredients.length > 4 ? '...' : ''}
                          </p>
                        </div>
                      )}
                    </div>

                    <Link
                      href={`/recipes/${recipe.id}`}
                      className="w-full bg-white hover:bg-[#FFF9F2] text-[#0C0A09] font-black text-xs sm:text-sm py-3 px-4 rounded-xl neo-border-sm neo-shadow-sm font-display flex items-center justify-center gap-2 transition-transform active:scale-95"
                    >
                      <span>Ver receita completa</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
