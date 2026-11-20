'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, Mic, Volume2, VolumeX } from 'lucide-react';

interface CookingImmersiveHeaderProps {
  recipeId: string;
  recipeTitle: string;
  progressPercent: number;
  voiceControlEnabled: boolean;
  isVoiceListening: boolean;
  onToggleVoiceControl: () => void;
  gesturesEnabled: boolean;
  onToggleGestures: () => void;
  isSpeaking: boolean;
  onToggleSpeech: () => void;
}

/**
 * Cabeçalho imersivo do Modo Cozinha com retorno, título, controles hands-free e barra de progresso.
 */
export default function CookingImmersiveHeader({
  recipeId,
  recipeTitle,
  progressPercent,
  voiceControlEnabled,
  isVoiceListening,
  onToggleVoiceControl,
  gesturesEnabled,
  onToggleGestures,
  isSpeaking,
  onToggleSpeech,
}: CookingImmersiveHeaderProps) {
  return (
    <>
      {/* 1. TOPO: HEADER IMERSIVO */}
      <header className="w-full bg-white neo-border-b px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href={`/recipes/${recipeId}`}
            replace
            className="p-2 rounded-xl bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm text-[#0C0A09] cursor-pointer active:scale-90 transition-transform"
            title="Sair do Modo Cozinha"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#F57820] font-display block">
              Modo Cozinha Hands-Free
            </span>
            <h1 className="text-sm sm:text-base font-black text-[#0C0A09] font-display truncate max-w-xs sm:max-w-md">
              {recipeTitle}
            </h1>
          </div>
        </div>

        {/* CONTROLES DE VOZ E GESTOS */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onToggleVoiceControl}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all ${
              voiceControlEnabled && isVoiceListening
                ? 'bg-[#22C55E] text-[#0C0A09] shadow-xs'
                : voiceControlEnabled
                ? 'bg-[#FED74C] text-[#0C0A09]'
                : 'bg-white hover:bg-[#FFF9F2] text-[#787878]'
            }`}
            title="Ativar/Desativar controle de voz"
            aria-label={`Controle de voz: ${voiceControlEnabled ? 'Ativado' : 'Desativado'}`}
            data-testid="voice-toggle-btn"
          >
            <Mic className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Voz: {voiceControlEnabled ? (isVoiceListening ? 'OUVINDO' : 'ON') : 'OFF'}</span>
          </button>

          <button
            onClick={onToggleGestures}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all ${
              gesturesEnabled
                ? 'bg-[#22C55E] text-white shadow-xs'
                : 'bg-white hover:bg-[#FFF9F2] text-[#787878]'
            }`}
            title="Ativar/Desativar detecção de gestos pela câmera"
            aria-label={`Controle de gestos: ${gesturesEnabled ? 'Ativado' : 'Desativado'}`}
            data-testid="gestures-toggle-btn"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gestos: {gesturesEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={onToggleSpeech}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all ${
              isSpeaking
                ? 'bg-[#16A34A] text-white animate-pulse'
                : 'bg-white hover:bg-[#FFF9F2] text-[#0C0A09]'
            }`}
            title="Ouvir instrução com síntese de voz"
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F57820]" />}
            <span className="hidden sm:inline">{isSpeaking ? 'Pausar' : 'Ouvir'}</span>
          </button>
        </div>
      </header>

      {/* 2. BARRA DE PROGRESSO SUPERIOR */}
      <div className="w-full bg-white/60 h-3 neo-border-b relative overflow-hidden">
        <div
          className="h-full bg-[#F57820] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </>
  );
}
