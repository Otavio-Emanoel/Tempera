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

const BASE_WIDTH = 136;
const BASE_HEIGHT = 154;

/**
 * Mascote Nano Advogado construído no mesmo padrão visual Neo-Brutalista do NanoMascot.
 * Possui peruca/chapéu jurídico em SVG, óculos redondos, colarinho com gravata e martelo interativo.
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
    setIsStriking(false);
    requestAnimationFrame(() => {
      setIsStriking(true);
    });
    strikeTimeoutRef.current = setTimeout(() => {
      setIsStriking(false);
    }, 900);
  }, []);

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

  const scaledWidth = Math.max(1, Math.round(BASE_WIDTH * scale));
  const scaledHeight = Math.max(1, Math.round(BASE_HEIGHT * scale));

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label="Mascote Nano Advogado interativo - clique para bater o martelo"
      className="relative inline-flex items-start justify-center select-none cursor-pointer focus:outline-none group shrink-0"
      style={{
        width: `${scaledWidth}px`,
        height: `${scaledHeight}px`,
      }}
    >
      <div
        className="shrink-0"
        style={{
          width: `${BASE_WIDTH}px`,
          height: `${BASE_HEIGHT}px`,
          transform: scale === 1 ? undefined : `scale(${scale})`,
          transformOrigin: 'top center',
        }}
      >
        {/* CONTAINER FLUTUANTE IDLE */}
        <div
          className={`relative w-full h-full flex flex-col items-center justify-end pb-3 ${
            isStriking ? '' : 'animate-float'
          }`}
        >
          {/* CHAPÉU JURÍDICO + CACHOS DA PERUCA EM SVG CONSISTENTE COM O NANO */}
          <div
            className={`relative z-20 -mb-[14px] transition-transform duration-300 ${
              isStriking
                ? 'animate-hat-pop'
                : isHovered
                ? '-translate-y-1 rotate-2'
                : ''
            }`}
          >
            <svg
              width="98"
              height="56"
              viewBox="0 0 112 64"
              fill="none"
              aria-hidden="true"
              className="overflow-visible drop-shadow-[2px_2px_0px_#0C0A09]"
            >
              {/* Cacho esquerdo da peruca */}
              <circle cx="22" cy="36" r="14" fill="#FFFFFF" stroke="#0C0A09" strokeWidth="3.5" />
              <circle cx="22" cy="36" r="5.5" fill="none" stroke="#0C0A09" strokeOpacity="0.35" strokeWidth="2.5" />

              {/* Cacho direito da peruca */}
              <circle cx="90" cy="36" r="14" fill="#FFFFFF" stroke="#0C0A09" strokeWidth="3.5" />
              <circle cx="90" cy="36" r="5.5" fill="none" stroke="#0C0A09" strokeOpacity="0.35" strokeWidth="2.5" />

              {/* Domo superior do chapéu jurídico */}
              <path
                d="M27 44 L27 26 C27 10, 41 4, 56 4 C71 4, 85 10, 85 26 L85 44 Z"
                fill="#FFFFFF"
                stroke="#0C0A09"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d="M42 15 C49 11, 59 10, 66 13"
                stroke="#E4E4E7"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Faixa azul marinho com emblema dourado da Justiça */}
              <path
                d="M23 41 C45 37, 67 37, 89 41 L87 55 C66 51, 46 51, 25 55 Z"
                fill="#1E3A8A"
                stroke="#0C0A09"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <circle cx="48" cy="46" r="2.6" fill="#FED74C" />
              <rect x="52" y="45" width="8" height="2" rx="1" fill="#FED74C" />
              <circle cx="64" cy="46" r="2.6" fill="#FED74C" />
            </svg>
          </div>

          {/* CABEÇA / CORPO AMARELO DO NANO */}
          <div
            className={`relative w-[104px] h-[84px] bg-[#FED74C] rounded-[42px] neo-border shadow-[3px_3px_0px_#0C0A09] flex flex-col items-center justify-start pt-3 transition-transform duration-200 ${
              isStriking
                ? 'animate-wiggle'
                : isHovered
                ? 'scale-105'
                : ''
            }`}
          >
            {/* Sobrancelhas Intelectuais */}
            <div
              className={`flex justify-between w-[52px] z-30 mb-0.5 transition-transform duration-200 ${
                isStriking || isCelebrating ? '-translate-y-1' : isHovered ? '-translate-y-0.5' : ''
              }`}
            >
              <div className="w-4 h-1 bg-[#0C0A09] rounded-full -rotate-8" />
              <div className="w-4 h-1 bg-[#0C0A09] rounded-full rotate-8" />
            </div>

            {/* Bochechas Rosadas */}
            <div
              className={`absolute left-2.5 top-[38px] w-3 h-2 rounded-full bg-[rgba(245,120,32,0.5)] transition-transform ${
                isHovered || isCelebrating ? 'scale-125 bg-[rgba(245,120,32,0.75)]' : ''
              }`}
            />
            <div
              className={`absolute right-2.5 top-[38px] w-3 h-2 rounded-full bg-[rgba(245,120,32,0.5)] transition-transform ${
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
                  <div className="relative w-4 h-[18px] bg-[#0C0A09] rounded-t-lg rounded-b-sm flex justify-end items-start p-0.5 overflow-hidden">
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
                  <div className="relative w-4 h-[18px] bg-[#0C0A09] rounded-t-lg rounded-b-sm flex justify-end items-start p-0.5 overflow-hidden">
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
              <div className="flex items-start justify-center gap-0.5">
                <div className="w-3.5 h-2.5 bg-[#FFFFFF] border-2 border-[#0C0A09] rounded-bl-md skew-y-12" />
                <div className="w-3.5 h-2.5 bg-[#FFFFFF] border-2 border-[#0C0A09] rounded-br-md -skew-y-12" />
              </div>
              <div className="w-2.5 h-2 bg-[#B91C1C] border-[1.8px] border-[#0C0A09] rounded-xs -mt-2 z-40" />
              <div className="w-2.5 h-3.5 bg-[#991B1B] border-[1.8px] border-[#0C0A09] rounded-b-md -mt-0.5 rotate-45 -translate-y-0.5 z-30 shadow-[1px_1px_0px_#0C0A09]" />
            </div>
          </div>

          {/* MARTELO DE JUIZ ANIMADO + BASE DE MADEIRA */}
          <div className="absolute right-0 bottom-2 z-40 flex flex-col items-center pointer-events-none">
            {isStriking && (
              <div className="absolute -top-2 right-0 flex gap-1 animate-gavel-impact">
                <span className="w-1 h-2.5 bg-[#FED74C] border border-[#0C0A09] rounded-full -rotate-25" />
                <span className="w-1 h-3 bg-[#F57820] border border-[#0C0A09] rounded-full rotate-12" />
              </div>
            )}

            <div className={`flex items-center -mb-1 ${isStriking ? 'animate-gavel-strike' : ''}`}>
              <div className="w-5 h-1.5 bg-[#92400E] border-[1.8px] border-[#0C0A09] rounded-l-full -mr-0.5" />
              <div className="w-4 h-6 bg-[#B45309] border-2 border-[#0C0A09] rounded-sm flex items-center justify-center shadow-[1.5px_1.5px_0px_#0C0A09]">
                <div className="w-full h-1.5 bg-[#FED74C] border-y border-[#0C0A09]" />
              </div>
            </div>

            <div className="w-7 h-2 bg-[#78350F] border-2 border-[#0C0A09] rounded-sm shadow-[1.5px_1.5px_0px_#0C0A09] translate-x-1.5" />
          </div>
        </div>
      </div>
    </button>
  );
};

export default LawyerNanoMascot;
