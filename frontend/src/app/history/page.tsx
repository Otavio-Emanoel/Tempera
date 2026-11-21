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
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { HistoryItem, HistoryStats, Recipe } from '../../types/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export default function HistoryPage() {
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      setIsLoading(true);
      try {
        const [historyRes, statsRes, favoritesRes] = await Promise.allSettled([
          api.history.list(),
          api.history.getStats(),
          api.favorites.list(),
        ]);

        if (historyRes.status === 'fulfilled') {
          setHistoryItems(historyRes.value.items);
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value);
        }
        if (favoritesRes.status === 'fulfilled') {
          setSavedRecipes(favoritesRes.value.items || []);
        }

        if (historyRes.status === 'rejected' && statsRes.status === 'rejected') {
          throw new Error('Offline');
        }
      } catch {
        // Mock se backend estiver offline
        const mockHistory: HistoryItem[] = [
          {
            id: '1',
            recipeId: '1',
            recipeTitle: 'Frango Grelhado Supremo com Purê de Mandioquinha',
            recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80',
            cookedImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80',
            notes: 'Ficou maravilhoso! O purê sem lactose ficou super aveludado e a leitura por voz ajudou muito na pia.',
            timeSpentMinutes: 22,
            tags: ['Sem Glúten', 'Zero Lactose', 'Proteico'],
            cookedAt: '2025-08-25T19:30:00Z',
            createdAt: '2025-08-25T19:30:00Z',
          },
          {
            id: '2',
            recipeId: '2',
            recipeTitle: 'Risoto Cremoso de Cogumelos com Quinoa',
            recipeImageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
            cookedImageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
            notes: 'Cozinhei para o jantar da família. 100% de aprovação!',
            timeSpentMinutes: 28,
            tags: ['Vegano', 'Sem Glúten'],
            cookedAt: '2025-08-22T20:15:00Z',
            createdAt: '2025-08-22T20:15:00Z',
          },
        ];

        setHistoryItems(mockHistory);
        setStats({
          totalCooked: 14,
          cookedThisMonth: 6,
          topTags: [
            { tag: 'Sem Glúten', count: 9 },
            { tag: 'Zero Lactose', count: 8 },
            { tag: 'Proteico', count: 5 },
          ],
          recentPhotos: mockHistory.map((m) => ({
            id: m.id,
            recipeTitle: m.recipeTitle,
            photoUrl: m.recipeImageUrl || '',
            cookedAt: m.cookedAt,
          })),
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, []);

  const handleUnsaveRecipe = async (recipeId: string) => {
    const previous = savedRecipes;
    setSavedRecipes((prev) => prev.filter((item) => item.id !== recipeId));
    try {
      await api.favorites.toggle(recipeId);
    } catch {
      setSavedRecipes(previous);
    }
  };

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
              Sua jornada culinária registrada com fotos reais, notas pessoais e índice de conformidade
            </p>
          </div>

          <Link
            href="/feed"
            className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 transition-transform active:scale-95"
          >
            <ChefHat className="w-4 h-4" />
            <span>Cozinhar Nova Receita</span>
          </Link>
        </div>

        {/* ESTATÍSTICAS MENSAIS */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] neo-border-sm flex items-center justify-center text-[#16A34A] flex-shrink-0">
                <ChefHat className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                  Pratos no Mês
                </span>
                <span className="text-2xl font-black text-[#0C0A09] font-display">
                  {stats.cookedThisMonth} receitas
                </span>
              </div>
            </div>

            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FED74C] neo-border-sm flex items-center justify-center text-[#0C0A09] flex-shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                  Total Preparado
                </span>
                <span className="text-2xl font-black text-[#0C0A09] font-display">
                  {stats.totalCooked} pratos
                </span>
              </div>
            </div>

            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FEE2E2] neo-border-sm flex items-center justify-center text-[#DC2626] flex-shrink-0">
                <Heart className="w-6 h-6 fill-[#DC2626]" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                  Pratos Salvos
                </span>
                <span className="text-2xl font-black text-[#0C0A09] font-display">
                  {savedRecipes.length} receitas
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SEÇÃO PRATOS SALVOS (FAVORITOS) */}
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

        {/* GALERIA VISUAL "MEUS PRATOS" */}
        {stats && (stats.recentPhotos?.length ?? 0) > 0 && (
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
                    src={photo.photoUrl}
                    alt={photo.recipeTitle}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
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
              {historyItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden neo-border-sm relative bg-[#FFF9F2] flex-shrink-0">
                      <Image
                        src={item.cookedImageUrl || item.recipeImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'}
                        alt={item.recipeTitle}
                        fill
                        className="object-cover"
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

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.tags?.map((tag, idx) => (
                          <span
                            key={idx}
                            className="bg-gray-100 text-[#0C0A09] text-[9px] font-bold px-2 py-0.5 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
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
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
