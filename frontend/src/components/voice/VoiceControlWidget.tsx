'use client';

import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import type { VoiceCommandType } from '../../services/voice/types';
import VoiceCommandCheatSheet from './VoiceCommandCheatSheet';

interface VoiceControlWidgetProps {
  isListening: boolean;
  isLoadingEngine?: boolean;
  isSpeaking: boolean;
  isSupported: boolean;
  transcript: string;
  error?: string | null;
  autoSpeechEnabled?: boolean;
  onToggleListening: () => void;
  onToggleAutoSpeech?: () => void;
  onSimulateCommand?: (type: VoiceCommandType, text?: string) => void;
  onRepeatInstruction?: () => void;
}

export const VoiceControlWidget: React.FC<VoiceControlWidgetProps> = ({
  isListening,
  isLoadingEngine = false,
  isSpeaking,
  isSupported,
  transcript,
  error = null,
  autoSpeechEnabled = true,
  onToggleListening,
  onToggleAutoSpeech,
  onSimulateCommand,
  onRepeatInstruction,
}) => {
  const [minimized, setMinimized] = useState<boolean>(false);
  const [showCheatSheet, setShowCheatSheet] = useState<boolean>(false);

  return (
    <>
      <div
        data-testid="voice-control-widget"
        className="fixed bottom-20 left-3 sm:bottom-24 sm:left-6 z-40 select-none animate-spring-pop"
      >
        {minimized ? (
          /* Estado Minimizado: Pílula compacta */
          <button
            onClick={() => setMinimized(false)}
            data-testid="voice-widget-minimized-pill"
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full border-2 border-[#0C0A09] neo-shadow-sm hover:bg-[#FFF9F2] active:scale-95 transition-transform cursor-pointer ${
              !isSupported
                ? 'bg-[#FEE2E2]'
                : isLoadingEngine
                ? 'bg-[#FEF08A]'
                : isListening
                ? 'bg-[#86EFAC]'
                : 'bg-white'
            }`}
            title={!isSupported ? 'Voz indisponível neste navegador' : 'Expandir controle de voz'}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                !isSupported
                  ? 'bg-[#EF4444]'
                  : isLoadingEngine
                  ? 'bg-[#F57820] animate-pulse'
                  : isListening
                  ? 'bg-[#15803D] animate-ping'
                  : 'bg-[#FED74C]'
              }`}
            />
            {isListening ? (
              <Mic className="w-4 h-4 text-[#0C0A09]" />
            ) : (
              <MicOff className="w-4 h-4 text-[#78716C]" />
            )}
            <span className="font-display font-black text-xs text-[#0C0A09]">
              {!isSupported
                ? 'Voz Indisponível'
                : isLoadingEngine
                ? 'Preparando Voz'
                : isListening
                ? 'Voz Ativa'
                : 'Voz Silenciada'}
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-[#78716C]" />
          </button>
        ) : (
          /* Estado Expandido: Painel Neobrutalista */
          <div className="w-48 sm:w-56 rounded-2xl bg-white border-2.5 border-[#0C0A09] neo-shadow-md overflow-hidden flex flex-col">
            {/* Cabeçalho */}
            <div className="flex items-center justify-between bg-[#FFF9F2] px-3 py-2 border-b-2 border-[#0C0A09]">
              <div className="flex items-center gap-1.5 overflow-hidden">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    !isSupported
                      ? 'bg-[#EF4444]'
                      : isLoadingEngine
                      ? 'bg-[#F57820] animate-pulse'
                      : isListening
                      ? 'bg-[#22C55E] animate-pulse'
                      : 'bg-[#FED74C]'
                  }`}
                />
                <span className="font-display font-black text-[10px] tracking-wide text-[#0C0A09] truncate">
                  {!isSupported
                    ? 'NÃO SUPORTADO'
                    : isLoadingEngine
                    ? 'PREPARANDO...'
                    : isSpeaking
                    ? 'FALANDO...'
                    : isListening
                    ? 'OUVINDO...'
                    : 'MIC MUTADO'}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Botão de Ajuda de Comandos */}
                <button
                  onClick={() => setShowCheatSheet(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setShowCheatSheet(true);
                    }
                  }}
                  data-testid="voice-help-btn"
                  aria-label="Ver comandos de voz"
                  className="p-1 rounded-md bg-[#F5F5F4] hover:bg-[#FED74C] border border-[#0C0A09] cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-[#FED74C] focus-visible:outline-none"
                  title="Ver comandos de voz"
                >
                  <HelpCircle className="w-3 h-3 text-[#0C0A09]" />
                </button>

                {/* Botão Minimizar */}
                <button
                  onClick={() => setMinimized(true)}
                  data-testid="voice-minimize-btn"
                  className="p-1 rounded-md bg-[#F5F5F4] hover:bg-[#FED74C] border border-[#0C0A09] cursor-pointer transition-colors"
                  title="Minimizar"
                >
                  <ChevronDown className="w-3 h-3 text-[#0C0A09]" />
                </button>
              </div>
            </div>

            {/* Visualizador de Áudio e Status */}
            <div className="p-3 bg-[#0C0A09] text-white flex flex-col items-center justify-center gap-2 relative min-h-[90px]">
              {/* Botão Principal do Microfone */}
              <button
                onClick={isSupported ? onToggleListening : undefined}
                disabled={!isSupported}
                data-testid="voice-toggle-mic-btn"
                className={`w-12 h-12 rounded-2xl border-2 border-white flex items-center justify-center transition-all shadow-md ${
                  !isSupported
                    ? 'bg-[#262626] opacity-60 cursor-not-allowed text-[#78716C]'
                    : isLoadingEngine
                    ? 'bg-[#FED74C] text-[#0C0A09] animate-pulse cursor-pointer active:scale-95'
                    : isListening
                    ? 'bg-[#22C55E] hover:bg-[#16A34A] text-[#0C0A09] cursor-pointer active:scale-95'
                    : 'bg-[#262626] hover:bg-[#404040] text-white cursor-pointer active:scale-95'
                }`}
                title={
                  !isSupported
                    ? 'Reconhecimento de voz não suportado neste navegador. Use os botões de atalho abaixo.'
                    : isLoadingEngine
                    ? 'Preparando reconhecimento de voz em português... (clique para cancelar)'
                    : isListening
                    ? 'Silenciar Microfone'
                    : 'Ativar Microfone de Voz'
                }
                aria-disabled={!isSupported}
              >
                {isListening || isLoadingEngine ? (
                  <Mic className={`w-6 h-6 ${isListening ? 'animate-bounce' : 'animate-pulse'}`} />
                ) : (
                  <MicOff className="w-6 h-6 text-[#A8A29E]" />
                )}
              </button>

              {/* Ondas Sonoras Animadas quando estiver ouvindo */}
              {isListening && (
                <div className="flex items-center gap-1 h-3 mt-0.5">
                  <span className="w-1 bg-[#22C55E] rounded-full animate-[pulse_0.6s_ease-in-out_infinite] h-2.5" />
                  <span className="w-1 bg-[#FED74C] rounded-full animate-[pulse_0.4s_ease-in-out_infinite] h-3.5" />
                  <span className="w-1 bg-[#22C55E] rounded-full animate-[pulse_0.8s_ease-in-out_infinite] h-2" />
                  <span className="w-1 bg-[#F57820] rounded-full animate-[pulse_0.5s_ease-in-out_infinite] h-3" />
                  <span className="w-1 bg-[#22C55E] rounded-full animate-[pulse_0.7s_ease-in-out_infinite] h-2.5" />
                </div>
              )}

              {/* Transcrição ao vivo ou aviso de não suportado */}
              {!isSupported ? (
                <div
                  role="alert"
                  className="bg-[#EF4444]/20 border border-[#EF4444]/40 px-2 py-1.5 rounded-lg text-center w-full max-w-[200px]"
                >
                  <p className="text-[10px] font-bold text-[#FCA5A5] leading-tight">
                    Navegador sem suporte a voz
                  </p>
                  <p className="text-[8.5px] text-[#D6D3D1] mt-0.5">
                    Utilize os botões abaixo para controlar.
                  </p>
                </div>
              ) : isLoadingEngine ? (
                <p className="text-[9.5px] font-bold text-[#FED74C] text-center leading-tight">
                  Preparando reconhecimento em português...
                </p>
              ) : error ? (
                <div
                  role="alert"
                  className="bg-[#EF4444]/20 border border-[#EF4444]/40 px-2 py-1.5 rounded-lg text-center w-full max-w-[200px]"
                >
                  <p className="text-[9.5px] font-bold text-[#FCA5A5] leading-tight">
                    {error}
                  </p>
                </div>
              ) : transcript ? (
                <div className="bg-white/10 px-2.5 py-1 rounded-lg border border-white/20 text-center w-full max-w-[200px]">
                  <p className="text-[10px] font-bold text-[#FED74C] line-clamp-1 italic">
                    "{transcript}"
                  </p>
                </div>
              ) : (
                <p className="text-[9px] font-bold text-[#A8A29E] text-center">
                  {isListening ? 'Fale "Próximo", "Voltar", "Timer"' : 'Clique para ouvir'}
                </p>
              )}
            </div>

            {/* Ações Rápidas de Acessibilidade & Simulação */}
            <div className="p-2 bg-[#F5F5F4] border-t border-[#0C0A09] flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <button
                  onClick={() => onSimulateCommand?.('PREV_STEP', 'Voltar')}
                  data-testid="voice-simulate-prev-btn"
                  className="flex-1 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] py-1 px-1 rounded border border-[#0C0A09] font-display font-black text-[9px] text-center cursor-pointer active:scale-95 transition-transform"
                  title='Simular voz: "Voltar"'
                >
                  Voltar
                </button>

                <button
                  onClick={() => onRepeatInstruction?.()}
                  data-testid="voice-repeat-instruction-btn"
                  className="flex-1 bg-[#93C5FD] hover:bg-[#BFDBFE] text-[#0C0A09] py-1 px-1 rounded border border-[#0C0A09] font-display font-black text-[9px] text-center cursor-pointer active:scale-95 transition-transform flex items-center justify-center gap-0.5"
                  title="Repetir instrução em áudio"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Ouvir</span>
                </button>

                <button
                  onClick={() => onSimulateCommand?.('NEXT_STEP', 'Próximo')}
                  data-testid="voice-simulate-next-btn"
                  className="flex-1 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] py-1 px-1 rounded border border-[#0C0A09] font-display font-black text-[9px] text-center cursor-pointer active:scale-95 transition-transform"
                  title='Simular voz: "Próximo"'
                >
                  Avançar
                </button>
              </div>

              {/* Botão de Perguntar ao Chef Nano (IA) */}
              <button
                onClick={() => onSimulateCommand?.('ASK_AI', 'Chef Nano, como substituo o ovo?')}
                data-testid="voice-simulate-ask-ai-btn"
                className="w-full bg-[#F3E8FF] hover:bg-[#E9D5FF] text-[#581C87] py-1 px-2 rounded border border-[#0C0A09] font-display font-black text-[9px] flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
                title='Simular comando de voz: "Chef Nano, como substituo o ovo?"'
              >
                <span>Perguntar ao Chef Nano (IA)</span>
              </button>

              {onToggleAutoSpeech && (
                <button
                  onClick={onToggleAutoSpeech}
                  data-testid="voice-auto-speech-toggle"
                  className={`w-full py-1 px-2 rounded border border-[#0C0A09] font-display font-black text-[9px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    autoSpeechEnabled
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-white text-[#78716C]'
                  }`}
                >
                  {autoSpeechEnabled ? (
                    <Volume2 className="w-3 h-3" />
                  ) : (
                    <VolumeX className="w-3 h-3" />
                  )}
                  <span>Leitura Automática: {autoSpeechEnabled ? 'LIGADA' : 'DESLIGADA'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de Lista de Comandos */}
      <VoiceCommandCheatSheet
        isOpen={showCheatSheet}
        onClose={() => setShowCheatSheet(false)}
        onSimulateCommand={onSimulateCommand}
      />
    </>
  );
};

export default VoiceControlWidget;
