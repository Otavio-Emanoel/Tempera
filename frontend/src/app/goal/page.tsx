'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import GoalHeroSection from '../../components/goal/GoalHeroSection';
import GoalFridgeSimulator from '../../components/goal/GoalFridgeSimulator';
import GoalFeaturesGrid from '../../components/goal/GoalFeaturesGrid';

export default function GoalPage() {
  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none animate-page-enter">
      {/* 1. NAVBAR SUPERIOR */}
      <header className="w-full bg-[#FFFFFF] neo-border-b px-4 sm:px-8 py-3.5 sticky top-0 z-30 flex items-center justify-between shadow-xs">
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={40}
            height={40}
            className="w-10 h-10 neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform"
            priority
          />
          <div>
            <span className="font-black text-xl sm:text-2xl text-[#0C0A09] font-display tracking-wide block leading-none">
              Tempera
            </span>
            <span className="text-[10px] font-bold text-[#F57820] uppercase tracking-wider">
              Projeto /goal & TCC
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="bg-[#FED74C] hover:bg-[#E5C038] active:scale-95 text-[#0C0A09] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer font-display flex items-center gap-2"
          >
            <span>Ir para o Feed</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* 2. HERO PRINCIPAL DO OBJETIVO DO PROJETO */}
      <GoalHeroSection />

      {/* 3. WIDGET SIMULADOR INTERATIVO "O QUE TEM NA MINHA GELADEIRA?" */}
      <GoalFridgeSimulator />

      {/* 4. SEÇÃO DE RECURSOS E DIFERENCIAIS */}
      <GoalFeaturesGrid />

      {/* RODAPÉ E CRÉDITOS DO PROJETO DE TCC */}
      <footer className="w-full bg-[#0C0A09] text-white py-12 px-4 sm:px-6 lg:px-8 mt-auto neo-border-t">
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
              Trabalho de Conclusão de Curso (TCC) • Etec Peruíbe • Centro Paula Souza
            </p>
          </div>

          <div className="text-xs text-zinc-400 font-medium">
            <p className="font-bold text-white mb-1">Tecnologias Utilizadas:</p>
            <p>Next.js 16 • React 19 • Fastify TypeScript • MediaPipe Hands • Expo React Native</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
