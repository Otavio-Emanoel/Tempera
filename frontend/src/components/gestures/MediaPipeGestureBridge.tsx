'use client';

import React, { useRef, useEffect, useImperativeHandle, forwardRef, useMemo } from 'react';
import { getMediaPipeHtml } from '../../services/mediapipe/mediaPipeHtml';
import type { MediaPipeBridgeMessage } from '../../services/mediapipe/types';

export interface MediaPipeGestureBridgeRef {
  simulateGesture: (gesture: string) => void;
}

export interface MediaPipeGestureBridgeProps {
  onMessage: (msg: MediaPipeBridgeMessage) => void;
  active?: boolean;
}

export const MediaPipeGestureBridge = forwardRef<MediaPipeGestureBridgeRef, MediaPipeGestureBridgeProps>(
  ({ onMessage, active = true }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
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
    }, [onMessage]);

    if (!active) {
      return null;
    }

    return (
      <div className="w-full h-full overflow-hidden bg-[#0C0A09]">
        <iframe
          ref={iframeRef}
          srcDoc={html}
          className="w-full h-full border-0 block bg-[#0C0A09]"
          allow="camera; microphone"
          title="Tempera MediaPipe View"
        />
      </div>
    );
  }
);

MediaPipeGestureBridge.displayName = 'MediaPipeGestureBridge';

export default MediaPipeGestureBridge;
