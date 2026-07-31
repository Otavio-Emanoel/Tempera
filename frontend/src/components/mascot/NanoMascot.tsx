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
  isFloating = true,
  scale = 1,
}) => {
  return (
    <div
      className={`relative flex flex-col items-center justify-center transition-transform duration-500 select-none ${
        isFloating ? 'animate-float' : ''
      }`}
      style={{
        transform: `scale(${scale})`,
      }}
      aria-label="Mascote Pintinho Cozinheiro Nano"
    >
      {/* 👨‍🍳 CHAPÉU DE COZINHEIRO MASTER PUFFY (DESIGN PREMIUM) */}
      <div
        className={`relative z-20 flex flex-col items-center -mb-5 transition-transform duration-500 ease-out`}
        style={{
          transform: hatTilted ? 'translateX(-10px) rotate(-16deg)' : 'translateX(0px) rotate(0deg)',
        }}
      >
        {/* Estrutura Superior do Chapéu (Toque Volumétrico Puffy de Chef) */}
        <div className="relative w-28 h-18 flex items-center justify-center filter drop-shadow-[2px_3px_0px_#0C0A09]">
          {/* Puff Traseiro Esquerdo */}
          <div className="absolute left-0 bottom-1 w-14 h-13 rounded-full bg-[#FFFFFF] neo-border z-10" />
          
          {/* Puff Traseiro Direito */}
          <div className="absolute right-0 bottom-1 w-14 h-13 rounded-full bg-[#FFFFFF] neo-border z-10" />

          {/* Puff Central Grande Puffy */}
          <div className="absolute top-0 w-20 h-15 rounded-[32px] bg-[#FFFFFF] neo-border z-20 flex items-center justify-center">
            {/* Brilho de Luz no Topo do Chapéu */}
            <div className="absolute top-2 left-4 w-7 h-2.5 bg-zinc-100 rounded-full opacity-80" />
          </div>

          {/* Linhas Elegantes de Costura/Dobra do Chapéu (Estilo Toque Francês) */}
          <div className="absolute top-4 w-8 h-4 border-b-3 border-[#0C0A09] rounded-b-xl z-30 pointer-events-none" />
          <div className="absolute bottom-4 left-6 w-4 h-6 border-l-3 border-[#0C0A09] rounded-bl-xl z-30 pointer-events-none" />
          <div className="absolute bottom-4 right-6 w-4 h-6 border-r-3 border-[#0C0A09] rounded-br-xl z-30 pointer-events-none" />
        </div>

        {/* Faixa Base do Chapéu com Estilo Master Chef */}
        <div className="relative w-20 h-5.5 bg-[#FFFFFF] -mt-2.5 neo-border rounded-lg z-30 flex items-center justify-center neo-shadow-sm">
          {/* Detalhe de Estrelinha / Símbolo do Chef no Chapéu */}
          <div className="w-2.5 h-2.5 bg-[#FED74C] border border-[#0C0A09] rotate-45 flex items-center justify-center">
            <div className="w-1 h-1 bg-[#F57820] rounded-full" />
          </div>
        </div>
      </div>

      {/* 🐥 CABEÇA DO NANO */}
      <div
        className={`relative w-36 h-30 bg-[#FED74C] rounded-[60px] neo-border neo-shadow flex flex-col items-center justify-start pt-4 transition-transform duration-300 ${
          isWiggling ? 'animate-wiggle' : ''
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

        {/* Bochechas Rosadas */}
        <div className="absolute left-3.5 top-13 w-4 h-2.5 rounded-full bg-[rgba(245,120,32,0.4)]" />
        <div className="absolute right-3.5 top-13 w-4 h-2.5 rounded-full bg-[rgba(245,120,32,0.4)]" />

        {/* OLHOS DO NANO */}
        <div className="flex justify-between w-[72px] mb-1 z-20">
          {/* Olho Esquerdo */}
          <div
            className="w-6.5 h-7 bg-[#0C0A09] rounded-t-xl rounded-b-md flex justify-end items-start p-1 transition-transform duration-150 ease-in-out"
            style={{
              transform: eyesOpen ? 'scaleY(1)' : 'scaleY(0.1)',
            }}
          >
            <div className="w-2 h-2 bg-[#FFFFFF] rounded-full" />
          </div>

          {/* Olho Direito */}
          <div
            className="w-6.5 h-7 bg-[#0C0A09] rounded-t-xl rounded-b-md flex justify-end items-start p-1 transition-transform duration-150 ease-in-out"
            style={{
              transform: eyesOpen ? 'scaleY(1)' : 'scaleY(0.1)',
            }}
          >
            <div className="w-2 h-2 bg-[#FFFFFF] rounded-full" />
          </div>
        </div>

        {/* BICO EM LOSANGO */}
        <div className="w-[18px] h-[18px] bg-[#F57820] border-2.5 border-[#0C0A09] rotate-45 mt-0.5 z-20" />
      </div>
    </div>
  );
};

export default NanoMascot;
