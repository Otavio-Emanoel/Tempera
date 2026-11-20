'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Trophy,
  Sparkles,
  Lock,
  CheckCircle2,
  ChefHat,
  ArrowRight,
  Flame,
  Hand,
  Heart,
  Star,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { Achievement } from '../../types/api';

const CATEGORY_LABELS: Record<string, string> = {
  milestone: 'Marcos',
  handsFree: 'Hands-Free',
  nutrition: 'Inclusão',
  speed: 'Agilidade',
};

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [unlockedCount, setUnlockedCount] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [points, setPoints] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [levelTitle, setLevelTitle] = useState<string>('Aprendiz da Cozinha');
  const [nextLevelPoints, setNextLevelPoints] = useState<number | null>(100);
  const [levelProgressPercent, setLevelProgressPercent] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');

  const filteredAchievements = achievements.filter((a) => {
    if (filter === 'UNLOCKED') return a.unlocked;
    if (filter === 'LOCKED') return !a.unlocked;
    return true;
  });

  useEffect(() => {
    const fetchAchievements = async () => {
      setIsLoading(true);
      try {
        const res = await api.gamification.getAchievements();
        setAchievements(res.achievements);
        setUnlockedCount(res.unlockedCount);
        setTotal(res.total);
        const computedPoints =
          typeof res.points === 'number'
            ? res.points
            : res.achievements.reduce((sum, a) => (a.unlocked ? sum + (a.points ?? 100) : sum), 0);
        setPoints(computedPoints);
        setLevel(res.level ?? 1);
        setLevelTitle(res.levelTitle ?? 'Aprendiz da Cozinha');
        setNextLevelPoints(res.nextLevelPoints === undefined ? 100 : res.nextLevelPoints);
        setLevelProgressPercent(
          typeof res.levelProgressPercent === 'number'
            ? res.levelProgressPercent
            : res.total > 0
              ? Math.round((res.unlockedCount / res.total) * 100)
              : 0
        );
      } catch {
        // Mock se API offline
        const mockList: Achievement[] = [
          {
            id: 'FIRST_DISH',
            title: 'Primeiro Prato',
            description: 'Concluiu com sucesso sua primeira receita no Tempera.',
            icon: 'chef-hat',
            category: 'Marcos',
            points: 100,
            unlocked: true,
          },
          {
            id: 'HANDS_FREE_MASTER',
            title: 'Mestre dos Gestos',
            description: 'Preparou pratos utilizando navegação por voz e gestos.',
            icon: 'hand',
            category: 'Hands-Free',
            points: 150,
            unlocked: true,
          },
          {
            id: 'INCLUSIVE_CHEF',
            title: 'Chef Inclusivo',
            description: 'Preparou receitas adaptadas sem glúten ou sem lactose.',
            icon: 'heart',
            category: 'Inclusão',
            points: 100,
            unlocked: true,
          },
          {
            id: 'SPEEDY_CHEF',
            title: 'Cozinheiro Ágil',
            description: 'Concluiu um prato saudável em menos de 20 minutos.',
            icon: 'flame',
            category: 'Agilidade',
            points: 100,
            unlocked: false,
          },
          {
            id: 'MASTER_CHEF',
            title: 'Mestre da Cozinha',
            description: 'Concluiu 5 receitas com sucesso no Tempera!',
            icon: 'crown',
            category: 'Marcos',
            points: 250,
            unlocked: false,
          },
        ];

        setAchievements(mockList);
        setUnlockedCount(3);
        setTotal(mockList.length);
        setPoints(350);
        setLevel(3);
        setLevelTitle('Chef Inclusivo');
        setNextLevelPoints(500);
        setLevelProgressPercent(40);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAchievements();
  }, []);

  const progressPercent = levelProgressPercent;

  const renderAchievementIcon = (item: Achievement) => {
    switch (item.icon) {
      case 'chef-hat':
      case '🍳':
        return <ChefHat className="w-7 h-7 text-[#0C0A09]" />;
      case 'hand':
      case '🖐️':
        return <Hand className="w-7 h-7 text-[#0C0A09]" />;
      case 'heart':
      case '🌿':
      case '🌾':
        return <Heart className="w-7 h-7 text-[#0C0A09]" />;
      case 'sparkles':
      case '🤖':
        return <Sparkles className="w-7 h-7 text-[#0C0A09]" />;
      case 'flame':
      case '⚡':
        return <Flame className="w-7 h-7 text-[#0C0A09]" />;
      case 'crown':
      case '👑':
        return <Trophy className="w-7 h-7 text-[#0C0A09]" />;
      case 'star':
      case '⭐':
        return <Star className="w-7 h-7 text-[#0C0A09]" />;
      default:
        return <Trophy className="w-7 h-7 text-[#0C0A09]" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HEADER & NÍVEL DO USUÁRIO */}
        <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 mb-8 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 z-10 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="bg-white neo-border-sm px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider font-display inline-block">
                Central de Troféus do Nano
              </span>
              <span className="bg-[#0C0A09] text-[#FED74C] neo-border-sm px-3 py-1 rounded-full text-xs font-black font-display inline-block">
                {points} pts
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-[#0C0A09] font-display">
              Nível {level}: {levelTitle}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-[#0C0A09]/80 max-w-md">
              Você soma <strong>{points} pontos</strong> e já desbloqueou <strong>{unlockedCount} de {total}</strong> troféus especiais na sua jornada gastronômica!
            </p>

            {/* BARRA DE PROGRESSO XP */}
            <div className="pt-2">
              <div
                role="progressbar"
                aria-label="Progresso de conquistas gastronômicas"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="w-full md:w-80 bg-white h-4 rounded-full neo-border-sm overflow-hidden"
              >
                <div
                  className="h-full bg-[#F57820] transition-all duration-500 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                />
              </div>
              <span className="text-[10px] font-black text-[#0C0A09] font-display block mt-1">
                {nextLevelPoints !== null
                  ? `${progressPercent}% para o Nível ${level + 1} (${points} / ${nextLevelPoints} pts)`
                  : `Nível máximo atingido • ${points} pts acumulados!`}
              </span>
            </div>
          </div>

          {/* MASCOTE NANO COMEMORANDO */}
          <div className="w-32 h-32 relative bg-white rounded-3xl neo-border neo-shadow-sm flex flex-col items-center justify-center flex-shrink-0">
            <Trophy className="w-12 h-12 text-[#F57820]" />
            <span className="text-xs font-black text-[#0C0A09] font-display mt-1">{points} pts</span>
            <span className="absolute -bottom-2 -right-2 bg-[#F57820] text-white neo-border-sm text-[10px] font-black px-2 py-0.5 rounded-md">
              Nível {level}
            </span>
          </div>
        </div>

        {/* VITRINE DE TROFÉUS */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <h2 className="text-xl font-black text-[#0C0A09] font-display">
              Troféus ({filteredAchievements.length})
            </h2>

            <div role="tablist" aria-label="Filtro de Troféus" className="flex items-center gap-1.5 bg-white neo-border-sm p-1 rounded-2xl">
              {(
                [
                  { id: 'ALL', label: `Todos (${achievements.length})` },
                  { id: 'UNLOCKED', label: `Conquistados (${unlockedCount})` },
                  { id: 'LOCKED', label: `Bloqueados (${Math.max(0, achievements.length - unlockedCount)})` },
                ] as const
              ).map((tab) => {
                const isSelected = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-black font-display cursor-pointer transition-all ${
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
          </div>

          {isLoading ? (
            <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-[#0C0A09] border-t-[#FED74C] rounded-full animate-spin mx-auto" />
              <p className="font-display font-black text-xs text-[#0C0A09]">
                Carregando troféus e medalhas...
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAchievements.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-3xl p-5 neo-border flex items-start gap-4 transition-all duration-200 ${
                    item.unlocked
                      ? 'bg-white neo-shadow-sm hover:translate-y-[-2px]'
                      : 'bg-gray-100/70 border-dashed border-gray-300 opacity-60'
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl neo-border-sm flex items-center justify-center text-2xl flex-shrink-0 font-display ${
                      item.unlocked ? 'bg-[#FED74C]' : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    {item.unlocked ? renderAchievementIcon(item) : <Lock className="w-6 h-6 text-gray-400" />}
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase text-[#F57820] font-display">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {typeof item.points === 'number' && (
                          <span className="text-[10px] font-black bg-[#FFF9F2] border border-[#0C0A09]/20 text-[#0C0A09] px-1.5 py-0.5 rounded-md">
                            +{item.points} pts
                          </span>
                        )}
                        {item.unlocked && (
                          <span className="text-[10px] font-black bg-[#DCFCE7] text-[#16A34A] px-2 py-0.5 rounded-md">
                            ✓ Desbloqueado
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="text-sm font-black text-[#0C0A09] font-display">
                      {item.title}
                    </h3>

                    <p className="text-xs text-[#787878] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
