import React, { useRef, useEffect, useImperativeHandle, forwardRef, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { getMediaPipeHtml } from './mediaPipeHtml';
import type { MediaPipeBridgeMessage } from './types';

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
            (iframeRef.current.contentWindow as any).simulateGesture?.(gesture);
          } catch (e) {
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
        } catch (err) {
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
      <View style={styles.container}>
        <iframe
          ref={iframeRef}
          srcDoc={html}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: '#0C0A09',
          }}
          allow="camera; microphone"
          title="Tempera MediaPipe View"
        />
      </View>
    );
  }
);

MediaPipeGestureBridge.displayName = 'MediaPipeGestureBridge';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
});

export default MediaPipeGestureBridge;
