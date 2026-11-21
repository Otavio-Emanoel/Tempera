'use client';

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Hand,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { CookingStep } from '../../../types/api';
import type { AiChefAnswer } from '../../../services/ai/localAiChef';

interface CookingStepStageCardProps {
  currentStep: CookingStep;
  currentStepIndex: number;
  stepsCount: number;
  timerSeconds: number;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  aiChefAnswer: AiChefAnswer | null;
  onCloseAiAnswer: () => void;
  isAiLoading: boolean;
  onOpenStepVideo: () => void;
  onRepeatInstruction: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onFinishCooking: () => void;
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/**
 * Cartão principal do passo atual com tipografia gigante, cronômetro integrado,
 * resposta do Chef Nano por voz, vídeo do passo e navegação inferior.
 */
export default function CookingStepStageCard({
  currentStep,
  currentStepIndex,
  stepsCount,
  timerSeconds,
  isTimerRunning,
  onToggleTimer,
  onResetTimer,
  aiChefAnswer,
  onCloseAiAnswer,
  isAiLoading,
  onOpenStepVideo,
  onRepeatInstruction,
  onPrevStep,
  onNextStep,
  onFinishCooking,
}: CookingStepStageCardProps) {
  return (
    <>
      {/* 3. CENTRO: CARTÃO PRINCIPAL COM LETRAS GIGANTES PARA VISUALIZAÇÃO À DISTÂNCIA */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex-1 flex flex-col justify-center w-full">
        <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-12 space-y-6 sm:space-y-8 animate-spring-pop">
          
          {/* IDENTIFICADOR DO PASSO & TOTAL */}
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-[#FED74C] text-[#0C0A09] font-black text-xl flex items-center justify-center neo-border font-display neo-shadow-sm">
                {stepsCount > 0 ? currentStepIndex + 1 : 0}
              </span>
              <div>
                <span className="text-xs font-black text-[#787878] uppercase tracking-wider font-display">
                  Etapa de Preparo
                </span>
                <h2 className="text-base sm:text-lg font-black text-[#0C0A09] font-display">
                  Passo {stepsCount > 0 ? currentStepIndex + 1 : 0} de {stepsCount}
                </h2>
              </div>
            </div>

            {/* CRONÔMETRO INTEGRADO COM ALARME */}
            <div className="bg-[#FFF9F2] neo-border p-2 sm:px-4 sm:py-2 rounded-2xl flex items-center gap-2 sm:gap-3 neo-shadow-sm">
              <span className="font-mono font-black text-lg sm:text-2xl text-[#0C0A09] tracking-wider">
                {formatTime(timerSeconds)}
              </span>

              <button
                onClick={onToggleTimer}
                className={`p-2 rounded-xl neo-border-sm cursor-pointer active:scale-90 transition-transform ${
                  isTimerRunning
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09]'
                }`}
                title={isTimerRunning ? 'Pausar Cronômetro' : 'Iniciar Cronômetro'}
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                onClick={onResetTimer}
                className="p-2 rounded-xl bg-white hover:bg-gray-100 neo-border-sm text-[#0C0A09] cursor-pointer"
                title="Reiniciar Cronômetro"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* RESPOSTA DO CHEF NANO (IA) POR VOZ */}
          {aiChefAnswer && (
            <div
              data-testid="chef-nano-ai-card"
              className="my-3 bg-[#F3E8FF] neo-border p-4 rounded-2xl neo-shadow-sm flex flex-col gap-1.5 animate-spring-pop relative"
            >
              <button
                type="button"
                onClick={onCloseAiAnswer}
                data-testid="close-ai-chef-card-btn"
                aria-label="Fechar dica do Chef"
                className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white neo-border-sm flex items-center justify-center text-xs font-black hover:bg-gray-100 cursor-pointer"
                title="Fechar dica do Chef"
              >
                ✕
              </button>
              <div className="flex items-center gap-2">
                <span className="font-display font-black text-xs text-[#7E22CE] uppercase tracking-wider">
                  Chef Nano (IA) Respondeu:
                </span>
                <span className="text-[10px] bg-white px-2 py-0.5 rounded-full neo-border-sm font-black text-[#581C87]">
                  {aiChefAnswer.source === 'on-device-engine' ? 'IA Local' : 'IA Tempera'}
                </span>
              </div>
              <p className="text-xs font-bold text-[#44403C] italic">
                "{aiChefAnswer.question}"
              </p>
              <p className="text-sm font-black text-[#0C0A09]">
                {aiChefAnswer.answer}
              </p>
            </div>
          )}

          {isAiLoading && (
            <div
              data-testid="chef-nano-loading-card"
              className="my-2 bg-[#F3E8FF] neo-border p-3 rounded-2xl flex items-center gap-2.5 animate-pulse"
            >
              <ChefHat className="w-5 h-5 text-[#7E22CE] animate-spin" />
              <span className="font-display font-black text-xs text-[#7E22CE]">
                Chef Nano está processando com inteligência artificial...
              </span>
            </div>
          )}

          {/* TEXTO GIGANTE DA INSTRUÇÃO (LEGÍVEL DA BANCADA DA COZINHA) */}
          <div className="py-2">
            <p className="text-xl sm:text-3xl lg:text-4xl font-black text-[#0C0A09] leading-snug tracking-tight font-display">
              {currentStep.instruction}
            </p>
          </div>

          {/* DICA AMIGÁVEL OU CONTROLE DE TECLADO */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t text-xs font-bold text-[#787878]">
            <div className="flex items-center gap-2">
              <Hand className="w-4 h-4 text-[#F57820]" />
              <span>
                Hands-Free: Use <strong>👍 Joinha</strong> (Avançar), <strong>👎 Deslike</strong> (Voltar), <strong>✋ Palma</strong> (Timer) ou <strong>[Setas / Espaço]</strong>.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {currentStep.videoUrl && (
                <button
                  type="button"
                  onClick={onOpenStepVideo}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] hover:bg-[#FDE047] px-3 py-1.5 text-xs font-black text-[#0C0A09] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-[#0C0A09]" />
                  <span>Ver Vídeo do Passo</span>
                </button>
              )}
              <button
                onClick={onRepeatInstruction}
                className="text-[#F57820] hover:underline font-black cursor-pointer"
              >
                Repetir Leitura em Áudio
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 4. BASE: BOTÕES GIGANTES DE NAVEGAÇÃO DE PASSOS */}
      <footer className="w-full bg-white neo-border-t px-4 sm:px-8 py-4 sticky bottom-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          
          <button
            disabled={currentStepIndex === 0}
            onClick={onPrevStep}
            className="flex-1 sm:flex-initial bg-white hover:bg-[#FFF9F2] disabled:opacity-40 disabled:hover:bg-white text-[#0C0A09] px-6 py-4 rounded-2xl neo-border font-display text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Passo Anterior</span>
          </button>

          {stepsCount === 0 || currentStepIndex >= stepsCount - 1 ? (
            <button
              onClick={onFinishCooking}
              className="flex-1 bg-[#16A34A] hover:bg-[#15803D] text-white px-8 py-4 rounded-2xl neo-border neo-shadow font-display text-base font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <CheckCircle2 className="w-6 h-6" />
              <span>Concluir Receita!</span>
            </button>
          ) : (
            <button
              onClick={onNextStep}
              className="flex-1 sm:flex-initial bg-[#F57820] hover:bg-[#D8620D] text-white px-8 py-4 rounded-2xl neo-border neo-shadow font-display text-base font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <span>Próximo Passo</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </footer>
    </>
  );
}
