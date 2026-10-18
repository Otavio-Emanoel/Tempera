'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  History as HistoryIcon,
  ChefHat,
  Camera,
  Calendar,
  Clock,
  CheckCircle2,
  Trophy,
  ArrowRight,
  TrendingUp,
  Tag,
  Hand,
  Sparkles,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { HistoryItem, HistoryStats } from '../../types/api';

export default function HistoryPage() {
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      setIsLoading(true);
      try {
        const [historyRes, statsRes] = await Promise.all([
          api.history.list(),
          api.history.getStats(),
        ]);
        setHistoryItems(historyRes.items);
        setStats(statsRes);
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
              <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] neo-border-sm flex items-center justify-center text-[#F57820] flex-shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#787878] font-display block">
                  Conformidade Inclusiva
                </span>
                <span className="text-2xl font-black text-[#16A34A] font-display">
                  100% Segura
                </span>
              </div>
            </div>
          </div>
        )}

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
                Escolha uma receita no feed e conclua seu primeiro prato no Modo Hands-Free para vê-lo aqui.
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
                  <span>Cozinhar com Geladeira IA</span>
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
                        <span className="inline-flex items-center gap-1 bg-[#FED74C] text-[#0C0A09] text-[10px] font-black px-2 py-0.5 rounded-md neo-border-sm font-display">
                          <Hand className="w-3 h-3" />
                          <span>Modo Hands-Free</span>
                        </span>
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
