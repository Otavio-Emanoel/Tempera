'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  History as HistoryIcon,
  ChefHat,
  Camera,
  Clock,
  Trophy,
  ArrowRight,
  Heart,
  Hand,
  Sparkles,
  Pencil,
  Trash2,
  Plus,
  BookOpen,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import AlertModal from '../../components/common/AlertModal';
import { api } from '../../services/api';
import { useSessionGate } from '../../hooks/useSessionGate';
import type { HistoryItem, HistoryStats, Recipe } from '../../types/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { formatRecipeTags } from '../../utils/recipeFormatting';

type HistoryTab = 'ALL' | 'MINE' | 'SAVED' | 'TIMELINE';

export default function HistoryPage() {
  const gate = useSessionGate('auth-only');
  const [activeTab, setActiveTab] = useState<HistoryTab>('ALL');
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [myRecipes, setMyRecipes] = useState<Recipe[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [recipePendingDelete, setRecipePendingDelete] = useState<Recipe | null>(null);
  const [isDeletingRecipe, setIsDeletingRecipe] = useState(false);

  useEffect(() => {
    if (gate.status !== 'authenticated' && gate.status !== 'guest') return;

    const queryTab = new URLSearchParams(window.location.search).get('tab')?.toUpperCase();
    if (queryTab === 'MINE' || queryTab === 'SAVED' || queryTab === 'TIMELINE' || queryTab === 'ALL') {
      setActiveTab(queryTab);
    }

    const loadHistory = async () => {
      setIsLoading(true);
      const authed = gate.status === 'authenticated';
      setIsAuthenticated(authed);

      if (!authed) {
        setHistoryItems([]);
        setSavedRecipes([]);
        setMyRecipes([]);
        setStats(null);
        setIsLoading(false);
        return;
      }

      try {
        const [historyRes, statsRes, favoritesRes, mineRes] = await Promise.allSettled([
          api.history.list(),
          api.history.getStats(),
          api.favorites.list(),
          api.recipes.listMine(),
        ]);

        if (historyRes.status === 'fulfilled') {
          setHistoryItems(historyRes.value.items || []);
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value);
        }
        if (favoritesRes.status === 'fulfilled') {
          setSavedRecipes(favoritesRes.value.items || []);
        }
        if (mineRes.status === 'fulfilled') {
          setMyRecipes(mineRes.value.items || []);
        }
      } catch {
        // Mantém estado vazio seguro caso falhe
      } finally {
        setIsLoading(false);
      }
    };

    void loadHistory();
  }, [gate.status]);

  const handleUnsaveRecipe = async (recipeId: string) => {
    const previous = savedRecipes;
    setSavedRecipes((prev) => prev.filter((item) => item.id !== recipeId));
    try {
      await api.favorites.toggle(recipeId);
    } catch {
      setSavedRecipes(previous);
    }
  };

  const handleConfirmDeleteMyRecipe = async () => {
    if (!recipePendingDelete || isDeletingRecipe) return;
    setIsDeletingRecipe(true);
    try {
      await api.recipes.delete(recipePendingDelete.id);
      setMyRecipes((prev) => prev.filter((r) => r.id !== recipePendingDelete.id));
      setRecipePendingDelete(null);
    } catch {
      setRecipePendingDelete(null);
    } finally {
      setIsDeletingRecipe(false);
    }
  };

  const showMine = activeTab === 'ALL' || activeTab === 'MINE';
  const showSaved = activeTab === 'ALL' || activeTab === 'SAVED';
  const showTimeline = activeTab === 'ALL' || activeTab === 'TIMELINE';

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

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <HistoryIcon className="w-5 h-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Histórico & Meus Pratos
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Suas receitas criadas, pratos salvos e jornada culinária registrada
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAuthenticated && (
              <Link
                href="/recipes/create"
                className="bg-[#F57820] hover:bg-[#D8620D] text-white px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 transition-transform active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Receita</span>
              </Link>
            )}
            <Link
              href="/feed"
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 transition-transform active:scale-95"
            >
              <ChefHat className="w-4 h-4" />
              <span>Explorar Feed</span>
            </Link>
          </div>
        </div>

        {!isLoading && !isAuthenticated ? (
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-8 sm:p-10 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FED74C] neo-border flex items-center justify-center">
              <ChefHat className="w-8 h-8 text-[#0C0A09]" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
              Entre para acompanhar seus pratos e receitas
            </h2>
            <p className="text-xs sm:text-sm text-[#55514C] max-w-md mx-auto">
              Faça login na sua conta para ver suas receitas criadas, pratos favoritados e todo o histórico de preparos.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="bg-[#F57820] hover:bg-[#D8620D] text-white px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display text-xs font-black"
              >
                Fazer Login
              </Link>
              <Link
                href="/register"
                className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display text-xs font-black"
              >
                Criar Conta Gratuita
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* ESTATÍSTICAS */}
            {stats && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FED74C] neo-border-sm flex items-center justify-center text-[#0C0A09] flex-shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                      Receitas Criadas
                    </span>
                    <span className="text-xl font-black text-[#0C0A09] font-display">
                      {myRecipes.length}
                    </span>
                  </div>
                </div>

                <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#DCFCE7] neo-border-sm flex items-center justify-center text-[#16A34A] flex-shrink-0">
                    <ChefHat className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                      Pratos no Mês
                    </span>
                    <span className="text-xl font-black text-[#0C0A09] font-display">
                      {stats.cookedThisMonth}
                    </span>
                  </div>
                </div>

                <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FFEDD5] neo-border-sm flex items-center justify-center text-[#F57820] flex-shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                      Total Preparado
                    </span>
                    <span className="text-xl font-black text-[#0C0A09] font-display">
                      {stats.totalCooked}
                    </span>
                  </div>
                </div>

                <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FEE2E2] neo-border-sm flex items-center justify-center text-[#DC2626] flex-shrink-0">
                    <Heart className="w-5 h-5 fill-[#DC2626]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                      Pratos Salvos
                    </span>
                    <span className="text-xl font-black text-[#0C0A09] font-display">
                      {savedRecipes.length}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ABAS DE NAVEGAÇÃO */}
            <div
              role="tablist"
              aria-label="Seções de Meus Pratos"
              className="mb-8 inline-flex flex-wrap items-center gap-1.5 bg-white neo-border-sm p-1.5 rounded-2xl"
            >
              {(
                [
                  { id: 'ALL', label: 'Visão Geral' },
                  { id: 'MINE', label: `Minhas Receitas Criadas (${myRecipes.length})` },
                  { id: 'SAVED', label: `Pratos Salvos (${savedRecipes.length})` },
                  { id: 'TIMELINE', label: `Linha do Tempo (${historyItems.length})` },
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl font-display text-xs font-black cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                        : 'text-[#787878] hover:text-[#0C0A09]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* SEÇÃO MINHAS RECEITAS CRIADAS */}
            {showMine && (
              <section className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-black text-[#0C0A09] font-display flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#F57820]" />
                    <span>Minhas Receitas Criadas ({myRecipes.length})</span>
                  </h2>
                  <Link
                    href="/recipes/create"
                    className="text-xs font-black text-[#F57820] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nova receita</span>
                  </Link>
                </div>

                {isLoading ? (
                  <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-8 text-center">
                    <p className="font-display font-black text-xs text-[#787878]">
                      Carregando suas receitas criadas...
                    </p>
                  </div>
                ) : myRecipes.length === 0 ? (
                  <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-8 text-center space-y-2">
                    <ChefHat className="w-8 h-8 text-[#F57820] mx-auto" />
                    <h3 className="text-sm font-black text-[#0C0A09] font-display">
                      Você ainda não publicou nenhuma receita
                    </h3>
                    <p className="text-xs text-[#787878] max-w-md mx-auto">
                      Compartilhe uma receita autoral com a comunidade para ganhar pontos e desbloquear conquistas!
                    </p>
                    <Link
                      href="/recipes/create"
                      className="inline-flex items-center gap-1.5 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black mt-2"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Criar Minha Primeira Receita</span>
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {myRecipes.map((recipe) => {
                      const thumbUrl = resolveMediaUrl(recipe.imageUrl);
                      const cleanTags = formatRecipeTags(recipe.tags).slice(0, 3);
                      return (
                        <div
                          key={recipe.id}
                          className="bg-white neo-border neo-shadow-sm rounded-3xl overflow-hidden flex flex-col justify-between"
                        >
                          <Link href={`/recipes/${recipe.id}`} className="block group">
                            <div className="relative h-40 w-full bg-[#FFF9F2] overflow-hidden">
                              {thumbUrl ? (
                                <Image
                                  src={thumbUrl}
                                  alt={recipe.title}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                  referrerPolicy="no-referrer"
                                  unoptimized
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center bg-[#FED74C]/40 gap-1">
                                  <ChefHat className="w-8 h-8 text-[#0C0A09]" />
                                  <span className="text-[10px] font-black text-[#0C0A09]/70 font-display">
                                    Sem foto de capa
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="p-4 space-y-2">
                              {cleanTags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {cleanTags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-black text-[#F57820]"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <h3 className="text-sm font-black text-[#0C0A09] font-display line-clamp-1">
                                {recipe.title}
                              </h3>
                              <p className="text-xs text-[#787878] line-clamp-2">{recipe.description}</p>
                            </div>
                          </Link>

                          <div className="px-4 pb-4 pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#0C0A09]/10 mt-1 pt-3">
                            <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#4A4A4A]">
                              <Clock className="w-3.5 h-3.5 text-[#F57820]" />
                              <span>{recipe.estimatedTimeMinutes || 25} min</span>
                            </span>

                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/recipes/${recipe.id}`}
                                className="bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] px-2.5 py-1.5 rounded-lg neo-border-sm font-display text-[11px] font-black transition-colors"
                              >
                                Ver
                              </Link>
                              <Link
                                href={`/recipes/${recipe.id}/edit`}
                                className="bg-[#FED74C] hover:bg-[#FDE047] text-[#0C0A09] px-2.5 py-1.5 rounded-lg neo-border-sm font-display text-[11px] font-black inline-flex items-center gap-1 transition-colors"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Editar</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => setRecipePendingDelete(recipe)}
                                aria-label={`Excluir ${recipe.title}`}
                                className="bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626] px-2.5 py-1.5 rounded-lg neo-border-sm font-display text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Excluir</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* SEÇÃO PRATOS SALVOS (FAVORITOS) */}
            {showSaved && (
              <section className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-black text-[#0C0A09] font-display flex items-center gap-2">
                    <Heart className="w-5 h-5 text-[#DC2626] fill-[#DC2626]" />
                    <span>Pratos Salvos ({savedRecipes.length})</span>
                  </h2>
                </div>

                {isLoading ? (
                  <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-8 text-center">
                    <p className="font-display font-black text-xs text-[#787878]">
                      Carregando pratos salvos...
                    </p>
                  </div>
                ) : savedRecipes.length === 0 ? (
                  <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-8 text-center space-y-2">
                    <Heart className="w-8 h-8 text-[#DC2626] mx-auto" />
                    <h3 className="text-sm font-black text-[#0C0A09] font-display">
                      Nenhum prato salvo ainda
                    </h3>
                    <p className="text-xs text-[#787878] max-w-md mx-auto">
                      Toque no coração em qualquer receita do feed ou dos detalhes para salvá-la aqui.
                    </p>
                    <Link
                      href="/feed"
                      className="inline-flex items-center gap-1.5 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black mt-2"
                    >
                      <span>Explorar Receitas</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {savedRecipes.map((recipe) => {
                      const thumbUrl = resolveMediaUrl(recipe.imageUrl);
                      return (
                        <div
                          key={recipe.id}
                          className="bg-white neo-border neo-shadow-sm rounded-3xl overflow-hidden flex flex-col justify-between"
                        >
                          <Link href={`/recipes/${recipe.id}`} className="block group">
                            <div className="relative h-40 w-full bg-[#FFF9F2] overflow-hidden">
                              {thumbUrl ? (
                                <Image
                                  src={thumbUrl}
                                  alt={recipe.title}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                  referrerPolicy="no-referrer"
                                  unoptimized
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center bg-[#FED74C]/40 gap-1">
                                  <ChefHat className="w-8 h-8 text-[#0C0A09]" />
                                  <span className="text-[10px] font-black text-[#0C0A09]/70 font-display">
                                    Sem foto de capa
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="p-4 space-y-1.5">
                              <h3 className="text-sm font-black text-[#0C0A09] font-display line-clamp-1">
                                {recipe.title}
                              </h3>
                              <p className="text-xs text-[#787878] line-clamp-2">
                                {recipe.description}
                              </p>
                            </div>
                          </Link>

                          <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#4A4A4A]">
                              <Clock className="w-3.5 h-3.5 text-[#F57820]" />
                              <span>{recipe.estimatedTimeMinutes || 25} min</span>
                            </span>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUnsaveRecipe(recipe.id)}
                                aria-label={`Remover ${recipe.title} dos Pratos Salvos`}
                                title="Remover dos Pratos Salvos"
                                className="p-1.5 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626] neo-border-sm cursor-pointer"
                              >
                                <Heart className="w-3.5 h-3.5 fill-[#DC2626]" />
                              </button>
                              <Link
                                href={`/recipes/${recipe.id}`}
                                className="bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] px-3 py-1.5 rounded-lg neo-border-sm font-display text-[11px] font-black flex items-center gap-1 transition-colors"
                              >
                                <span>Abrir</span>
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* GALERIA VISUAL "MEUS PRATOS" */}
            {showTimeline && stats && (stats.recentPhotos?.length ?? 0) > 0 && (
              <section className="mb-10">
                <h2 className="text-lg font-black text-[#0C0A09] font-display mb-4 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#F57820]" />
                  <span>Galeria Visual &ldquo;Meus Pratos&rdquo;</span>
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {(stats.recentPhotos ?? []).map((photo) => (
                    <div
                      key={photo.id}
                      className="group relative rounded-2xl overflow-hidden neo-border neo-shadow-sm h-48 bg-white"
                    >
                      <Image
                        src={resolveMediaUrl(photo.photoUrl) || photo.photoUrl}
                        alt={photo.recipeTitle}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                        unoptimized
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3 text-white">
                        <h4 className="text-xs font-black font-display line-clamp-1">
                          {photo.recipeTitle}
                        </h4>
                        <span className="text-[9px] text-white/80">
                          {new Date(photo.cookedAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* LINHA DO TEMPO CULINÁRIA */}
            {showTimeline && (
              <section>
                <h2 className="text-lg font-black text-[#0C0A09] font-display mb-4">
                  Linha do Tempo Culinária
                </h2>

                {isLoading ? (
                  <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
                    <div className="w-10 h-10 border-3 border-[#0C0A09] border-t-[#FED74C] rounded-full animate-spin mx-auto" />
                    <p className="font-display font-black text-xs text-[#0C0A09]">
                      Carregando histórico...
                    </p>
                  </div>
                ) : historyItems.length === 0 ? (
                  <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
                    <ChefHat className="w-12 h-12 text-[#F57820] mx-auto" />
                    <h3 className="text-lg font-black text-[#0C0A09] font-display">
                      Você ainda não registrou nenhum preparo!
                    </h3>
                    <p className="text-xs text-[#787878] max-w-sm mx-auto">
                      Escolha uma receita no feed e conclua seu primeiro prato para vê-lo aqui.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
                      <Link
                        href="/feed"
                        className="bg-[#F57820] hover:bg-[#D8620D] text-white px-5 py-2.5 rounded-xl neo-border font-display text-xs font-black shadow-sm"
                      >
                        Explorar Receitas
                      </Link>
                      <Link
                        href="/ai-fridge"
                        className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-5 py-2.5 rounded-xl neo-border font-display text-xs font-black shadow-sm flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#0C0A09]" />
                        <span>Geladeira Inteligente</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {historyItems.map((item) => {
                      const cleanTags = formatRecipeTags(item.tags);
                      return (
                        <div
                          key={item.id}
                          className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
                        >
                          <div className="flex items-start gap-4 flex-1">
                            <div className="w-20 h-20 rounded-2xl overflow-hidden neo-border-sm relative bg-[#FFF9F2] flex-shrink-0">
                              <Image
                                src={
                                  resolveMediaUrl(item.cookedImageUrl || item.recipeImageUrl) ||
                                  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'
                                }
                                alt={item.recipeTitle}
                                fill
                                className="object-cover"
                                referrerPolicy="no-referrer"
                                unoptimized
                              />
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                {item.usedHandsFree && (
                                  <span className="inline-flex items-center gap-1 bg-[#FED74C] text-[#0C0A09] text-[10px] font-black px-2 py-0.5 rounded-md neo-border-sm font-display">
                                    <Hand className="w-3 h-3" />
                                    <span>Hands-Free</span>
                                  </span>
                                )}
                                <span className="text-[10px] text-[#787878] font-bold">
                                  {new Date(item.cookedAt).toLocaleDateString('pt-BR', {
                                    day: '2-digit',
                                    month: 'long',
                                  })}
                                </span>
                              </div>

                              <h3 className="text-base font-black text-[#0C0A09] font-display">
                                {item.recipeTitle}
                              </h3>

                              {item.notes && (
                                <p className="text-xs text-[#4A4A4A] italic bg-[#FFF9F2] p-2.5 rounded-xl neo-border-sm">
                                  &ldquo;{item.notes}&rdquo;
                                </p>
                              )}

                              {cleanTags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {cleanTags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="bg-gray-100 text-[#0C0A09] text-[9px] font-bold px-2 py-0.5 rounded"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <Link
                            href={`/recipes/${item.recipeId}`}
                            className="bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 transition-colors self-end sm:self-center"
                          >
                            <span>Cozinhar Novamente</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      <AlertModal
        isOpen={Boolean(recipePendingDelete)}
        variant="confused"
        title="Excluir receita?"
        message={
          recipePendingDelete
            ? `Tem certeza que deseja excluir "${recipePendingDelete.title}"? Essa ação não pode ser desfeita.`
            : ''
        }
        secondaryButtonText="Cancelar"
        onSecondaryPress={() => {
          if (!isDeletingRecipe) setRecipePendingDelete(null);
        }}
        buttonText={isDeletingRecipe ? 'Excluindo...' : 'Sim, excluir'}
        onConfirm={handleConfirmDeleteMyRecipe}
        onClose={() => {
          if (!isDeletingRecipe) setRecipePendingDelete(null);
        }}
      />
    </div>
  );
}
