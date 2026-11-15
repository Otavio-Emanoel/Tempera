'use client';

import React from 'react';
import {
  Crown,
  Check,
  QrCode,
  Sparkles,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import type { SubscriptionStatus } from '../../types/api';

interface SubscriptionPlanCardsProps {
  billingPeriod: 'monthly' | 'annual';
  subscriptionStatus: SubscriptionStatus | null;
  isGeneratingPix: boolean;
  onGeneratePix: () => void;
}

/**
 * Tabela comparativa com os cards do Plano Gratuito e do Plano Tempera Chef.
 */
export default function SubscriptionPlanCards({
  billingPeriod,
  subscriptionStatus,
  isGeneratingPix,
  onGeneratePix,
}: SubscriptionPlanCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
      {/* PLANO GRATUITO */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-black text-[#0C0A09] font-display">
                Plano Gratuito
              </h3>
              <span className="text-xs text-[#787878]">
                Para quem está começando
              </span>
            </div>
            <span className="text-2xl font-black text-[#0C0A09] font-display">
              R$ 0
            </span>
          </div>

          <ul className="space-y-3 mb-6 text-xs font-bold text-[#0C0A09]">
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>3 receitas com IA por dia</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Acesso a todo o feed da comunidade</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Planejador semanal manual</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Modo Cozinha com timer e voz</span>
            </li>
          </ul>
        </div>

        <button
          disabled
          className="w-full bg-[#FFF9F2] text-[#787878] py-3.5 rounded-2xl neo-border-sm font-display text-xs font-black text-center"
        >
          {subscriptionStatus?.tier === 'FREE' ? 'Plano Atual Ativo' : 'Plano Básico'}
        </button>
      </div>

      {/* PLANO TEMPERA CHEF */}
      <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-4 right-4 bg-[#F57820] text-white neo-border-sm text-[10px] font-black px-2.5 py-1 rounded-lg font-display uppercase tracking-wider">
          Recomendado
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-black text-[#0C0A09] font-display flex items-center gap-1.5">
                <Crown className="w-5 h-5 text-[#F57820]" />
                <span>Tempera Chef</span>
              </h3>
              <span className="text-xs font-bold text-[#0C0A09]/70">
                Acesso completo e ilimitado
              </span>
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                {billingPeriod === 'monthly' ? 'R$ 14,90' : 'R$ 119,90'}
              </span>
              <span className="text-xs text-[#0C0A09]/80 block text-right">
                /{billingPeriod === 'monthly' ? 'mês' : 'ano'}
              </span>
            </div>
          </div>

          <ul className="space-y-3 mb-6 text-xs font-black text-[#0C0A09]">
            <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
              <Sparkles className="w-4 h-4 text-[#F57820] shrink-0" />
              <span>Geração Ilimitada na Geladeira com IA</span>
            </li>
            <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
              <Zap className="w-4 h-4 text-[#F57820] shrink-0" />
              <span>Cardápio Semanal com IA com 1-Clique</span>
            </li>
            <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-[#F57820] shrink-0" />
              <span>Consultoria de Substituições de Textura</span>
            </li>
            <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
              <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Sem anúncios ou interrupções</span>
            </li>
          </ul>
        </div>

        <button
          onClick={onGeneratePix}
          disabled={isGeneratingPix}
          className="w-full bg-[#0C0A09] hover:bg-[#2A2725] text-white py-4 rounded-2xl neo-border font-display text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
        >
          <QrCode className="w-4 h-4" />
          <span>
            {isGeneratingPix ? 'Gerando QR Code...' : 'Assinar com PIX Instantâneo'}
          </span>
        </button>
      </div>
    </div>
  );
}
