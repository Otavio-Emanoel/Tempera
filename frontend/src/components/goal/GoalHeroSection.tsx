'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Hand, Mic, Sparkles, Trophy } from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';

type MascotState = 'idle' | 'happy' | 'laughing' | 'recovering';

/**
 * Seção Hero da página /goal com apresentação do projeto e interação com o mascote Nano.
 */
export default function GoalHeroSection() {
  const [mascotState, setMascotState] = useState<MascotState>('idle');
  const [mascotToast, setMascotToast] = useState('Oi! Eu sou o Nano!');
  const recoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (recoverTimerRef.current) clearTimeout(recoverTimerRef.current);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handlePlaygroundMascot = (state: 'happy' | 'laughing') => {
    if (mascotState !== 'idle') return;
    setMascotState(state);

    if (state === 'happy') {
      setMascotToast('Vamos cozinhar juntas receitas deliciosas!');
    } else {
      setMascotToast('HAHAHAHA!! Adoro cozinhar sem sujar as mãos!');
    }

    recoverTimerRef.current = setTimeout(() => setMascotState('recovering'), 1200);
    resetTimerRef.current = setTimeout(() => {
      setMascotState('idle');
      setMascotToast('Oi! Eu sou o Nano!');
    }, 1800);
  };

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 flex flex-col lg:flex-row items-center justify-between gap-12">
      {/* Lado Esquerdo: Textos do /goal */}
      <div className="flex-1 text-center lg:text-left">
        <div className="inline-flex items-center gap-2 bg-[#F57820] text-white neo-border-sm px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider font-display mb-4">
          <Trophy className="w-4 h-4 text-white" />
          <span>Objetivo do Projeto (/goal)</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#0C0A09] font-display tracking-tight leading-tight mb-4">
          Culinária Inclusiva com Visão & Voz
        </h1>

        <p className="text-sm sm:text-base md:text-lg font-medium text-[#4A4A4A] max-w-2xl leading-relaxed mb-8">
          O <strong className="text-[#0C0A09] font-black">Tempera</strong> é um ecossistema de gastronomia adaptativa criado por estudantes da Etec Peruíbe para ajudar pessoas com intolerâncias alimentares e deficiências motoras/visuais a cozinhar com autonomia total sem tocar na tela do dispositivo.
        </p>

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
          <a
            href="#simulador"
            className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl neo-border neo-shadow font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
          >
            <span>Testar Simulador de IA</span>
            <Sparkles className="w-4 h-4" />
          </a>

          <Link
            href="/"
            className="bg-white hover:bg-zinc-100 active:scale-95 text-[#0C0A09] font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer"
          >
            Abrir Aplicativo
          </Link>
        </div>

        {/* Badges de Destaque com Ícones Vetoriais */}
        <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-3">
          <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
            <Hand className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>MediaPipe Hands</span>
          </span>
          <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-[#0C0A09]" />
            <span>Web Speech API</span>
          </span>
          <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#F57820]" />
            <span>IA Culinária Tempera</span>
          </span>
        </div>
      </div>

      {/* Lado Direito: Mascote Nano Interativo na Hero */}
      <div className="w-full lg:w-auto flex flex-col items-center justify-center relative">
        <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 sm:p-12 flex flex-col items-center relative transform hover:rotate-1 transition-transform">
          {/* Toast do Nano */}
          <div className="bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-5 py-2 rounded-full neo-border neo-shadow-sm mb-6 animate-spring-pop">
            <span>{mascotToast}</span>
          </div>

          {/* Avatar Mascot */}
          <button
            onClick={() => handlePlaygroundMascot('laughing')}
            className="cursor-pointer focus:outline-none transition-transform hover:scale-105 active:scale-95"
            title="Clique no Nano!"
          >
            <NanoMascot
              eyesOpen={mascotState === 'idle' || mascotState === 'happy'}
              showSweat={false}
              hatTilted={false}
              isLaughing={mascotState === 'laughing'}
              isRecovering={mascotState === 'recovering'}
              isFloating={mascotState === 'idle'}
              scale={1.1}
            />
          </button>

          <span className="mt-4 text-xs font-black text-[#0C0A09] bg-white px-3 py-1 rounded-full neo-border-sm font-display">
            Toque no Nano para interagir!
          </span>
        </div>
      </div>
    </section>
  );
}
