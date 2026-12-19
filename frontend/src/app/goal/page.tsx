'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import GoalHeader from '../../components/goal/GoalHeader';
import GoalHeroSection from '../../components/goal/GoalHeroSection';
import GoalMarquee from '../../components/goal/GoalMarquee';
import GoalFridgeSimulator from '../../components/goal/GoalFridgeSimulator';
import GoalFeaturesGrid from '../../components/goal/GoalFeaturesGrid';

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

        {/* 4. WIDGET DE BUSCA REAL POR INGREDIENTES */}
        <GoalFridgeSimulator />

        {/* 5. SEÇÃO DE RECURSOS E DIFERENCIAIS */}
        <GoalFeaturesGrid />
      </main>

      {/* RODAPÉ INSTITUCIONAL */}
      <footer className="w-full bg-[#0C0A09] text-white py-12 px-4 sm:px-6 lg:px-8 mt-auto border-t-[3px] border-[#0C0A09]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <Image
                src="/tempera.webp"
                alt="Logo Tempera"
                width={32}
                height={32}
                className="w-8 h-8 neo-border-sm rounded-lg object-cover"
              />
              <span className="font-black text-2xl text-[#FED74C] font-display">Tempera</span>
            </div>
            <p className="text-xs text-zinc-400 font-medium max-w-sm">
              Culinária acessível, inclusiva e prática para cozinhar com autonomia no dia a dia.
            </p>
          </div>

          <div className="flex items-center gap-5 text-xs text-zinc-300 font-bold">
            <Link href="/feed" className="hover:text-[#FED74C] transition-colors">
              Explorar Receitas
            </Link>
            <Link href="/login" className="hover:text-[#FED74C] transition-colors">
              Entrar
            </Link>
            <Link href="/register" className="hover:text-[#FED74C] transition-colors">
              Criar Conta
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
