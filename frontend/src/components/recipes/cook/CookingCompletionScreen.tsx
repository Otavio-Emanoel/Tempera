'use client';

import React from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';

export interface GamificationReward {
  message: string;
  recipesCount: number;
  pointsEarned?: number;
  totalPoints?: number;
  level?: number;
  levelTitle?: string;
  usedHandsFree?: boolean;
  unlockedAchievements?: { id: string; title: string; points?: number }[];
}

interface CookingCompletionScreenProps {
  recipeId: string;
  gamificationReward: GamificationReward | null;
}

/**
 * Tela de conclusão e gamificação exibida quando o usuário finaliza a receita.
 */
export default function CookingCompletionScreen({
  recipeId,
  gamificationReward,
}: CookingCompletionScreenProps) {
  return (
    <div className="min-h-screen bg-[#FED74C] flex flex-col items-center justify-center p-6 text-center animate-page-enter">
      <div className="max-w-md w-full bg-white neo-border neo-shadow-lg rounded-3xl p-8 space-y-6">
        <div className="w-20 h-20 bg-[#F57820] text-white neo-border rounded-3xl flex items-center justify-center mx-auto animate-spring-pop">
          <Trophy className="w-10 h-10" />
        </div>

        <div>
          <span className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider font-display inline-block mb-2">
            ✓ Receita Concluída
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
            Você é um Chef!
          </h1>
          <p className="text-sm font-medium text-[#4A4A4A] mt-2 leading-relaxed">
            {gamificationReward?.message}
          </p>
        </div>

        <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl text-left space-y-1.5">
          <span className="text-xs font-black text-[#0C0A09] font-display block">
            Estatísticas do Preparo:
          </span>
          {typeof gamificationReward?.pointsEarned === 'number' && (
            <p className="text-xs font-black text-[#F57820]">
              • +{gamificationReward.pointsEarned} pontos conquistados
              {typeof gamificationReward.totalPoints === 'number'
                ? ` (Total: ${gamificationReward.totalPoints} pts${gamificationReward.level ? ` · Nível ${gamificationReward.level}` : ''})`
                : ''}
            </p>
          )}
          {gamificationReward?.usedHandsFree && (
            <p className="text-xs text-[#787878]">
              • Modo Hands-Free Utilizado (Gestos & Voz)
            </p>
          )}
          <p className="text-xs text-[#787878]">
            • Salvo automaticamente em <strong>Meus Pratos</strong>
          </p>
          {gamificationReward?.unlockedAchievements && gamificationReward.unlockedAchievements.length > 0 && (
            <div className="pt-1.5 flex flex-wrap gap-1.5">
              {gamificationReward.unlockedAchievements.map((ach) => (
                <span
                  key={ach.id}
                  className="bg-[#FED74C] text-[#0C0A09] neo-border-sm px-2 py-0.5 rounded-lg text-[10px] font-black font-display"
                >
                  🏆 {ach.title}{ach.points ? ` (+${ach.points} pts)` : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/achievements"
            className="w-full bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] py-3 rounded-2xl neo-border-sm font-display text-xs font-black text-center cursor-pointer"
          >
            Ver Pontos & Conquistas
          </Link>
          <Link
            href={`/recipes/${recipeId}`}
            replace
            className="w-full bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] py-3.5 rounded-2xl neo-border neo-shadow-sm font-display text-sm font-black text-center cursor-pointer transition-transform active:scale-95"
          >
            Avaliar Receita
          </Link>
          <Link
            href="/feed"
            className="w-full bg-white hover:bg-[#FFF9F2] text-[#0C0A09] py-3 rounded-2xl neo-border-sm font-display text-xs font-black text-center cursor-pointer"
          >
            Voltar ao Início
          </Link>
        </div>
      </div>
    </div>
  );
}
