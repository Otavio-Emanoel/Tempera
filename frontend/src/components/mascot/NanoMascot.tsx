'use client';

import React from 'react';

interface NanoMascotProps {
  /** Indica se os olhos estão abertos ou piscando */
  eyesOpen?: boolean;
  /** Gotinha de suor opcional */
  showSweat?: boolean;
  /** Inclinação leve opcional do chapéu (padrão reto e centralizado) */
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
  /** Escala customizada mantendo a caixa de layout proporcional */
  scale?: number;
}

const BASE_WIDTH = 152;
const BASE_HEIGHT = 186;

/**
 * Mascote oficial Pintinho Cozinheiro Nano em padrão visual único Neo-Brutalista.
 * Mantém dimensões proporcionais via caixa externa dimensionada e separa escala
 * da animação de flutuação para evitar conflitos de transform CSS.
 */
export const NanoMascot: React.FC<NanoMascotProps> = ({
  eyesOpen = true,
  showSweat = false,
  hatTilted = false,
  isWiggling = false,
  isLaughing = false,
  isRecovering = false,
  isHovered = false,
  isFloating = true,
  scale = 1,
}) => {
  const scaledWidth = Math.max(1, Math.round(BASE_WIDTH * scale));
  const scaledHeight = Math.max(1, Math.round(BASE_HEIGHT * scale));

  return (
    <div
      className="relative inline-flex items-start justify-center select-none shrink-0"
      style={{
        width: `${scaledWidth}px`,
        height: `${scaledHeight}px`,
      }}
      aria-label="Mascote Pintinho Cozinheiro Nano"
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
        <div
          className={`relative w-full h-full flex flex-col items-center justify-end pb-1.5 ${
            isFloating && !isLaughing && !isRecovering ? 'animate-float' : ''
          }`}
        >
          {/* CHAPÉU DE COZINHEIRO SVG UNIFICADO */}
          <div
            className={`relative z-20 -mb-[18px] transition-transform duration-300 ease-out ${
              isLaughing
                ? 'animate-hat-pop'
                : isRecovering
                ? 'translate-y-0 rotate-0'
                : isHovered
                ? '-translate-y-1 rotate-2'
                : hatTilted
                ? '-rotate-6 -translate-y-0.5'
                : ''
            }`}
          >
            <svg
              width="124"
              height="74"
              viewBox="0 0 132 78"
              fill="none"
              aria-hidden="true"
              className="overflow-visible drop-shadow-[2px_3px_0px_#0C0A09]"
            >
              {/* Corpo fofo em 3 gomos suaves alinhados à silhueta oficial */}
              <path
                d="M27 52 C11 50, 7 31, 21 21 C27 16, 35 17, 40 20 C44 8, 55 4, 66 4 C77 4, 88 8, 92 20 C97 17, 105 16, 111 21 C125 31, 121 50, 105 52 L102 64 C80 59, 52 59, 30 64 Z"
                fill="#FFFFFF"
                stroke="#0C0A09"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Brilho sutil no gomo esquerdo */}
              <path
                d="M48 16 C54 11, 63 10, 70 12"
                stroke="#E4E4E7"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Dobras internas limpas do chapéu */}
              <path
                d="M36 33 C42 40, 52 43, 61 40"
                stroke="#0C0A09"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M96 33 C90 40, 80 43, 71 40"
                stroke="#0C0A09"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M52 24 C60 30, 72 30, 80 24"
                stroke="#0C0A09"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Faixa curvada da base acompanhando o topo da cabeça */}
              <path
                d="M28 53 C53 47, 79 47, 104 53 L101 69 C78 63, 54 63, 31 69 Z"
                fill="#FFFFFF"
                stroke="#0C0A09"
                strokeWidth="4"
                strokeLinejoin="round"
              />

              {/* Emblema losango dourado oficial do Chef Nano */}
              <g transform="translate(66 57.5) rotate(45)">
                <rect
                  x="-5.5"
                  y="-5.5"
                  width="11"
                  height="11"
                  rx="2"
                  fill="#FED74C"
                  stroke="#0C0A09"
                  strokeWidth="2.5"
                />
                <circle cx="0" cy="0" r="2.2" fill="#F57820" />
              </g>
            </svg>
          </div>

          {/* CABEÇA DO NANO */}
          <div
            className={`relative w-[144px] h-[118px] bg-[#FED74C] rounded-[58px] neo-border neo-shadow flex flex-col items-center justify-start pt-5 transition-all duration-300 ${
              isLaughing
                ? 'animate-laugh-shake'
                : isRecovering
                ? 'scale-100 rotate-0'
                : isWiggling
                ? 'animate-wiggle'
                : isHovered
                ? 'scale-105'
                : ''
            }`}
          >
            {/* Gotinha de suor opcional */}
            {showSweat && (
              <div className="absolute top-3 right-4 z-30">
                <div className="w-3.5 h-3.5 bg-[#38BDF8] border-2 border-[#0C0A09] rounded-tl-full rounded-br-full -rotate-45" />
              </div>
            )}

            {/* Lágrimas de riso */}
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

            {/* Bochechas rosadas */}
            <div
              className={`absolute left-3.5 top-12 w-4 h-2.5 rounded-full bg-[rgba(245,120,32,0.5)] transition-all duration-300 ${
                isHovered ? 'scale-125 bg-[rgba(245,120,32,0.75)]' : ''
              }`}
            />
            <div
              className={`absolute right-3.5 top-12 w-4 h-2.5 rounded-full bg-[rgba(245,120,32,0.5)] transition-all duration-300 ${
                isHovered ? 'scale-125 bg-[rgba(245,120,32,0.75)]' : ''
              }`}
            />

            {/* CAIXA DE OLHOS COM PÁLPEBRA DESLIZANTE */}
            <div className="flex justify-between w-[72px] h-7 items-center mb-1 z-20">
              {isLaughing ? (
                <>
                  <div className="w-[26px] h-4 border-t-4 border-[#0C0A09] rounded-t-full" />
                  <div className="w-[26px] h-4 border-t-4 border-[#0C0A09] rounded-t-full" />
                </>
              ) : (
                <>
                  <div className="relative w-[26px] h-7 bg-[#0C0A09] rounded-t-xl rounded-b-md flex justify-end items-start p-1 overflow-hidden">
                    <div
                      className="absolute top-0 left-0 right-0 bg-[#FED74C] transition-all duration-200 ease-out z-20 pointer-events-none"
                      style={{
                        height: isHovered ? '6px' : isRecovering ? '5px' : eyesOpen ? '0px' : '23px',
                      }}
                    />
                    <div className="w-2 h-2 bg-[#FFFFFF] rounded-full z-10 flex-shrink-0" />
                  </div>

                  <div className="relative w-[26px] h-7 bg-[#0C0A09] rounded-t-xl rounded-b-md flex justify-end items-start p-1 overflow-hidden">
                    <div
                      className="absolute top-0 left-0 right-0 bg-[#FED74C] transition-all duration-200 ease-out z-20 pointer-events-none"
                      style={{
                        height: isHovered ? '6px' : isRecovering ? '5px' : eyesOpen ? '0px' : '23px',
                      }}
                    />
                    <div className="w-2 h-2 bg-[#FFFFFF] rounded-full z-10 flex-shrink-0" />
                  </div>
                </>
              )}
            </div>

            {/* BICO EM LOSANGO */}
            <div
              className={`w-[18px] h-[18px] bg-[#F57820] border-[2.5px] border-[#0C0A09] mt-1 z-20 transition-all duration-300 ${
                isLaughing ? 'scale-125 rotate-50' : isHovered ? 'scale-105 rotate-45' : 'scale-100 rotate-45'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default NanoMascot;
