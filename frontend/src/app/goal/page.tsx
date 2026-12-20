'use client';

import React from 'react';
import GoalHeader from '../../components/goal/GoalHeader';
import GoalHeroSection from '../../components/goal/GoalHeroSection';
import GoalMarquee from '../../components/goal/GoalMarquee';
import GoalFridgeSimulator from '../../components/goal/GoalFridgeSimulator';
import GoalFeaturesGrid from '../../components/goal/GoalFeaturesGrid';
import GoalHowItWorks from '../../components/goal/GoalHowItWorks';
import GoalCtaFooter from '../../components/goal/GoalCtaFooter';

export default function GoalPage() {
  return (
    <div className="min-h-[100dvh] w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col">
      {/* 1. NAVBAR SUPERIOR */}
      <GoalHeader />

      <main id="conteudo-principal" className="w-full flex-1 flex flex-col">
        {/* 2. HERO PRINCIPAL DO TEMPERA */}
        <GoalHeroSection />

        {/* 3. FAIXA MARQUEE ACESSÍVEL */}
        <GoalMarquee />

        {/* 4. BANCADA DO CHEF — BUSCA REAL POR INGREDIENTES */}
        <GoalFridgeSimulator />

        {/* 5. BENTO DE RECURSOS E DIFERENCIAIS */}
        <GoalFeaturesGrid />

        {/* 6. COMO FUNCIONA EM 3 PASSOS */}
        <GoalHowItWorks />
      </main>

      {/* 7. CHAMADA FINAL E RODAPÉ INSTITUCIONAL */}
      <GoalCtaFooter />
    </div>
  );
}
