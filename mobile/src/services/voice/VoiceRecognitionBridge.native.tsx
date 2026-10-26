import React, { useRef, useImperativeHandle, forwardRef, useEffect } from 'react';
import { View } from 'react-native';
import * as Speech from 'expo-speech';
import type { VoiceBridgeMessage, VoiceCommandType } from './types';
import { parseVoiceCommand } from './voiceService';

// Carregamento resiliente do módulo nativo expo-speech-recognition
let NativeSpeechRecognizer: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('expo-speech-recognition');
  NativeSpeechRecognizer = mod?.ExpoSpeechRecognitionModule || null;
} catch (_) {
  NativeSpeechRecognizer = null;
}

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
    const isListeningRef = useRef(false);
    const shouldKeepListeningRef = useRef(false);
    const restartTimerRef = useRef<any>(null);

    // Inicialização e registro de eventos nativos de voz (iOS SFSpeechRecognizer & Android SpeechRecognizer)
    useEffect(() => {
      const isAvailable = Boolean(
        NativeSpeechRecognizer &&
        typeof NativeSpeechRecognizer.start === 'function' &&
        typeof NativeSpeechRecognizer.addListener === 'function'
      );

      // Notifica o app que a engine de voz nativa está pronta
      onMessage({ type: 'VOICE_READY', supported: isAvailable });

      if (!isAvailable) {
        return;
      }

      let subStart: any;
      let subResult: any;
      let subError: any;
      let subEnd: any;

      try {
        subStart = NativeSpeechRecognizer.addListener('start', () => {
          isListeningRef.current = true;
          onMessage({ type: 'VOICE_LISTENING_STATE', isListening: true });
        });

        subResult = NativeSpeechRecognizer.addListener('result', (event: any) => {
          const rawText = event.results?.[0]?.transcript || '';
          if (rawText.trim()) {
            const isFinal = Boolean(event.isFinal);
            onMessage({ type: 'VOICE_TRANSCRIPT', text: rawText, isFinal });

            // Identificação e parsing de comando 100% no cliente (on-device)
            const match = parseVoiceCommand(rawText);
            if (match.type !== 'UNKNOWN') {
              onMessage({
                type: 'VOICE_COMMAND',
                command: match.type as VoiceCommandType,
                transcript: rawText,
                confidence: match.confidence,
              });
            }
          }
        });

        subError = NativeSpeechRecognizer.addListener('error', (event: any) => {
          // Ignora timeouts de silêncio naturais
          if (event?.error !== 'no-speech') {
            onMessage({
              type: 'VOICE_ERROR',
              error: event?.message || 'Erro no reconhecimento nativo de voz',
            });
          }
        });

        subEnd = NativeSpeechRecognizer.addListener('end', () => {
          isListeningRef.current = false;

          // Se estiver em modo contínuo hands-free (Modo Cozinha), reinicia automaticamente
          if (shouldKeepListeningRef.current) {
            if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
            restartTimerRef.current = setTimeout(() => {
              if (shouldKeepListeningRef.current && !isListeningRef.current) {
                try {
                  NativeSpeechRecognizer.start({
                    lang: 'pt-BR',
                    interimResults: true,
                    continuous: true,
                  });
                } catch (_) {}
              }
            }, 300);
          } else {
            onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
          }
        });
      } catch (err) {
        // Falha no binding de eventos nativos
      }

      return () => {
        if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
        subStart?.remove?.();
        subResult?.remove?.();
        subError?.remove?.();
        subEnd?.remove?.();
      };
    }, [onMessage]);

    useImperativeHandle(ref, () => ({
      startListening: async () => {
        shouldKeepListeningRef.current = true;

        if (NativeSpeechRecognizer && typeof NativeSpeechRecognizer.start === 'function') {
          try {
            // Solicita permissões nativas de microfone e reconhecimento de voz da Apple/Google
            if (typeof NativeSpeechRecognizer.requestPermissionsAsync === 'function') {
              const perm = await NativeSpeechRecognizer.requestPermissionsAsync();
              if (!perm.granted) {
                onMessage({
                  type: 'VOICE_ERROR',
                  error: 'Permissão de microfone/voz não autorizada nas configurações do aparelho.',
                });
                onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
                return;
              }
            }

            // Inicia o reconhecimento 100% no dispositivo (on-device)
            NativeSpeechRecognizer.start({
              lang: 'pt-BR',
              interimResults: true,
              continuous: true,
            });
            return;
          } catch (e: any) {
            onMessage({
              type: 'VOICE_ERROR',
              error: e?.message || 'Falha ao iniciar microfone nativo.',
            });
            onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
            return;
          }
        }

        // Se o módulo nativo não estiver compilado no binário (ex: Expo Go sem Dev Build)
        onMessage({
          type: 'VOICE_ERROR',
          error: 'Reconhecimento nativo (Apple Speech) ativo no código. Em modo de teste, use os botões de simulação abaixo.',
        });
        onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
      },

      stopListening: () => {
        shouldKeepListeningRef.current = false;
        if (restartTimerRef.current) clearTimeout(restartTimerRef.current);

        if (NativeSpeechRecognizer && typeof NativeSpeechRecognizer.stop === 'function') {
          try {
            NativeSpeechRecognizer.stop();
          } catch (_) {}
        }

        isListeningRef.current = false;
        onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
      },

      speakText: (text: string, rate = 1.0, pitch = 1.0) => {
        try {
          Speech.stop();
          onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });

          Speech.speak(text, {
            language: 'pt-BR',
            rate,
            pitch,
            onStart: () => onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true }),
            onDone: () => onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false }),
            onStopped: () => onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false }),
            onError: () => onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false }),
          });
        } catch (_) {
          onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
        }
      },

      stopSpeaking: () => {
        try {
          Speech.stop();
        } catch (_) {}
        onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
      },

      simulateVoiceCommand: (command: string, customText?: string) => {
        onMessage({
          type: 'VOICE_COMMAND',
          command: command as VoiceCommandType,
          transcript: customText || command,
          confidence: 1.0,
        });
      },
    }));

    if (!active) {
      return null;
    }

    // No React Native nativo, não precisamos de nenhum WebView invisível para áudio!
    return <View pointerEvents="none" />;
  }
);

VoiceRecognitionBridge.displayName = 'VoiceRecognitionBridge';

export default VoiceRecognitionBridge;
