'use client';

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useMemo } from 'react';
import { getMediaPipeHtml } from '../../services/mediapipe/mediaPipeHtml';
import type { MediaPipeBridgeMessage } from '../../services/mediapipe/types';
import { sanitizeErrorMessage } from '../../utils/friendlyError';

export interface MediaPipeGestureBridgeRef {
  simulateGesture: (gesture: string) => void;
}

export interface MediaPipeGestureBridgeProps {
  onMessage: (msg: MediaPipeBridgeMessage) => void;
  onError?: (error: string) => void;
  active?: boolean;
}

export const MediaPipeGestureBridge = forwardRef<MediaPipeGestureBridgeRef, MediaPipeGestureBridgeProps>(
  ({ onMessage, onError, active = true }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const html = useMemo(() => getMediaPipeHtml(), []);

    useImperativeHandle(ref, () => ({
      simulateGesture: (gesture: string) => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          try {
            (iframeRef.current.contentWindow as unknown as { simulateGesture?: (g: string) => void }).simulateGesture?.(gesture);
          } catch {
            // Em caso de restrição de domínio, envia postMessage
            iframeRef.current.contentWindow.postMessage(
              JSON.stringify({ type: 'SIMULATE', gesture }),
              '*'
            );
          }
        }
      },
    }));

    useEffect(() => {
      const handleWindowMessage = (event: MessageEvent) => {
        try {
          const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (data && data.type && ['READY', 'GESTURE', 'HAND_STATUS', 'ERROR'].includes(data.type)) {
            if (data.type === 'ERROR') {
              const safeError = sanitizeErrorMessage(
                data.error,
                'Não foi possível ativar a câmera agora.'
              );
              setCameraError(safeError);
              onError?.(safeError);
            }
            onMessage(data as MediaPipeBridgeMessage);
          }
        } catch {
          // Ignorar mensagens de outras fontes
        }
      };

      window.addEventListener('message', handleWindowMessage);
      return () => {
        window.removeEventListener('message', handleWindowMessage);
      };
    }, [onMessage, onError]);

    if (!active) {
      return null;
    }

    return (
      <div className="w-full h-full overflow-hidden bg-[#0C0A09] relative">
        <iframe
          ref={iframeRef}
          srcDoc={html}
          className="w-full h-full border-0 block bg-[#0C0A09]"
          allow="camera; microphone"
          title="Câmera de controle por gestos"
        />
        {cameraError && (
          <div
            className="absolute bottom-2 left-2 right-2 bg-[#7F1D1D]/90 text-[#FEE2E2] border border-[#DC2626] rounded px-2 py-1 text-[10px] text-center font-bold pointer-events-none z-10 leading-tight"
            role="alert"
          >
            {cameraError}
          </div>
        )}
      </div>
    );
  }
);

MediaPipeGestureBridge.displayName = 'MediaPipeGestureBridge';

export default MediaPipeGestureBridge;
