'use client';

import React from 'react';

interface NanoMascotProps {
  /** Indica se os olhos estão abertos ou piscando */
  eyesOpen?: boolean;
  /** Gotinha de suor de apressado ao correr */
  showSweat?: boolean;
  /** Chapéu inclinado durante a corrida */
  hatTilted?: boolean;
  /** Balanço de comemoração da cabeça ao concluir */
  isWiggling?: boolean;
  /** Animação de riso dramático */
  isLaughing?: boolean;
  /** Estado de transição suave após rir */
  isRecovering?: boolean;
  /** Olhos levemente entreabertos por hover */
  isHovered?: boolean;
  /** Flutuação contínua idle */
  isFloating?: boolean;
  /** Escala customizada para responsividade */
  scale?: number;
}

export const NanoMascot: React.FC<NanoMascotProps> = ({
  eyesOpen = true,
  showSweat = true,
  hatTilted = true,
  isWiggling = false,
  isLaughing = false,
  isRecovering = false,
  isHovered = false,
  isFloating = true,
  scale = 1,
}) => {
  return (
    <div
      className={`relative flex flex-col items-center justify-center transition-transform duration-300 select-none ${
        isFloating && !isLaughing && !isRecovering ? 'animate-float' : ''
      }`}
      style={{
        transform: `scale(${scale})`,
      }}
      aria-label="Mascote Pintinho Cozinheiro Nano"
    >
      {/* 👨‍🍳 CHAPÉU DE COZINHEIRO MASTER PUFFY */}
      <div
        className={`relative z-20 flex flex-col items-center -mb-5 transition-transform duration-300 ease-out ${
          isLaughing
            ? 'animate-hat-pop'
            : isRecovering
            ? 'translate-y-0 rotate-0 transition-transform duration-400'
            : isHovered
            ? '-translate-y-1 rotate-2 transition-transform duration-300'
            : ''
        }`}
        style={{
          transform:
            !isLaughing && !isRecovering && !isHovered && hatTilted
              ? 'translateX(-10px) rotate(-16deg)'
              : undefined,
        }}
      >
        {/* Estrutura Superior do Chapéu */}
        <div className="relative w-28 h-18 flex items-center justify-center filter drop-shadow-[2px_3px_0px_#0C0A09]">
          {/* Puff Esquerdo */}
          <div className="absolute left-0 bottom-1 w-14 h-13 rounded-full bg-[#FFFFFF] neo-border z-10" />
          
          {/* Puff Direito */}
          <div className="absolute right-0 bottom-1 w-14 h-13 rounded-full bg-[#FFFFFF] neo-border z-10" />

          {/* Puff Central */}
          <div className="absolute top-0 w-20 h-15 rounded-[32px] bg-[#FFFFFF] neo-border z-20 flex items-center justify-center">
            <div className="absolute top-2 left-4 w-7 h-2.5 bg-zinc-100 rounded-full opacity-80" />
          </div>

          {/* Dobras do Chapéu */}
          <div className="absolute top-4 w-8 h-4 border-b-3 border-[#0C0A09] rounded-b-xl z-30 pointer-events-none" />
          <div className="absolute bottom-4 left-6 w-4 h-6 border-l-3 border-[#0C0A09] rounded-bl-xl z-30 pointer-events-none" />
          <div className="absolute bottom-4 right-6 w-4 h-6 border-r-3 border-[#0C0A09] rounded-br-xl z-30 pointer-events-none" />
        </div>

        {/* Faixa Base do Chapéu com Estrela do Chef */}
        <div className="relative w-20 h-5.5 bg-[#FFFFFF] -mt-2.5 neo-border rounded-lg z-30 flex items-center justify-center neo-shadow-sm">
          <div className="w-2.5 h-2.5 bg-[#FED74C] border border-[#0C0A09] rotate-45 flex items-center justify-center">
            <div className="w-1 h-1 bg-[#F57820] rounded-full" />
          </div>
        </div>
      </div>

      {/* 🐥 CABEÇA DO NANO (Corpo Amarelo com proporções perfeitas) */}
      <div
        className={`relative w-36 h-30 bg-[#FED74C] rounded-[60px] neo-border neo-shadow flex flex-col items-center justify-start pt-5 transition-all duration-300 ${
          isLaughing
            ? 'animate-laugh-shake'
            : isRecovering
            ? 'scale-100 rotate-0 transition-all duration-400 ease-out'
            : isWiggling
            ? 'animate-wiggle'
            : isHovered
            ? 'scale-105 transition-transform duration-300'
            : ''
        }`}
      >
        {/* Gotinha de Suor de Apressado */}
        <div
          className={`absolute top-3 right-4 z-30 transition-opacity duration-500 ${
            showSweat ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="w-3.5 h-3.5 bg-[#38BDF8] border-2 border-[#0C0A09] rounded-tl-full rounded-br-full -rotate-45" />
        </div>

        {/* Lágrimas de Riso Espirrando */}
        {isLaughing && (
          <>
            <div className="absolute top-5 left-1 z-40 animate-tear-left">
              <div className="w-3 h-4 bg-[#38BDF8] border-2 border-[#0C0A09] rounded-tl-full rounded-br-full -rotate-45" />
            </div>
            <div className="absolute top-5 right-1 z-40 animate-tear-right">
              <div className="w-3 h-4 bg-[#38BDF8] border-2 border-[#0C0A09] rounded-tl-full rounded-br-full -rotate-45" />
            </div>
          </>
        )}

        {/* Bochechas Rosadas Alinhadas Perfeitamente */}
        <div
          className={`absolute left-3.5 top-12 w-4 h-2.5 rounded-full bg-[rgba(245,120,32,0.5)] transition-all duration-300 ${
            isHovered ? 'scale-125 bg-[rgba(245,120,32,0.7)]' : ''
          }`}
        />
        <div
          className={`absolute right-3.5 top-12 w-4 h-2.5 rounded-full bg-[rgba(245,120,32,0.5)] transition-all duration-300 ${
            isHovered ? 'scale-125 bg-[rgba(245,120,32,0.7)]' : ''
          }`}
        />

        {/* CAIXA DE OLHOS COM SISTEMA DE PÁLPEBRA FLUIDA (O Brilho Branco NUNCA é achatado!) */}
        <div className="flex justify-between w-[72px] h-7 items-center mb-1 z-20">
          {isLaughing ? (
            <>
              <div className="w-6.5 h-4 border-t-4 border-[#0C0A09] rounded-t-full transition-all" />
              <div className="w-6.5 h-4 border-t-4 border-[#0C0A09] rounded-t-full transition-all" />
            </>
          ) : (
            <>
              {/* Olho Esquerdo com Pálpebra Deslizante */}
              <div className="relative w-6.5 h-7 bg-[#0C0A09] rounded-t-xl rounded-b-md flex justify-end items-start p-1 overflow-hidden">
                {/* Pálpebra Amarela que Desce sem achatar o brilho */}
                <div
                  className="absolute top-0 left-0 right-0 bg-[#FED74C] transition-all duration-200 ease-out z-20 pointer-events-none"
                  style={{
                    height: isHovered ? '6px' : isRecovering ? '5px' : eyesOpen ? '0px' : '23px',
                  }}
                />
                {/* Brilho do Olho (Bolinha Branca 100% Circular e Perfeita) */}
                <div className="w-2 h-2 bg-[#FFFFFF] rounded-full z-10 flex-shrink-0" />
              </div>

              {/* Olho Direito com Pálpebra Deslizante */}
              <div className="relative w-6.5 h-7 bg-[#0C0A09] rounded-t-xl rounded-b-md flex justify-end items-start p-1 overflow-hidden">
                {/* Pálpebra Amarela que Desce sem achatar o brilho */}
                <div
                  className="absolute top-0 left-0 right-0 bg-[#FED74C] transition-all duration-200 ease-out z-20 pointer-events-none"
                  style={{
                    height: isHovered ? '6px' : isRecovering ? '5px' : eyesOpen ? '0px' : '23px',
                  }}
                />
                {/* Brilho do Olho (Bolinha Branca 100% Circular e Perfeita) */}
                <div className="w-2 h-2 bg-[#FFFFFF] rounded-full z-10 flex-shrink-0" />
              </div>
            </>
          )}
        </div>

        {/* BICO EM LOSANGO */}
        <div
          className={`w-[18px] h-[18px] bg-[#F57820] border-2.5 border-[#0C0A09] rotate-45 mt-1 z-20 transition-all duration-300 ${
            isLaughing ? 'scale-125 rotate-50' : isHovered ? 'scale-105 rotate-45' : 'scale-100 rotate-45'
          }`}
        />
      </div>
    </div>
  );
};

export default NanoMascot;
