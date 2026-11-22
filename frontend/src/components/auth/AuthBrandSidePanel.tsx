'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Hand, Mic } from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';

export type AuthBrandSidePanelVariant = 'login' | 'register';

interface AuthBrandSidePanelProps {
  variant: AuthBrandSidePanelVariant;
}

interface BrandBadge {
  label: string;
  icon?: React.ReactNode;
}

interface BrandPanelVariantConfig {
  minHeightClass: string;
  initialLaughText: string;
  laughs: string[];
  title: string;
  description: string;
  badges: BrandBadge[];
}

const BRAND_PANEL_CONFIG: Record<AuthBrandSidePanelVariant, BrandPanelVariantConfig> = {
  register: {
    minHeightClass: 'min-h-[560px]',
    initialLaughText: 'Bem-vindo ao Tempera!',
    laughs: [
      'Bem-vindo ao Tempera!',
      'Vamos criar sua conta!',
      'Receitas sob medida para você!',
      'Vamos cozinhar juntos!',
    ],
    title: 'Junte-se ao Tempera',
    description:
      'Crie sua conta e configure seu perfil nutricional, restrições alimentares e nível de habilidade culinária!',
    badges: [
      { label: 'Restrições Alimentares' },
      { label: 'Nível Culinário' },
      { label: 'Receitas sob Medida' },
    ],
  },
  login: {
    minHeightClass: 'min-h-[520px]',
    initialLaughText: 'Pronto para cozinhar?',
    laughs: [
      'Pronto para cozinhar?',
      'O Tempera está te esperando!',
      'Vamos cozinhar juntos!',
      'Vamos lá! Faça seu login!',
    ],
    title: 'Sua Cozinha Assistida',
    description:
      'Acesse suas receitas personalizadas, comandos de voz e navegação por gestos das mãos sem sujar a tela!',
    badges: [
      { label: 'Gestos sem Toque', icon: <Hand className="w-3.5 h-3.5 text-[#0284C7]" /> },
      { label: 'Controle por Voz', icon: <Mic className="w-3.5 h-3.5 text-[#0C0A09]" /> },
      { label: 'Receitas Adaptadas', icon: <Sparkles className="w-3.5 h-3.5 text-[#F57820]" /> },
    ],
  },
};

/**
 * Painel lateral esquerdo exibido em telas desktop nas rotas de login e cadastro,
 * com o mascote Nano interativo (risada/balão) e selos de diferenciais.
 */
export const AuthBrandSidePanel: React.FC<AuthBrandSidePanelProps> = ({ variant }) => {
  const config = BRAND_PANEL_CONFIG[variant];
  const [laughState, setLaughState] = useState<'idle' | 'laughing' | 'recovering'>('idle');
  const [isNanoHovered, setIsNanoHovered] = useState(false);
  const [laughText, setLaughText] = useState(config.initialLaughText);
  const [showToast, setShowToast] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const handleNanoClick = () => {
    if (laughState !== 'idle') return;

    const randomLaugh = config.laughs[Math.floor(Math.random() * config.laughs.length)];
    setLaughText(randomLaugh);
    setLaughState('laughing');
    setShowToast(true);

    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.length = 0;
    timersRef.current.push(
      setTimeout(() => setLaughState('recovering'), 1100),
      setTimeout(() => setLaughState('idle'), 1550),
      setTimeout(() => setShowToast(false), 2200)
    );
  };

  return (
    <div
      className={`hidden lg:flex flex-col items-center justify-center bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 lg:p-12 relative overflow-hidden text-center ${config.minHeightClass}`}
    >
      {/* TOAST FLUTUANTE DE RISADA */}
      <div className="h-10 flex items-center justify-center mb-2">
        {showToast && (
          <div className="animate-spring-pop bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-5 py-2 rounded-full neo-border neo-shadow-sm flex items-center gap-2">
            <span>{laughText}</span>
          </div>
        )}
      </div>

      {/* MASCOTE NANO INTERATIVO */}
      <button
        onClick={handleNanoClick}
        onMouseEnter={() => setIsNanoHovered(true)}
        onMouseLeave={() => setIsNanoHovered(false)}
        className="group relative cursor-pointer focus:outline-none transition-transform duration-300 hover:scale-105 active:scale-95 mb-6"
        title="Clique no Nano!"
      >
        <NanoMascot
          eyesOpen={laughState === 'idle'}
          showSweat={false}
          hatTilted={false}
          isLaughing={laughState === 'laughing'}
          isRecovering={laughState === 'recovering'}
          isHovered={isNanoHovered}
          isFloating={laughState === 'idle'}
          scale={1}
        />
      </button>

      {/* BADGE E FRASE SOBRE O SITE */}
      <div className="bg-[#F57820] neo-border neo-shadow px-6 py-2 rounded-2xl mb-4 transform hover:rotate-1 transition-transform">
        <h2 className="text-2xl font-black text-white tracking-wider font-display">
          {config.title}
        </h2>
      </div>

      <p className="text-sm font-bold text-[#0C0A09] max-w-sm mb-6 leading-relaxed">
        {config.description}
      </p>

      {/* BADGES DOS DIFERENCIAIS */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {config.badges.map((badge) =>
          badge.icon ? (
            <span
              key={badge.label}
              className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09] flex items-center gap-1.5"
            >
              {badge.icon}
              <span>{badge.label}</span>
            </span>
          ) : (
            <span
              key={badge.label}
              className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09]"
            >
              {badge.label}
            </span>
          )
        )}
      </div>
    </div>
  );
};

export default AuthBrandSidePanel;
