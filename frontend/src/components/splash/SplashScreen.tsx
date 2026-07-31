'use client';

import React, { useEffect, useState } from 'react';
import { NanoMascot } from '../mascot/NanoMascot';
import { colors } from '../../constants/theme';

interface SplashScreenProps {
  onInitializationComplete?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onInitializationComplete,
}) => {
  // Estados da Tela
  const [statusMessage, setStatusMessage] = useState('Inicializando o Tempera...');
  const [version] = useState('v1.0.0 (TCC)');
  const [isReady, setIsReady] = useState(false);

  // Estados de Animação do Mascote Nano
  const [stage, setStage] = useState<'entering' | 'loading' | 'ready' | 'exiting'>('entering');
  const [eyesOpen, setEyesOpen] = useState(false);
  const [showSweat, setShowSweat] = useState(true);
  const [hatTilted, setHatTilted] = useState(true);
  const [isWiggling, setIsWiggling] = useState(false);

  useEffect(() => {
    // 1. Aterrissagem (1.1s após a entrada)
    const timerLand = setTimeout(() => {
      setStage('loading');
      setEyesOpen(true);
      setShowSweat(false);
    }, 1100);

    // 2. Etapa 2 de Carregamento
    const timerMsg1 = setTimeout(() => {
      setStatusMessage('Preparando motor de voz e gestos...');
    }, 1400);

    // 3. Etapa 3 de Carregamento
    const timerMsg2 = setTimeout(() => {
      setStatusMessage('Carregando suas preferências culinárias...');
    }, 2400);

    // 4. Conclusão & Sucesso (Tudo Pronto)
    const timerFinish = setTimeout(() => {
      setStatusMessage('Tudo pronto!');
      setIsReady(true);
      setHatTilted(false);
      setIsWiggling(true);
      setStage('ready');

      // Tira o balanço da cabeça após 650ms
      setTimeout(() => setIsWiggling(false), 650);

      // 5. Iniciar Animação de Saída
      setTimeout(() => {
        setStage('exiting');
        
        // Finalizar e avisar o componente pai
        setTimeout(() => {
          if (onInitializationComplete) {
            onInitializationComplete();
          }
        }, 550);
      }, 1000);
    }, 3600);

    // 6. Loop de Piscadas dos Olhos durante o carregamento
    const blinkInterval = setInterval(() => {
      if (stage !== 'entering' && stage !== 'exiting') {
        setEyesOpen(false);
        setTimeout(() => setEyesOpen(true), 120);
      }
    }, 2400);

    return () => {
      clearTimeout(timerLand);
      clearTimeout(timerMsg1);
      clearTimeout(timerMsg2);
      clearTimeout(timerFinish);
      clearInterval(blinkInterval);
    };
  }, []);

  return (
    <div
      aria-label="Tela de Splash do Tempera com mascote Nano"
      aria-live="polite"
      className={`fixed inset-0 w-full h-full z-50 flex flex-col items-center justify-between px-4 py-6 md:py-10 transition-opacity duration-500 overflow-hidden select-none ${
        stage === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ backgroundColor: colors.secondary }}
    >
      {/* Elementos Decorativos de Fundo Culinário */}
      <div className="absolute inset-0 pointer-events-none opacity-10 flex items-center justify-center">
        <div className="w-[300px] h-[300px] sm:w-[500px] sm:h-[500px] md:w-[700px] md:h-[700px] rounded-full border-12 border-white scale-125 animate-pulse" />
      </div>

      {/* ÁREA CENTRAL - Conteúdo da Marca e Mascote */}
      <div className="flex-1 w-full max-w-xl mx-auto flex flex-col items-center justify-center z-10 px-2 sm:px-6">
        
        {/* MASCOTE NANO (Com Animações de Entrada, Flutuação e Voo de Saída) */}
        <div
          className={`mb-6 sm:mb-10 transition-all duration-700 ease-out transform ${
            stage === 'entering'
              ? '-translate-y-28 translate-x-12 opacity-0 scale-75'
              : stage === 'exiting'
              ? '-translate-y-96 opacity-0 scale-90 duration-500'
              : 'translate-y-0 translate-x-0 opacity-100 scale-100'
          }`}
        >
          <NanoMascot
            eyesOpen={eyesOpen}
            showSweat={showSweat}
            hatTilted={hatTilted}
            isWiggling={isWiggling}
            isFloating={stage === 'loading' || stage === 'ready'}
          />
        </div>

        {/* BLOCO DA MARCA & SLOGAN (Título em Badge Neo-Brutalist com Fonte Fredoka) */}
        <div
          className={`flex flex-col items-center text-center mb-8 sm:mb-12 transition-all duration-700 delay-100 transform ${
            stage === 'entering'
              ? 'translate-y-8 opacity-0 scale-90'
              : stage === 'exiting'
              ? 'translate-y-20 opacity-0 duration-500'
              : 'translate-y-0 opacity-100 scale-100'
          }`}
        >
          {/* Badge com Nome Tempera */}
          <div className="bg-[#FED74C] neo-border neo-shadow-lg px-8 py-2 sm:px-12 sm:py-3 rounded-3xl mb-3 sm:mb-4 transform hover:scale-105 transition-transform cursor-default animate-pulse-glow">
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-[#0C0A09] font-display">
              Tempera
            </h1>
          </div>

          {/* Slogan */}
          <p className="text-white font-bold text-sm sm:text-base md:text-lg max-w-xs sm:max-w-md drop-shadow-[0_1.5px_1.5px_rgba(12,10,9,0.8)] font-display">
            Sua cozinha assistida por IA, voz e gestos
          </p>
        </div>

        {/* CARD DE STATUS & SPINNER (Feedback em Tempo Real) */}
        <div
          className={`flex items-center gap-3 sm:gap-4 bg-[#FFFFFF] neo-border neo-shadow-sm px-5 py-2.5 sm:px-7 sm:py-3.5 rounded-full transition-all duration-500 transform ${
            stage === 'entering'
              ? 'opacity-0 scale-90'
              : stage === 'exiting'
              ? 'opacity-0 scale-95 duration-300'
              : 'opacity-100 scale-100'
          }`}
        >
          {/* Spinner Customizado Neo-Brutalism */}
          {!isReady ? (
            <div className="w-4 h-4 sm:w-5 sm:h-5 border-3 border-[#0C0A09] border-t-transparent rounded-full animate-spin flex-shrink-0" />
          ) : (
            <div className="w-5 h-5 bg-[#FED74C] border-2 border-[#0C0A09] rounded-full flex items-center justify-center flex-shrink-0 text-xs font-black animate-bounce">
              ✓
            </div>
          )}

          <span className="text-xs sm:text-sm font-black text-[#0C0A09] tracking-wide font-display">
            {statusMessage}
          </span>
        </div>
      </div>

      {/* RODAPÉ INFORMATIVO */}
      <footer
        className={`z-10 transition-opacity duration-500 ${
          stage === 'exiting' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <p className="text-white text-xs sm:text-sm font-semibold text-center opacity-90 drop-shadow-[0_1px_1px_rgba(12,10,9,0.5)]">
          {version} • Culinária Acessível TCC
        </p>
      </footer>
    </div>
  );
};

export default SplashScreen;
