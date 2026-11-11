'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface LawyerNanoMascotProps {
  /** Dispara reação ao clicar no mascote */
  onTap?: () => void;
  /** Dispara a animação de martelo ao abrir o modal */
  autoStrike?: boolean;
  /** Estado alegre quando o usuário confirma/aceita */
  isCelebrating?: boolean;
  /** Escala customizada para encaixar em cabeçalhos ou modais */
  scale?: number;
}

/**
 * Mascote Nano Advogado construído artesanalmente em DOM + CSS Neo-Brutalista.
 * Possui piscada natural automática, flutuação idle, óculos redondos,
 * peruca jurídica no chapéu, colarinho com gravata e martelo de juiz interativo.
 */
export const LawyerNanoMascot: React.FC<LawyerNanoMascotProps> = ({
  onTap,
  autoStrike = true,
  isCelebrating = false,
  scale = 1,
}) => {
  const [eyesOpen, setEyesOpen] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isStriking, setIsStriking] = useState(false);
  const strikeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerGavelStrike = useCallback(() => {
    if (strikeTimeoutRef.current) {
      clearTimeout(strikeTimeoutRef.current);
    }
    // Reseta rapidamente para permitir re-disparo imediato em cliques seguidos
    setIsStriking(false);
    requestAnimationFrame(() => {
      setIsStriking(true);
    });
    strikeTimeoutRef.current = setTimeout(() => {
      setIsStriking(false);
    }, 900);
  }, []);

  // Piscada natural automática dos olhos
  useEffect(() => {
    let blinkCloseTimer: ReturnType<typeof setTimeout> | null = null;
    const blinkInterval = setInterval(() => {
      setEyesOpen(false);
      blinkCloseTimer = setTimeout(() => setEyesOpen(true), 140);
    }, 3200);

    return () => {
      clearInterval(blinkInterval);
      if (blinkCloseTimer) clearTimeout(blinkCloseTimer);
    };
  }, []);

  // Batida inicial de abertura ("Ordem no tribunal!")
  useEffect(() => {
    if (!autoStrike) return;
    const openTimer = setTimeout(() => {
      triggerGavelStrike();
    }, 220);

    return () => {
      clearTimeout(openTimer);
      if (strikeTimeoutRef.current) {
        clearTimeout(strikeTimeoutRef.current);
      }
    };
  }, [autoStrike, triggerGavelStrike]);

  const handleClick = () => {
    triggerGavelStrike();
    onTap?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label="Mascote Nano Advogado interativo - clique para bater o martelo"
      className="relative flex flex-col items-center justify-center select-none cursor-pointer focus:outline-none group"
      style={{ transform: `scale(${scale})` }}
    >
      {/* CONTAINER FLUTUANTE IDLE */}
      <div className={`relative flex flex-col items-center ${isStriking ? '' : 'animate-float'}`}>
        {/* CHAPÉU DO CHEF JURÍDICO + CACHOS DA PERUCA DE ADVOGADO */}
        <div
          className={`relative z-20 flex flex-col items-center -mb-3.5 transition-transform duration-300 ${
            isStriking
              ? 'animate-hat-pop'
              : isHovered
              ? '-translate-y-1 rotate-2'
              : '-rotate-3'
          }`}
        >
          {/* Topo Puffy + Rolinhos Laterais da Peruca Branca */}
          <div className="relative w-24 h-12 flex items-center justify-center filter drop-shadow-[2px_2px_0px_#0C0A09]">
            {/* Cacho Esquerdo da Peruca */}
            <div className="absolute left-0.5 bottom-0.5 w-9 h-9 rounded-full bg-[#FFFFFF] neo-border-sm z-10 flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full border-2 border-[#0C0A09]/30" />
            </div>
            {/* Cacho Direito da Peruca */}
            <div className="absolute right-0.5 bottom-0.5 w-9 h-9 rounded-full bg-[#FFFFFF] neo-border-sm z-10 flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full border-2 border-[#0C0A09]/30" />
            </div>
            {/* Domo Central */}
            <div className="absolute top-0 w-15 h-10.5 rounded-t-[24px] rounded-b-xl bg-[#FFFFFF] neo-border-sm z-20 flex items-center justify-center">
              <div className="w-6 h-1.5 bg-zinc-100 rounded-full -mt-4" />
            </div>
          </div>

          {/* Faixa Jurídica Azul Marinho com Símbolo Dourado */}
          <div className="relative w-16 h-4 bg-[#1E3A8A] -mt-2 neo-border-sm rounded-md z-30 flex items-center justify-center shadow-[1.5px_1.5px_0px_#0C0A09]">
            {/* Miniatura Dourada da Justiça */}
            <div className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FED74C]" />
              <span className="w-2.5 h-0.5 bg-[#FED74C] rounded-full" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#FED74C]" />
            </div>
          </div>
        </div>

        {/* CABEÇA / CORPO AMARELO DO NANO */}
        <div
          className={`relative w-26 h-21 bg-[#FED74C] rounded-[42px] neo-border shadow-[3px_3px_0px_#0C0A09] flex flex-col items-center justify-start pt-3 transition-transform duration-200 ${
            isStriking
              ? 'animate-wiggle'
              : isHovered
              ? 'scale-105'
              : ''
          }`}
        >
          {/* Sobrancelhas Intelectuais */}
          <div
            className={`flex justify-between w-13 z-30 mb-0.5 transition-transform duration-200 ${
              isStriking || isCelebrating ? '-translate-y-1' : isHovered ? '-translate-y-0.5' : ''
            }`}
          >
            <div className="w-4 h-1 bg-[#0C0A09] rounded-full -rotate-8" />
            <div className="w-4 h-1 bg-[#0C0A09] rounded-full rotate-8" />
          </div>

          {/* Bochechas Rosadas */}
          <div
            className={`absolute left-2.5 top-9.5 w-3 h-2 rounded-full bg-[rgba(245,120,32,0.5)] transition-transform ${
              isHovered || isCelebrating ? 'scale-125 bg-[rgba(245,120,32,0.75)]' : ''
            }`}
          />
          <div
            className={`absolute right-2.5 top-9.5 w-3 h-2 rounded-full bg-[rgba(245,120,32,0.5)] transition-transform ${
              isHovered || isCelebrating ? 'scale-125 bg-[rgba(245,120,32,0.75)]' : ''
            }`}
          />

          {/* OLHOS + ÓCULOS REDONDOS DE ADVOGADO */}
          <div
            className={`relative flex items-center justify-center w-16 h-7 z-30 transition-transform duration-200 ${
              isStriking ? '-translate-y-0.5 scale-105' : ''
            }`}
          >
            {/* Lente Esquerda + Olho */}
            <div className="relative w-7 h-7 rounded-full border-[2.5px] border-[#0C0A09] bg-white/30 flex items-center justify-center shadow-[1px_1px_0px_rgba(12,10,9,0.2)]">
              {isCelebrating ? (
                <div className="w-3.5 h-2 border-t-[3px] border-[#0C0A09] rounded-t-full mt-1" />
              ) : (
                <div className="relative w-4 h-4.5 bg-[#0C0A09] rounded-t-lg rounded-b-sm flex justify-end items-start p-0.5 overflow-hidden">
                  {/* Pálpebra deslizante que não esmaga o brilho branco */}
                  <div
                    className="absolute top-0 left-0 right-0 bg-[#FED74C] transition-all duration-150 z-20 pointer-events-none"
                    style={{
                      height: isHovered ? '3px' : eyesOpen ? '0px' : '18px',
                    }}
                  />
                  <div className="w-1.5 h-1.5 bg-[#FFFFFF] rounded-full z-10 flex-shrink-0" />
                </div>
              )}
            </div>

            {/* Ponte Central dos Óculos */}
            <div className="w-2 h-[2.5px] bg-[#0C0A09] -mx-0.5 -mt-0.5 z-40" />

            {/* Lente Direita + Olho */}
            <div className="relative w-7 h-7 rounded-full border-[2.5px] border-[#0C0A09] bg-white/30 flex items-center justify-center shadow-[1px_1px_0px_rgba(12,10,9,0.2)]">
              {isCelebrating ? (
                <div className="w-3.5 h-2 border-t-[3px] border-[#0C0A09] rounded-t-full mt-1" />
              ) : (
                <div className="relative w-4 h-4.5 bg-[#0C0A09] rounded-t-lg rounded-b-sm flex justify-end items-start p-0.5 overflow-hidden">
                  <div
                    className="absolute top-0 left-0 right-0 bg-[#FED74C] transition-all duration-150 z-20 pointer-events-none"
                    style={{
                      height: isHovered ? '3px' : eyesOpen ? '0px' : '18px',
                    }}
                  />
                  <div className="w-1.5 h-1.5 bg-[#FFFFFF] rounded-full z-10 flex-shrink-0" />
                </div>
              )}
            </div>
          </div>

          {/* BICO EM LOSANGO */}
          <div
            className={`w-3.5 h-3.5 bg-[#F57820] border-2 border-[#0C0A09] rotate-45 mt-0.5 z-20 transition-transform ${
              isStriking || isCelebrating ? 'scale-115' : ''
            }`}
          />

          {/* COLARINHO SOCIAL BRANCO + GRAVATA BORDEAUX FORMAL */}
          <div className="absolute -bottom-3 flex flex-col items-center z-30">
            {/* Abas do Colarinho */}
            <div className="flex items-start justify-center gap-0.5">
              <div className="w-3.5 h-2.5 bg-[#FFFFFF] border-2 border-[#0C0A09] rounded-bl-md skew-y-12" />
              <div className="w-3.5 h-2.5 bg-[#FFFFFF] border-2 border-[#0C0A09] rounded-br-md -skew-y-12" />
            </div>
            {/* Nó + Corpo da Gravata */}
            <div className="w-2.5 h-2 bg-[#B91C1C] border-[1.8px] border-[#0C0A09] rounded-xs -mt-2 z-40" />
            <div className="w-2.5 h-3.5 bg-[#991B1B] border-[1.8px] border-[#0C0A09] rounded-b-md -mt-0.5 rotate-45 -translate-y-0.5 z-30 shadow-[1px_1px_0px_#0C0A09]" />
          </div>
        </div>

        {/* MARTELO DE JUIZ ANIMADO + BASE DE MADEIRA */}
        <div className="absolute -right-5 bottom-0 z-40 flex flex-col items-center pointer-events-none">
          {/* Raios Dourados de Impacto ("TOC!") */}
          {isStriking && (
            <div className="absolute -top-2 right-0 flex gap-1 animate-gavel-impact">
              <span className="w-1 h-2.5 bg-[#FED74C] border border-[#0C0A09] rounded-full -rotate-25" />
              <span className="w-1 h-3 bg-[#F57820] border border-[#0C0A09] rounded-full rotate-12" />
            </div>
          )}

          {/* Conjunto do Martelo que gira e bate */}
          <div className={`flex items-center -mb-1 ${isStriking ? 'animate-gavel-strike' : ''}`}>
            {/* Cabo de Madeira */}
            <div className="w-5 h-1.5 bg-[#92400E] border-[1.8px] border-[#0C0A09] rounded-l-full -mr-0.5" />
            {/* Cabeça do Martelo com Faixa Dourada */}
            <div className="w-4 h-6 bg-[#B45309] border-2 border-[#0C0A09] rounded-sm flex items-center justify-center shadow-[1.5px_1.5px_0px_#0C0A09]">
              <div className="w-full h-1.5 bg-[#FED74C] border-y border-[#0C0A09]" />
            </div>
          </div>

          {/* Base / Apoio de Madeira do Tribunal */}
          <div className="w-7 h-2 bg-[#78350F] border-2 border-[#0C0A09] rounded-sm shadow-[1.5px_1.5px_0px_#0C0A09] translate-x-1.5" />
        </div>
      </div>
    </button>
  );
};

export default LawyerNanoMascot;
