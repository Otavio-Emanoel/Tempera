'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  Mic,
  Hand,
  Eye,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';
import styles from './goal.module.css';

const NANO_CULINARY_TIPS = [
  'Oi! Eu sou o Nano, seu parceiro de bancada.',
  'Use comandos de voz para cozinhar sem sujar a tela.',
  'Combine ingredientes da geladeira e evite desperdício.',
  'Ative alto contraste ou fonte ampliada no seu perfil.',
  'Cada receita destaca alérgenos e texturas sensoriais.',
];

const HERO_PILLARS = [
  { label: 'Voz nativa', icon: Mic },
  { label: 'Gestos sem toque', icon: Hand },
  { label: 'Alto contraste', icon: Eye },
  { label: 'Filtros sensoriais', icon: ShieldCheck },
];

/**
 * Seção Hero editorial Neo-Brutalista da landing page (/goal) com mascote Nano interativo e zero CLS.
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
    <section
      className={`${styles.dotGridHero} w-full relative overflow-x-clip border-b-[3px] border-[#0C0A09]`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
        {/* Coluna Esquerda: Headline Editorial + CTAs */}
        <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider font-display mb-6 -rotate-1">
            <Sparkles className="w-3.5 h-3.5 text-[#0C0A09]" aria-hidden="true" />
            <span>Voz • Gestos • IA Inclusiva</span>
          </div>

          <h1
            className={`${styles.heroTitle} font-black text-[#0C0A09] font-display mb-6 max-w-[16ch]`}
          >
            Cozinhe do{' '}
            <span className="inline-block bg-[#F57820] text-[#0C0A09] neo-border px-3 py-0.5 sm:px-4 rounded-2xl shadow-[4px_4px_0px_#0C0A09] -rotate-1 my-1">
              seu jeito
            </span>
            , sem tocar na tela.
          </h1>

          <p className="text-base sm:text-lg font-medium text-[#4A4A4A] max-w-[52ch] leading-relaxed mb-8">
            O <strong className="text-[#0C0A09] font-black">Tempera</strong> é uma plataforma
            culinária adaptativa feita para quem tem restrições alimentares, aversões a texturas ou
            necessidades motoras e visuais — com controle por voz, gestos diante da câmera e receitas
            com o que já está na sua geladeira.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-9 w-full sm:w-auto">
            <a
              href="#simulador"
              className={`${styles.brutalBtn} min-h-[52px] w-full sm:w-auto bg-[#F57820] hover:bg-[#FFA361] text-[#0C0A09] font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl font-display inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-3`}
            >
              <span>Testar na Geladeira</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </a>

            <Link
              href="/feed"
              className={`${styles.brutalBtn} min-h-[52px] w-full sm:w-auto bg-[#FFFFFF] hover:bg-[#FED74C] text-[#0C0A09] font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl font-display inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-3`}
            >
              <span>Explorar Receitas</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Selos honestos dos pilares do sistema */}
          <ul
            aria-label="Diferenciais de acessibilidade do Tempera"
            className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5"
          >
            {HERO_PILLARS.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className={`${styles.goalTagPill} inline-flex items-center gap-1.5 bg-[#FFFFFF] border-2 border-[#0C0A09] px-3 py-1.5 rounded-xl text-xs font-black text-[#0C0A09] font-display shadow-[2px_2px_0px_#0C0A09]`}
              >
                <Icon className="w-3.5 h-3.5 text-[#0C0A09]" aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Coluna Direita: Palco Retro-Brutalista do Mascote Nano (dimensões estáveis, zero CLS) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center w-full">
          <div className="w-full max-w-[380px] flex flex-col gap-3">
            <div className={`${styles.brutalCard} bg-[#FED74C] rounded-3xl overflow-hidden flex flex-col`}>
              {/* Barra superior estilo janela retro */}
              <div className="bg-[#0C0A09] text-[#FFFFFF] px-4 py-2.5 flex items-center justify-between border-b-[3px] border-[#0C0A09]">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-3 h-3 rounded-full bg-[#F57820] border border-[#FFFFFF]/30" />
                  <span className="w-3 h-3 rounded-full bg-[#FED74C] border border-[#FFFFFF]/30" />
                  <span className="w-3 h-3 rounded-full bg-[#FFFFFF] border border-[#FFFFFF]/30" />
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest text-[#FED74C] font-display">
                  NANO • DICA {tipIndex + 1}/{NANO_CULINARY_TIPS.length}
                </span>
              </div>

              {/* Palco interno fixo */}
              <div className="p-5 sm:p-6 flex flex-col items-center justify-between gap-4 min-h-[346px]">
                {/* Balão de fala fixo (zero layout shift) */}
                <div
                  aria-live="polite"
                  className="relative w-full min-h-[68px] bg-[#FFFFFF] text-[#0C0A09] neo-border-sm rounded-2xl px-4 py-3 flex items-center justify-center text-center shadow-[3px_3px_0px_#0C0A09]"
                >
                  <p className="text-xs sm:text-sm font-black leading-snug font-display">
                    {NANO_CULINARY_TIPS[tipIndex]}
                  </p>
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 bg-[#FFFFFF] border-r-2 border-b-2 border-[#0C0A09] rotate-45 absolute -bottom-2 left-1/2 -translate-x-1/2"
                  />
                </div>

                {/* Container fixo do mascote */}
                <button
                  type="button"
                  onClick={handleNanoClick}
                  className="w-44 h-44 flex items-center justify-center cursor-pointer focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-4 rounded-3xl transition-transform duration-200 hover:scale-105 active:scale-95 shrink-0"
                  aria-label="Toque no Nano para ver outra dica culinária"
                >
                  <NanoMascot
                    eyesOpen={!isReacting}
                    showSweat={false}
                    hatTilted={false}
                    isWiggling={isReacting}
                    isFloating={!isReacting}
                    scale={0.92}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleNanoClick}
                  className={`${styles.brutalBtnSm} min-h-[40px] bg-[#FFFFFF] hover:bg-[#FFF9F2] text-[#0C0A09] text-xs font-black px-4 py-2 rounded-full font-display cursor-pointer`}
                >
                  Próxima dica do Nano →
                </button>
              </div>
            </div>

            {/* Faixa decorativa inferior alinhada ao palco (sem sobreposição) */}
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 bg-[#0C0A09] text-[#FED74C] text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl font-display border-2 border-[#0C0A09]">
                Modo Hands-Free
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#FFFFFF] text-[#0C0A09] text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl font-display border-2 border-[#0C0A09] shadow-[2px_2px_0px_#0C0A09]">
                Sem glúten • Zero lactose
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
