'use client';

import React, { useState } from 'react';
import {
  Mic,
  Hand,
  Refrigerator,
  Eye,
  ChefHat,
  ShieldCheck,
  Pause,
  Play,
} from 'lucide-react';
import styles from './goal.module.css';

const MARQUEE_ITEMS = [
  { label: 'Controle por voz', icon: Mic, accent: 'text-[#FED74C]' },
  { label: 'Gestos sem toque', icon: Hand, accent: 'text-[#FFFFFF]' },
  { label: 'Geladeira inteligente', icon: Refrigerator, accent: 'text-[#FFA361]' },
  { label: 'Alto contraste', icon: Eye, accent: 'text-[#FED74C]' },
  { label: 'Restrições e texturas', icon: ShieldCheck, accent: 'text-[#FFFFFF]' },
  { label: 'Modo cozinha tela cheia', icon: ChefHat, accent: 'text-[#FFA361]' },
];

/**
 * Faixa horizontal Neo-Brutalista com controle acessível de pausa/reprodução (WCAG 2.2.2).
 */
export default function GoalMarquee() {
  const [isPaused, setIsPaused] = useState(false);

  const renderGroup = (keyPrefix: string, isHiddenDuplicate: boolean) => (
    <div
      key={keyPrefix}
      aria-hidden={isHiddenDuplicate || undefined}
      className="flex items-center shrink-0"
    >
      {MARQUEE_ITEMS.map(({ label, icon: Icon, accent }) => (
        <span
          key={`${keyPrefix}-${label}`}
          className={`inline-flex items-center gap-2.5 px-6 sm:px-8 py-3.5 text-xs sm:text-sm font-black uppercase tracking-widest font-display whitespace-nowrap ${accent}`}
        >
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#F57820] ml-3 shrink-0"
          />
        </span>
      ))}
    </div>
  );

  return (
    <div className="w-full bg-[#0C0A09] border-b-[3px] border-[#0C0A09] flex items-center">
      <div
        className={`${styles.marqueeViewport} flex-1 min-w-0 ${isPaused ? styles.marqueePaused : ''}`}
      >
        <div className={styles.marqueeTrack}>
          {renderGroup('a', false)}
          {renderGroup('b', true)}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setIsPaused((prev) => !prev)}
        className={`${styles.goalMarqueePauseBtn} shrink-0 min-h-[44px] min-w-[44px] px-3 sm:px-4 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] border-l-[3px] border-[#0C0A09] font-display text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors focus-visible:outline-3 focus-visible:outline-[#FFFFFF] focus-visible:outline-offset-[-3px]`}
      >
        {isPaused ? (
          <>
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span className="hidden sm:inline">Reproduzir</span>
            <span className="sr-only sm:hidden">Reproduzir faixa</span>
          </>
        ) : (
          <>
            <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span className="hidden sm:inline">Pausar</span>
            <span className="sr-only sm:hidden">Pausar faixa</span>
          </>
        )}
      </button>
    </div>
  );
}
