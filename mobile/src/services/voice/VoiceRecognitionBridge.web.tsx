import React, { useRef, useEffect, useImperativeHandle, forwardRef, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { getVoiceHtml } from './voiceHtml';
import type { VoiceBridgeMessage } from './types';

export interface VoiceRecognitionBridgeRef {
  startListening: () => void;
  stopListening: () => void;
  speakText: (text: string, rate?: number, pitch?: number) => void;
  stopSpeaking: () => void;
  simulateVoiceCommand: (command: string, customText?: string) => void;
}

export interface VoiceRecognitionBridgeProps {
  onMessage: (msg: VoiceBridgeMessage) => void;
  active?: boolean;
}

export const VoiceRecognitionBridge = forwardRef<VoiceRecognitionBridgeRef, VoiceRecognitionBridgeProps>(
  ({ onMessage, active = true }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const html = useMemo(() => getVoiceHtml(), []);

    useImperativeHandle(ref, () => ({
      startListening: () => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          try {
            (iframeRef.current.contentWindow as any).startListening?.();
          } catch {
            iframeRef.current.contentWindow.postMessage(
              JSON.stringify({ action: 'START_LISTENING' }),
              '*'
            );
          }
        }
      },
      stopListening: () => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          try {
            (iframeRef.current.contentWindow as any).stopListening?.();
          } catch {
            iframeRef.current.contentWindow.postMessage(
              JSON.stringify({ action: 'STOP_LISTENING' }),
              '*'
            );
          }
        }
      },
      speakText: (text: string, rate = 1.0, pitch = 1.0) => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          try {
            (iframeRef.current.contentWindow as any).speakText?.(text, rate, pitch);
          } catch {
            iframeRef.current.contentWindow.postMessage(
              JSON.stringify({ action: 'SPEAK', text, rate, pitch }),
              '*'
            );
          }
        }
      },
      stopSpeaking: () => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          try {
            (iframeRef.current.contentWindow as any).stopSpeaking?.();
          } catch {
            iframeRef.current.contentWindow.postMessage(
              JSON.stringify({ action: 'STOP_SPEAKING' }),
              '*'
            );
          }
        }
      },
      simulateVoiceCommand: (command: string, customText?: string) => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          try {
            (iframeRef.current.contentWindow as any).simulateVoiceCommand?.(command, customText);
          } catch {
            iframeRef.current.contentWindow.postMessage(
              JSON.stringify({ action: 'SIMULATE', command, text: customText }),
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
          if (
            data &&
            data.type &&
            [
              'VOICE_READY',
              'VOICE_COMMAND',
              'VOICE_TRANSCRIPT',
              'VOICE_LISTENING_STATE',
              'VOICE_SPEAKING_STATE',
              'VOICE_PROCESSING',
              'VOICE_ERROR',
            ].includes(data.type)
          ) {
            onMessage(data as VoiceBridgeMessage);
          }
        } catch {
          // Ignorar mensagens de outras origens
        }
      };

      if (typeof window !== 'undefined') {
        window.addEventListener('message', handleWindowMessage);
        return () => {
          window.removeEventListener('message', handleWindowMessage);
        };
      }
    }, [onMessage]);

    if (!active) {
      return null;
    }

    return (
      <View style={styles.hiddenContainer}>
        <iframe
          ref={iframeRef}
          srcDoc={html}
          style={{ width: '1px', height: '1px', border: 'none' }}
          allow="microphone"
          title="Tempera Voice Bridge"
        />
      </View>
    );
  }
);

VoiceRecognitionBridge.displayName = 'VoiceRecognitionBridge';

const styles = StyleSheet.create({
  hiddenContainer: {
    width: 1,
    height: 1,
    opacity: 0,
    position: 'absolute',
    left: -100,
    top: -100,
    overflow: 'hidden',
  },
});

export default VoiceRecognitionBridge;
