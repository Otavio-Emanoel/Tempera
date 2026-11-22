'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Search, Trophy } from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';

const NANO_CULINARY_TIPS = [
  'Oi! Eu sou o Nano, seu parceiro na cozinha!',
  'Dica: use os comandos de voz para cozinhar sem sujar a tela.',
  'Busque receitas com o que já tem na geladeira e evite desperdícios.',
  'Ative alto contraste ou fonte ampliada no seu perfil quando precisar.',
  'Confira sempre os alérgenos e texturas indicados em cada receita.',
];

/**
 * Seção Hero da landing page com apresentação do Tempera e interação estável com o mascote Nano.
 */
export default function GoalHeroSection() {
  const [tipIndex, setTipIndex] = useState(0);
  const [isReacting, setIsReacting] = useState(false);
  const reactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
    };
  }, []);

  const handleNanoClick = () => {
    setTipIndex((prev) => (prev + 1) % NANO_CULINARY_TIPS.length);
    setIsReacting(true);
    if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
    reactTimerRef.current = setTimeout(() => {
      setIsReacting(false);
    }, 700);
  };

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 flex flex-col lg:flex-row items-center justify-between gap-12">
      {/* Lado Esquerdo: Apresentação do Tempera */}
      <div className="flex-1 text-center lg:text-left">
        <div className="inline-flex items-center gap-2 bg-[#F57820] text-white neo-border-sm px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider font-display mb-4">
          <Trophy className="w-4 h-4 text-white" />
          <span>Objetivo do Projeto</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#0C0A09] font-display tracking-tight leading-tight mb-4">
          Culinária Inclusiva com Visão & Voz
        </h1>

        <p className="text-sm sm:text-base md:text-lg font-medium text-[#4A4A4A] max-w-2xl leading-relaxed mb-8">
          O <strong className="text-[#0C0A09] font-black">Tempera</strong> é uma plataforma de gastronomia adaptativa criada para ajudar pessoas com restrições alimentares, aversões sensoriais e necessidades motoras ou visuais a cozinhar com autonomia, sem precisar tocar na tela do dispositivo.
        </p>

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
          <a
            href="#simulador"
            className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl neo-border neo-shadow font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
          >
            <span>Buscar Receitas</span>
            <Search className="w-4 h-4" />
          </a>

          <Link
            href="/"
            className="bg-white hover:bg-zinc-100 active:scale-95 text-[#0C0A09] font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer"
          >
            Abrir Aplicativo
          </Link>
        </div>
      </div>

      {/* Lado Direito: Mascote Nano Interativo com dimensões fixas para evitar deslocamento de layout */}
      <div className="w-full lg:w-auto flex flex-col items-center justify-center shrink-0">
        <div className="w-full max-w-[360px] sm:w-[360px] h-[390px] sm:h-[400px] bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-between relative shrink-0">
          {/* Balão de Dicas com altura e largura fixas */}
          <div
            aria-live="polite"
            className="w-full h-16 bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-4 py-2 rounded-2xl neo-border neo-shadow-sm flex items-center justify-center text-center overflow-hidden shrink-0"
          >
            <span className="line-clamp-2 leading-snug">{NANO_CULINARY_TIPS[tipIndex]}</span>
          </div>

          {/* Container fixo do Mascote (apenas transform scale ao clicar/hover) */}
          <button
            type="button"
            onClick={handleNanoClick}
            className="w-44 h-44 flex items-center justify-center cursor-pointer focus:outline-none transition-transform duration-200 hover:scale-105 active:scale-95 shrink-0"
            aria-label="Toque no Nano para ver uma dica culinária"
            title="Toque no Nano para ver outra dica!"
          >
            <NanoMascot
              eyesOpen={!isReacting}
              showSweat={false}
              hatTilted={false}
              isWiggling={isReacting}
              isFloating={!isReacting}
              scale={1.05}
            />
          </button>

          <span className="text-xs font-black text-[#0C0A09] bg-white px-3.5 py-1.5 rounded-full neo-border-sm font-display shrink-0">
            Toque no Nano para ver uma dica!
          </span>
        </div>
      </div>
    </section>
  );
}
