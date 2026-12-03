'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Loader2,
  ShoppingCart,
  SlidersHorizontal,
  Utensils,
} from 'lucide-react';

interface MealPlannerHeroSectionProps {
  plannedMealsCount: number;
  isGeneratingAi: boolean;
  isExporting: boolean;
  showPersonalization: boolean;
  exportSuccessMessage: string;
  onGenerateAiPlan: () => void;
  onExportToShoppingList: () => void;
  onTogglePersonalization: () => void;
}

export default function MealPlannerHeroSection({
  plannedMealsCount,
  isGeneratingAi,
  isExporting,
  showPersonalization,
  exportSuccessMessage,
  onGenerateAiPlan,
  onExportToShoppingList,
  onTogglePersonalization,
}: MealPlannerHeroSectionProps) {
  return (
    <>
      <section className="mb-7 overflow-hidden rounded-[2rem] border-2 border-[#0C0A09] bg-white p-5 shadow-[6px_6px_0_#0C0A09] sm:p-8">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#0C0A09]/10 bg-[#FFF8D7] px-3 py-1.5 text-[11px] font-black uppercase tracking-wide text-[#785400]">
              <Utensils className="h-3.5 w-3.5" />
              Sua rotina, do seu jeito
            </div>

            <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
              Planeje sua semana{' '}
              <span className="text-[#F57820]">sem complicação.</span>
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#68635D] sm:text-base">
              Organize suas refeições, encontre receitas rapidinho e leve os
              ingredientes direto para sua lista de compras.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <div className="rounded-2xl border border-[#0C0A09]/10 bg-[#FFF9F2] px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#78716C]">
                  Refeições planejadas
                </p>
                <p className="mt-1 text-xl font-black">
                  {plannedMealsCount}
                  <span className="ml-1 text-xs font-bold text-[#78716C]">
                    / 28
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-[#0C0A09]/10 bg-[#FFF9F2] px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#78716C]">
                  Dias organizados
                </p>
                <p className="mt-1 text-sm font-extrabold">
                  Segunda a domingo
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:w-64 lg:flex-col">
            <button
              type="button"
              onClick={onGenerateAiPlan}
              disabled={isGeneratingAi}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#0C0A09] bg-[#FED74C] px-5 py-3 text-sm font-black shadow-[3px_3px_0_#0C0A09] transition hover:-translate-y-0.5 hover:bg-[#FFE477] active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGeneratingAi ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#0C0A09]" />
              ) : (
                <CalendarPlus className="h-4 w-4 text-[#0C0A09]" />
              )}
              {isGeneratingAi ? 'Gerando cardápio...' : 'Gerar cardápio'}
            </button>

            <button
              type="button"
              onClick={onExportToShoppingList}
              disabled={isExporting}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#0C0A09] bg-[#F57820] px-5 py-3 text-sm font-black text-white shadow-[3px_3px_0_#0C0A09] transition hover:-translate-y-0.5 hover:bg-[#D8620D] active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShoppingCart className="h-4 w-4" />
              {isExporting
                ? 'Atualizando lista...'
                : 'Enviar para lista de compras'}
            </button>

            <button
              type="button"
              onClick={onTogglePersonalization}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#0C0A09] px-5 py-3 text-sm font-black shadow-[3px_3px_0_#0C0A09] transition hover:-translate-y-0.5 active:translate-y-0 active:shadow-none ${
                showPersonalization
                  ? 'bg-[#FFF0E5]'
                  : 'bg-white hover:bg-[#FFF9F2]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              {showPersonalization ? 'Fechar personalização' : 'Personalizar dias'}
            </button>
          </div>
        </div>
      </section>

      {exportSuccessMessage && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-[#166534] bg-[#DCFCE7] p-4 text-sm font-bold text-[#166534] sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0" />
            {exportSuccessMessage}
          </span>
          <Link
            href="/shopping-list"
            className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#14532D]"
          >
            Ver lista de compras <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </>
  );
}
