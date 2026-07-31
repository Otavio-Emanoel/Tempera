'use client';

import React, { useState } from 'react';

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
  const [isLaughing, setIsLaughing] = useState(false);
  const [laughText, setLaughText] = useState('🤣 HAHAHAHA!! 🐥💛');
  const [showToast, setShowToast] = useState(false);

  const handleNanoClick = () => {
    const laughs = [
      '🤣 HAHAHAHA!! 🐥💛',
      '😂 Rindo até chorar!! 🐥',
      '🍳 Huuum! Kkkkk! 😋',
      '👨‍🍳 Hahaha! Vamos lá! 🎉',
      '🐥 Hahaha! Adoro isso! 😂',
      '🐥 Vamos cozinhar? 🍳',
    ];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);
    setIsLaughing(true);
    setShowToast(true);

    setTimeout(() => {
      setIsLaughing(false);
    }, 1800);

    setTimeout(() => {
      setShowToast(false);
    }, 2400);
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col items-center justify-between px-4 py-8 md:py-12 select-none animate-fade-in">
      
      {/* 1. HERO SECTION COM MINI AVATAR NANO INTERATIVO */}
      <div className="w-full max-w-md mx-auto flex flex-col items-center text-center mt-2 sm:mt-6 z-10">
        
        {/* Toast de Risada Flutuante */}
        <div
          className={`transition-all duration-300 transform mb-2 ${
            showToast
              ? 'opacity-100 -translate-y-2 scale-100'
              : 'opacity-0 translate-y-2 scale-90 pointer-events-none'
          }`}
        >
          <div className="bg-[#0C0A09] text-[#FED74C] font-bold text-xs sm:text-sm px-4 py-1.5 rounded-full neo-border neo-shadow-sm flex items-center gap-1.5">
            {laughText}
          </div>
        </div>

        {/* AVATAR MINI NANO CLICÁVEL */}
        <button
          onClick={handleNanoClick}
          className="group relative cursor-pointer focus:outline-none transition-transform duration-200 hover:scale-105 active:scale-95 mb-4"
          aria-label="Clique no mascote Nano para interagir"
          title="Toque no Nano!"
        >
          {/* Chapéu de Cozinheiro Mini */}
          <div className="relative z-20 flex flex-col items-center -mb-2">
            <div className="w-13 h-7 bg-[#FFFFFF] neo-border-sm rounded-t-xl" />
            <div className="w-11 h-2.5 bg-[#FFFFFF] -mt-1 neo-border-sm rounded-sm z-30" />
          </div>

          {/* Cabeça do Nano Mini */}
          <div
            className={`relative w-22 h-18 bg-[#FED74C] rounded-[33px] neo-border-sm neo-shadow flex flex-col items-center justify-center pt-2 transition-transform ${
              isLaughing ? 'animate-wiggle scale-110' : ''
            }`}
          >
            {/* Lágrimas de Risada */}
            {isLaughing && (
              <>
                <div className="absolute top-4 left-2 w-2.5 h-3 bg-[#38BDF8] border border-[#0C0A09] rounded-tl-full rounded-br-full -rotate-45 animate-bounce" />
                <div className="absolute top-4 right-2 w-2.5 h-3 bg-[#38BDF8] border border-[#0C0A09] rounded-tl-full rounded-br-full -rotate-45 animate-bounce" />
              </>
            )}

            {/* Olhos Mini (Normais vs Olhos de Risada ^ ^) */}
            {isLaughing ? (
              <div className="flex justify-between w-10 mb-1 z-10">
                <div className="w-3.5 h-2.5 border-t-3 border-[#0C0A09] rounded-t-full" />
                <div className="w-3.5 h-2.5 border-t-3 border-[#0C0A09] rounded-t-full" />
              </div>
            ) : (
              <div className="flex justify-between w-10 mb-1 z-10">
                <div className="w-3.5 h-4 bg-[#0C0A09] rounded-t-md rounded-b-sm flex justify-end p-0.5">
                  <div className="w-1 h-1 bg-white rounded-full" />
                </div>
                <div className="w-3.5 h-4 bg-[#0C0A09] rounded-t-md rounded-b-sm flex justify-end p-0.5">
                  <div className="w-1 h-1 bg-white rounded-full" />
                </div>
              </div>
            )}

            {/* Bico Mini */}
            <div className="w-2.5 h-2.5 bg-[#F57820] border border-[#0C0A09] rotate-45 z-10" />
          </div>
        </button>

        {/* BADGE DO TÍTULO TEMPERA */}
        <div className="bg-[#F57820] neo-border neo-shadow px-6 py-1.5 sm:px-8 sm:py-2 rounded-xl mb-3 transform hover:rotate-1 transition-transform">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-wider">
            Tempera
          </h1>
        </div>

        {/* Título de Boas-vindas */}
        <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] tracking-tight">
          Sua cozinha inteligente
        </h2>
        <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-1 max-w-xs">
          Escolha como deseja acessar a plataforma
        </p>
      </div>

      {/* 2. CARD PRINCIPAL DE AÇÕES (NEO-BRUTALISM) */}
      <div className="w-full max-w-sm sm:max-w-md mx-auto my-auto bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-4 z-10 transform transition-transform hover:scale-[1.01]">
        <h3 className="text-base sm:text-lg font-black text-[#0C0A09] mb-1 text-center">
          Como deseja começar?
        </h3>

        {/* BOTÃO 1: CRIAR CONTA */}
        <button
          onClick={onNavigateToRegister}
          className="group w-full bg-[#FED74C] hover:bg-[#E5C038] text-[#0C0A09] font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer flex items-center justify-between"
        >
          <span>Criar minha conta</span>
          <span className="w-8 h-8 bg-[#FFFFFF] neo-border-sm rounded-xl flex items-center justify-center text-base font-black transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </button>

        {/* BOTÃO 2: FAZER LOGIN */}
        <button
          onClick={onNavigateToLogin}
          className="w-full bg-[#FFFFFF] hover:bg-zinc-100 text-[#0C0A09] font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer text-center"
        >
          Já tenho uma conta (Login)
        </button>

        {/* BOTÃO 3: VISITANTE */}
        {onNavigateToGuest && (
          <button
            onClick={onNavigateToGuest}
            className="mt-2 text-xs sm:text-sm font-bold text-[#787878] hover:text-[#0C0A09] underline decoration-2 underline-offset-4 cursor-pointer transition-colors"
          >
            Explorar como visitante
          </button>
        )}
      </div>

      {/* 3. RODAPÉ DA TELA */}
      <footer className="z-10 text-center pt-4">
        <p className="text-xs font-semibold text-[#787878]">
          TCC • Culinária Acessível com Inteligência Artificial
        </p>
      </footer>
    </div>
  );
};

export default AuthChoiceScreen;
