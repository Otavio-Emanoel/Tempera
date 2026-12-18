'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { NanoMascot } from '../mascot/NanoMascot';
import { enterIsolatedGuestMode } from './authShared';

interface AuthChoiceScreenProps {
  onNavigateToLogin?: () => void;
  onNavigateToRegister?: () => void;
  onNavigateToGuest?: () => void;
}

export const AuthChoiceScreen: React.FC<AuthChoiceScreenProps> = ({
  onNavigateToLogin,
  onNavigateToRegister,
  onNavigateToGuest,
}) => {
  const [laughState, setLaughState] = useState<'idle' | 'laughing' | 'recovering'>('idle');
  const [isHovered, setIsHovered] = useState(false);
  const [laughText, setLaughText] = useState('Vamos cozinhar!');
  const [showToast, setShowToast] = useState(false);
  const [isEnteringGuest, setIsEnteringGuest] = useState(false);

  const handleGuestAccess = async () => {
    if (!onNavigateToGuest || isEnteringGuest) return;
    setIsEnteringGuest(true);
    try {
      const allowed = await enterIsolatedGuestMode();
      if (!allowed) {
        window.location.replace('/feed');
        return;
      }
      onNavigateToGuest();
    } finally {
      setIsEnteringGuest(false);
    }
  };

  const handleNanoClick = () => {
    if (laughState !== 'idle') return;

    const laughs = [
      'HAHAHAHA!!',
      'Rindo até chorar!!',
      'Huuum! Muito bom!',
      'Hahaha! Vamos lá!',
      'Adoro cozinhar!',
      'Vamos cozinhar juntos?',
    ];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);
    setLaughState('laughing');
    setShowToast(true);

    setTimeout(() => {
      setLaughState('recovering');
    }, 1100);

    setTimeout(() => {
      setLaughState('idle');
    }, 1550);

    setTimeout(() => {
      setShowToast(false);
    }, 2200);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col items-center justify-between px-4 py-6 md:py-10 select-none animate-page-enter">
      
      {/* 1. HERO SECTION COM MASCOTE NANO INTERATIVO */}
      <div className="w-full max-w-md mx-auto flex flex-col items-center text-center mt-2 sm:mt-4 z-10">
        
        {/* Toast de Risada Flutuante */}
        <div className="h-10 flex items-center justify-center mb-1">
          {showToast && (
            <div className="animate-spring-pop bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-5 py-2 rounded-full neo-border neo-shadow-sm flex items-center gap-2 cursor-pointer">
              <span>{laughText}</span>
            </div>
          )}
        </div>

        {/* AVATAR NANO CLICÁVEL COM INTERAÇÃO DE HOVER NOS OLHOS */}
        <button
          onClick={handleNanoClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="group relative cursor-pointer focus:outline-none transition-transform duration-300 hover:scale-105 active:scale-95 mb-3"
          aria-label="Clique no mascote Nano para fazê-lo rir"
          title="Bem-vindo ao Tempera, onde a culinária encontra a tecnologia!"
        >
          <NanoMascot
            eyesOpen={laughState === 'idle'}
            showSweat={false}
            hatTilted={false}
            isLaughing={laughState === 'laughing'}
            isRecovering={laughState === 'recovering'}
            isHovered={isHovered}
            isFloating={laughState === 'idle'}
            scale={0.9}
          />
        </button>

        {/* BADGE DO TÍTULO TEMPERA */}
        <div className="bg-[#F57820] neo-border neo-shadow px-8 py-2 rounded-2xl mb-3 transform hover:rotate-1 hover:scale-105 transition-all duration-200">
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-wider font-display">
            Tempera
          </h1>
        </div>

        {/* Título de Boas-vindas */}
        <h2 className="text-2xl sm:text-3xl font-black text-[#0C0A09] tracking-tight font-display">
          Sua cozinha inteligente
        </h2>
        <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-1 max-w-xs">
          Bem-vindo ao Tempera, onde a culinária encontra a tecnologia!
        </p>
      </div>

      {/* 2. CARD PRINCIPAL DE AÇÕES */}
      <div className="w-full max-w-sm sm:max-w-md mx-auto my-auto bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-4 z-10 transform transition-all duration-300 hover:-translate-y-1">
        <h3 className="text-lg sm:text-xl font-black text-[#0C0A09] mb-1 text-center font-display">
          Como deseja começar?
        </h3>

        {/* BOTÃO 1: CRIAR CONTA */}
        <button
          onClick={onNavigateToRegister}
          className="group w-full bg-[#FED74C] hover:bg-[#E5C038] text-[#0C0A09] font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer flex items-center justify-between"
        >
          <span className="font-display">Criar minha conta</span>
          <span className="w-9 h-9 bg-[#FFFFFF] neo-border-sm rounded-xl flex items-center justify-center text-lg font-black transition-transform duration-300 group-hover:translate-x-1.5 group-hover:bg-[#F57820] group-hover:text-white">
            →
          </span>
        </button>

        {/* BOTÃO 2: FAZER LOGIN */}
        <button
          onClick={onNavigateToLogin}
          className="w-full bg-[#FFFFFF] hover:bg-zinc-100 text-[#0C0A09] font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer text-center font-display"
        >
          Já tenho uma conta (Login)
        </button>

        {/* BOTÃO 3: VISITANTE */}
        {onNavigateToGuest && (
          <button
            onClick={handleGuestAccess}
            disabled={isEnteringGuest}
            className="mt-1 text-xs sm:text-sm font-bold text-[#787878] hover:text-[#F57820] disabled:opacity-50 underline decoration-2 underline-offset-4 cursor-pointer transition-colors"
          >
            {isEnteringGuest ? 'Preparando acesso...' : 'Explorar como visitante'}
          </button>
        )}
      </div>

      {/* 3. RODAPÉ DA TELA */}
      <footer className="z-10 text-center pt-2 flex flex-col items-center gap-1">
        <p className="text-xs font-semibold text-[#787878]">
          Tempera — Culinária Acessível
        </p>
        <Link
          href="/goal"
          className="text-xs font-black text-[#F57820] hover:underline font-display"
        >
          Conheça o projeto Tempera →
        </Link>
      </footer>
    </div>
  );
};

export default AuthChoiceScreen;
