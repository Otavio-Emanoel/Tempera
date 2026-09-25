'use client';

import React, { useState } from 'react';
import {
  Hand,
  ChevronDown,
  ChevronUp,
  Sliders,
  X,
  Camera,
} from 'lucide-react';
import {
  MediaPipeGestureBridge,
  MediaPipeGestureBridgeRef,
} from './MediaPipeGestureBridge';
import type {
  HandStatus,
  MediaPipeBridgeMessage,
  GestureType,
} from '../../services/mediapipe/types';

interface FloatingGesturePreviewProps {
  active: boolean;
  handStatus: HandStatus;
  isReady: boolean;
  onBridgeMessage: (msg: MediaPipeBridgeMessage) => void;
  onSimulateGesture?: (gesture: GestureType) => void;
  bridgeRef?: React.RefObject<MediaPipeGestureBridgeRef | null>;
  onToggleActive?: () => void;
}

export const FloatingGesturePreview: React.FC<FloatingGesturePreviewProps> = ({
  active,
  handStatus,
  isReady,
  onBridgeMessage,
  onSimulateGesture,
  bridgeRef,
  onToggleActive,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [showSimControls, setShowSimControls] = useState(true);

  if (!active) {
    return null;
  }

  return (
    <div className="fixed bottom-24 right-6 z-40 select-none animate-spring-pop">
      {minimized ? (
        /* Estado Minimizado: Pill Flutuante Compacta */
        <button
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-full border-2 border-[#0C0A09] neo-shadow-sm hover:bg-[#FFF9F2] active:scale-95 transition-transform cursor-pointer"
          title="Expandir câmera de gestos"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              handStatus.detected ? 'bg-[#22C55E] animate-pulse' : 'bg-[#FED74C]'
            }`}
          />
          <Hand className="w-4 h-4 text-[#0C0A09]" />
          <span className="font-display font-black text-xs text-[#0C0A09]">
            {handStatus.detected ? 'Mão Detectada' : 'Hands-Free Ativo'}
          </span>
          <ChevronUp className="w-3.5 h-3.5 text-[#78716C]" />
        </button>
      ) : (
        /* Estado Expandido: Janela Neobrutalista de Câmera com Detecção */
        <div className="w-52 rounded-2xl bg-white border-2.5 border-[#0C0A09] neo-shadow-md overflow-hidden flex flex-col">
          {/* Barra Superior */}
          <div className="flex items-center justify-between bg-[#FFF9F2] px-3 py-2 border-b-2 border-[#0C0A09]">
            <div className="flex items-center gap-1.5 overflow-hidden">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  handStatus.detected ? 'bg-[#22C55E] animate-pulse' : 'bg-[#FED74C]'
                }`}
              />
              <span className="font-display font-black text-[10px] tracking-wide text-[#0C0A09] truncate">
                {handStatus.pose === 'THUMBS_UP'
                  ? '👍 JOINHA'
                  : handStatus.pose === 'THUMBS_DOWN'
                  ? '👎 DESLIKE'
                  : handStatus.pose === 'OPEN_PALM'
                  ? '✋ PALMA'
                  : handStatus.pose === 'FIST'
                  ? '✊ MÃO FECHADA'
                  : handStatus.detected
                  ? 'MÃO DETECTADA'
                  : isReady
                  ? 'PROCURANDO MÃO'
                  : 'CARREGANDO...'}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Botão para mostrar/ocultar simulador */}
              <button
                onClick={() => setShowSimControls((prev) => !prev)}
                className="p-1 rounded-md bg-[#F5F5F4] hover:bg-[#FED74C] border border-[#0C0A09] cursor-pointer transition-colors"
                title={showSimControls ? 'Ocultar botões de teste' : 'Mostrar botões de teste'}
              >
                <Sliders className="w-3 h-3 text-[#0C0A09]" />
              </button>

              {/* Botão Minimizar */}
              <button
                onClick={() => setMinimized(true)}
                className="p-1 rounded-md bg-[#F5F5F4] hover:bg-[#FED74C] border border-[#0C0A09] cursor-pointer transition-colors"
                title="Minimizar janela"
              >
                <ChevronDown className="w-3 h-3 text-[#0C0A09]" />
              </button>

              {/* Botão Desativar Hands-Free */}
              {onToggleActive && (
                <button
                  onClick={onToggleActive}
                  className="p-1 rounded-md bg-[#F5F5F4] hover:bg-[#FCA5A5] border border-[#0C0A09] cursor-pointer transition-colors"
                  title="Desativar modo gestos"
                >
                  <X className="w-3 h-3 text-[#0C0A09]" />
                </button>
              )}
            </div>
          </div>

          {/* Área da Câmera com MediaPipe */}
          <div className="w-full h-36 bg-[#0C0A09] relative flex items-center justify-center">
            <MediaPipeGestureBridge
              ref={bridgeRef}
              onMessage={onBridgeMessage}
              active={active}
            />
            {!isReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0C0A09]/80 text-white z-10">
                <Camera className="w-6 h-6 animate-pulse text-[#FED74C]" />
                <span className="text-[10px] font-bold text-[#E7E5E4]">
                  Iniciando Câmera...
                </span>
              </div>
            )}
          </div>

          {/* Botões de Simulação / Acessibilidade */}
          {showSimControls && (
            <div className="flex items-center justify-between p-1.5 bg-[#F5F5F4] border-t border-[#0C0A09] gap-1 relative z-20">
              <button
                onClick={() => onSimulateGesture?.('THUMBS_DOWN')}
                className="flex-1 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] py-1 px-1 rounded border border-[#0C0A09] font-display font-black text-[9px] text-center cursor-pointer active:scale-95 transition-transform"
                title="Simular Deslike (Passo Anterior)"
              >
                👎 Voltar
              </button>

              <button
                onClick={() => onSimulateGesture?.('OPEN_PALM')}
                className="flex-1 bg-[#FDBA74] hover:bg-[#FED7AA] text-[#0C0A09] py-1 px-1 rounded border border-[#0C0A09] font-display font-black text-[9px] text-center cursor-pointer active:scale-95 transition-transform"
                title="Simular Palma Aberta (Play/Pause Timer)"
              >
                ✋ Timer
              </button>

              <button
                onClick={() => onSimulateGesture?.('THUMBS_UP')}
                className="flex-1 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] py-1 px-1 rounded border border-[#0C0A09] font-display font-black text-[9px] text-center cursor-pointer active:scale-95 transition-transform"
                title="Simular Joinha (Próximo Passo)"
              >
                👍 Avançar
              </button>
            </div>
          )}

          {/* Dica de Uso */}
          <div className="bg-[#FFF9F2] px-2 py-1.5 border-t border-[#E7E5E4] text-center">
            <p className="text-[9px] font-bold text-[#78716C] leading-tight">
              👍 Avançar • 👎 Voltar • ✋ Timer
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FloatingGesturePreview;
