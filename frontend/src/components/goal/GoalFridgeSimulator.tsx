'use client';

import React, { useState } from 'react';
import Image from 'next/image';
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
  X,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import { sortMatchedRecipesByEase } from '../feed/feedConstants';
import type { DifficultyLevel, MatchedRecipe } from '../../types/api';
import styles from './goal.module.css';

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

const QUICK_COMBOS = [
  { label: 'Café rápido', items: ['Ovos', 'Queijo'] },
  { label: 'Almoço leve', items: ['Frango', 'Abobrinha', 'Azeite'] },
  { label: 'Jantar caseiro', items: ['Batata', 'Cebola', 'Tomate'] },
];

function formatDifficulty(level: DifficultyLevel): string {
  if (level === 'BEGINNER') return 'Fácil';
  if (level === 'INTERMEDIATE') return 'Médio';
  return 'Chef';
}

/**
 * Widget interativo "Bancada do Chef" de busca real por ingredientes no banco de receitas do Tempera.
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
    setSelectedIngredients((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const applyCombo = (items: string[]) => {
    setSearchError(null);
    setAvailableIngredients((prev) => {
      const next = [...prev];
      for (const item of items) {
        if (!next.includes(item)) next.push(item);
      }
      return next;
    });
    setSelectedIngredients(items);
  };

  const handleClearIngredients = () => {
    setSelectedIngredients([]);
    setSearchError(null);
  };

  const handleAddCustomIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    const item = customIngredient.trim();
    if (!item) return;
    if (!availableIngredients.includes(item)) {
      setAvailableIngredients((prev) => [...prev, item]);
    }
    if (!selectedIngredients.includes(item)) {
      setSelectedIngredients((prev) => [...prev, item]);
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
    <section
      id="simulador"
      className={`${styles.paperGrid} w-full border-b-[3px] border-[#0C0A09] py-16 sm:py-20 px-4 sm:px-6 lg:px-8`}
    >
      <div className="max-w-6xl mx-auto">
        {/* Cabeçalho da seção */}
        <div className={`${styles.scrollReveal} flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10`}>
          <div>
            <div className="inline-flex items-center gap-2 bg-[#0C0A09] text-[#FED74C] border-2 border-[#0C0A09] px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider font-display mb-4">
              <Refrigerator className="w-4 h-4" aria-hidden="true" />
              <span>Bancada do Chef</span>
            </div>

            <h2 className={`${styles.sectionTitle} font-black text-[#0C0A09] font-display max-w-[18ch]`}>
              O que tem na sua geladeira hoje?
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#4A4A4A] font-medium max-w-md leading-relaxed">
            Monte sua bandeja com ingredientes reais e consulte o catálogo do Tempera na hora — sem cadastro, sem desperdício.
          </p>
        </div>

        {/* Bancada Interativa em 2 Colunas */}
        <div className={`${styles.brutalCard} bg-[#FFFFFF] rounded-3xl overflow-hidden mb-10`}>
          {/* Barra superior da janela */}
          <div className="bg-[#FED74C] border-b-[3px] border-[#0C0A09] px-5 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#0C0A09] font-display">
              1. Escolha seus ingredientes
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-black uppercase text-[#0C0A09] font-display hidden sm:inline">
                Sugestões:
              </span>
              {QUICK_COMBOS.map((combo) => (
                <button
                  key={combo.label}
                  type="button"
                  onClick={() => applyCombo(combo.items)}
                  className={`${styles.comboChip} bg-[#FFFFFF] text-[#0C0A09] border-2 border-[#0C0A09] px-2.5 py-1 rounded-lg text-[11px] font-black font-display transition-colors cursor-pointer`}
                >
                  {combo.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Coluna Esquerda: Seleção e input customizado */}
            <div className="lg:col-span-7 p-6 sm:p-8 border-b-[3px] lg:border-b-0 lg:border-r-[3px] border-[#0C0A09] flex flex-col justify-between gap-6">
              <div>
                <div className="flex flex-wrap gap-2.5 mb-6" role="group" aria-label="Ingredientes sugeridos">
                  {availableIngredients.map((item) => {
                    const active = selectedIngredients.includes(item);
                    return (
                      <button
                        type="button"
                        key={item}
                        aria-pressed={active}
                        onClick={() => toggleIngredient(item)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black font-display border-2 border-[#0C0A09] transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-2 ${
                          active
                            ? 'bg-[#FED74C] text-[#0C0A09] shadow-[3px_3px_0px_#0C0A09] -translate-y-0.5'
                            : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FEEFC3]'
                        }`}
                      >
                        {active ? (
                          <Check className="w-4 h-4 text-[#0C0A09]" aria-hidden="true" />
                        ) : (
                          <span aria-hidden="true" className="font-black text-base leading-none">+</span>
                        )}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Input de ingrediente personalizado */}
              <form onSubmit={handleAddCustomIngredient} className="flex flex-col gap-2">
                <label
                  htmlFor="goal-custom-ingredient"
                  className="text-xs font-black uppercase tracking-wider text-[#0C0A09] font-display"
                >
                  Adicionar outro ingrediente
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="goal-custom-ingredient"
                    type="text"
                    value={customIngredient}
                    onChange={(e) => setCustomIngredient(e.target.value)}
                    placeholder="Ex: Espinafre, Molho de Tomate, Atum..."
                    className="flex-1 min-h-[46px] bg-[#FFF9F2] border-2 border-[#0C0A09] px-4 py-2.5 rounded-xl font-semibold text-sm text-[#0C0A09] placeholder-[#68635D] focus-visible:outline-3 focus-visible:outline-[#F57820] focus-visible:outline-offset-1"
                  />
                  <button
                    type="submit"
                    className={`${styles.brutalBtnSm} ${styles.addIngBtn} min-h-[46px] font-black px-5 py-2.5 rounded-xl text-xs sm:text-sm font-display cursor-pointer whitespace-nowrap`}
                  >
                    + Adicionar
                  </button>
                </div>
              </form>
            </div>

            {/* Coluna Direita: Resumo da Bandeja + CTA */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-[#FFF9F2] flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="text-base sm:text-lg font-black text-[#0C0A09] font-display flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#0C0A09]" aria-hidden="true" />
                    <span>Sua Bandeja</span>
                  </h3>
                  <span className="bg-[#0C0A09] text-[#FED74C] text-xs font-black px-3 py-1 rounded-full font-display">
                    {selectedIngredients.length}{' '}
                    {selectedIngredients.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>

                {selectedIngredients.length === 0 ? (
                  <div className="bg-[#FFFFFF] border-2 border-dashed border-[#0C0A09] rounded-2xl p-5 text-center">
                    <p className="text-xs sm:text-sm font-bold text-[#4A4A4A]">
                      Nenhum ingrediente selecionado ainda. Clique nos itens ao lado ou adicione o que tiver na despensa.
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-wrap gap-2" aria-label="Ingredientes selecionados">
                    {selectedIngredients.map((item) => (
                      <li key={item}>
                        <button
                          type="button"
                          onClick={() => toggleIngredient(item)}
                          aria-label={`Remover ${item}`}
                          className={`${styles.trayChip} min-h-[38px] bg-[#FFFFFF] text-[#0C0A09] border-2 border-[#0C0A09] px-3 py-1.5 rounded-xl text-xs font-black font-display inline-flex items-center gap-1.5 shadow-[2px_2px_0px_#0C0A09] cursor-pointer transition-colors`}
                        >
                          <span>{item}</span>
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleSearchRecipes}
                  disabled={isSearching || selectedIngredients.length === 0}
                  aria-busy={isSearching}
                  className={`${styles.brutalBtn} min-h-[54px] w-full bg-[#F57820] hover:bg-[#FFA361] disabled:opacity-55 disabled:cursor-not-allowed text-[#0C0A09] font-black text-sm sm:text-base py-3.5 px-6 rounded-2xl font-display flex items-center justify-center gap-2 cursor-pointer`}
                >
                  {isSearching ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>Consultando catálogo...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5" aria-hidden="true" />
                      <span>Buscar Receitas agora</span>
                      <ArrowRight className="w-5 h-5" aria-hidden="true" />
                    </>
                  )}
                </button>

                {selectedIngredients.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearIngredients}
                    className="self-center min-h-[36px] px-3 py-1 text-xs font-black text-[#4A4A4A] hover:text-[#0C0A09] inline-flex items-center gap-1.5 underline decoration-2 underline-offset-4 cursor-pointer font-display"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Limpar seleção</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Estado de carregamento com skeletons estruturais */}
        {isSearching && (
          <div
            aria-live="polite"
            aria-label="Buscando receitas compatíveis"
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="bg-[#FFFFFF] neo-border neo-shadow rounded-3xl p-6 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className={`${styles.skeletonBlock} h-7 w-28 rounded-full`} />
                  <div className={`${styles.skeletonBlock} h-7 w-32 rounded-xl`} />
                </div>
                <div className={`${styles.skeletonBlock} h-7 w-3/4 rounded-xl`} />
                <div className={`${styles.skeletonBlock} h-4 w-full rounded-lg`} />
                <div className={`${styles.skeletonBlock} h-3 w-full rounded-full`} />
                <div className={`${styles.skeletonBlock} h-11 w-full rounded-xl mt-2`} />
              </div>
            ))}
          </div>
        )}

        {/* ESTADO DE ERRO */}
        {!isSearching && searchError && (
          <div
            role="alert"
            className="w-full bg-[#FEE2E2] text-[#991B1B] neo-border neo-shadow rounded-3xl p-6 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
              <div>
                <h3 className="font-black text-base font-display">
                  Não foi possível concluir a busca
                </h3>
                <p className="text-xs sm:text-sm font-medium mt-0.5">{searchError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSearchRecipes}
              className={`${styles.brutalBtnSm} min-h-[44px] bg-[#FFFFFF] hover:bg-[#FED74C] text-[#0C0A09] px-5 py-2 rounded-xl font-display text-xs font-black cursor-pointer shrink-0`}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* ESTADO VAZIO COMPOSTO COM NANO */}
        {hasSearched && !isSearching && !searchError && matchedRecipes.length === 0 && (
          <div className={`${styles.brutalCard} bg-[#FFFFFF] rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-center gap-6 text-center sm:text-left`}>
            <Image
              src="/avatars/nano/nano-curious.png"
              alt="Mascote Nano curioso"
              width={96}
              height={96}
              loading="eager"
              className="w-24 h-24 rounded-full border-3 border-[#0C0A09] shadow-[3px_3px_0px_#0C0A09] shrink-0"
            />
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mb-2">
                Nenhuma receita encontrada com essa combinação
              </h3>
              <p className="text-sm text-[#4A4A4A] font-medium max-w-lg">
                Experimente adicionar ingredientes básicos como Ovos, Tomate, Cebola ou Frango para encontrar opções compatíveis no catálogo real.
              </p>
            </div>
          </div>
        )}

        {/* RESULTADOS REAIS DO BANCO DE DADOS */}
        {!isSearching && matchedRecipes.length > 0 && (
          <div aria-live="polite" className="w-full space-y-5 text-left animate-spring-pop">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
                {matchedRecipes.length}{' '}
                {matchedRecipes.length === 1 ? 'receita encontrada' : 'receitas encontradas'}
              </h3>
              <Link
                href="/feed"
                className={`text-xs sm:text-sm font-black hover:underline font-display inline-flex items-center gap-1.5 ${styles.accentText}`}
              >
                <span>Ver catálogo completo</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matchedRecipes.map((recipe) => {
                const matchPct = Math.max(0, Math.min(100, Math.round(recipe.matchPercentage || 0)));
                return (
                  <article
                    key={recipe.id}
                    className={`${styles.brutalCard} ${styles.brutalCardHover} bg-[#FED74C] rounded-3xl p-6 flex flex-col justify-between gap-5`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="bg-[#0C0A09] text-[#FED74C] text-xs font-black px-3 py-1 rounded-full font-display">
                          {matchPct}% compatível
                        </span>

                        <div className="flex items-center gap-2">
                          <span className="bg-[#FFFFFF] text-[#0C0A09] px-2.5 py-1 rounded-xl neo-border-sm font-black text-xs inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{recipe.estimatedTimeMinutes} min</span>
                          </span>
                          <span className="bg-[#FFFFFF] text-[#0C0A09] px-2.5 py-1 rounded-xl neo-border-sm font-black text-xs inline-flex items-center gap-1">
                            <ChefHat className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{formatDifficulty(recipe.difficultyLevel)}</span>
                          </span>
                        </div>
                      </div>

                      {/* Medidor visual de compatibilidade */}
                      <div
                        role="progressbar"
                        aria-valuenow={matchPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Compatibilidade de ${matchPct}%`}
                        className="w-full h-3 bg-[#FFFFFF] border-2 border-[#0C0A09] rounded-full overflow-hidden mb-4"
                      >
                        <div
                          className="h-full bg-[#F57820] border-r-2 border-[#0C0A09]"
                          style={{ width: `${matchPct}%` }}
                        />
                      </div>

                      <h4 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mb-1.5">
                        {recipe.title}
                      </h4>

                      {recipe.description && (
                        <p className="text-xs sm:text-sm font-medium text-[#0C0A09]/85 line-clamp-2 mb-4">
                          {recipe.description}
                        </p>
                      )}

                      {recipe.matchedIngredients?.length > 0 && (
                        <div className="mb-3">
                          <span className="text-[11px] font-black uppercase tracking-wider text-[#0C0A09] font-display block mb-1.5">
                            Você já tem ({recipe.matchedIngredients.length})
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {recipe.matchedIngredients.slice(0, 5).map((ing) => (
                              <span
                                key={ing}
                                className="bg-[#FFFFFF] text-[#0C0A09] text-xs font-bold px-2.5 py-1 rounded-lg neo-border-sm inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3 text-[#15803D]" aria-hidden="true" />
                                <span>{ing}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {recipe.missingIngredients?.length > 0 && (
                        <div>
                          <span className="text-[11px] font-black uppercase tracking-wider text-[#0C0A09] font-display block mb-1">
                            Faltam ({recipe.missingIngredients.length})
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
                      className={`${styles.brutalBtnSm} ${styles.recipeCtaBtn} min-h-[46px] w-full font-black text-xs sm:text-sm py-3 px-4 rounded-xl font-display flex items-center justify-center gap-2`}
                    >
                      <span>Ver receita completa</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
