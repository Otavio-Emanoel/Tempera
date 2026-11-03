import React, { useRef, useImperativeHandle, forwardRef, useMemo, useEffect, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Camera } from 'expo-camera';
import * as Speech from 'expo-speech';
import { getVoiceHtml } from './voiceHtml';
import type { VoiceBridgeMessage, VoiceCommandType } from './types';
import { parseVoiceCommand } from './voiceService';

// Carregamento resiliente do módulo nativo expo-speech-recognition (para Dev Builds / Standalone)
let NativeSpeechRecognizer: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('expo-speech-recognition');
  NativeSpeechRecognizer = mod?.ExpoSpeechRecognitionModule || null;
} catch (_) {
  NativeSpeechRecognizer = null;
}

function checkNativeRecognizerAvailable(): boolean {
  try {
    if (
      NativeSpeechRecognizer &&
      typeof NativeSpeechRecognizer.start === 'function' &&
      typeof NativeSpeechRecognizer.addListener === 'function'
    ) {
      if (typeof NativeSpeechRecognizer.isRecognitionAvailable === 'function') {
        return Boolean(NativeSpeechRecognizer.isRecognitionAvailable());
      }
      return true;
    }
  } catch (_) {
    return false;
  }
  return false;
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
    const webViewRef = useRef<any>(null);
    const html = useMemo(() => getVoiceHtml(), []);

    const isListeningRef = useRef(false);
    const shouldKeepListeningRef = useRef(false);
    const usingWebViewEngineRef = useRef(false);
    const restartTimerRef = useRef<any>(null);

    const startWebViewListening = useCallback(() => {
      usingWebViewEngineRef.current = true;
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          if (window.startListening) { window.startListening(); }
          true;
        `);
      }
    }, []);

    const stopWebViewListening = useCallback(() => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          if (window.stopListening) { window.stopListening(); }
          true;
        `);
      }
    }, []);

    const setWebViewTtsSpeaking = useCallback((speaking: boolean) => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          if (window.setTtsSpeaking) { window.setTtsSpeaking(${speaking ? 'true' : 'false'}); }
          true;
        `);
      }
    }, []);

    // Registro de eventos nativos (quando rodando em Dev Build com expo-speech-recognition)
    useEffect(() => {
      if (!checkNativeRecognizerAvailable()) {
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

            const match = parseVoiceCommand(rawText, 0.95, isFinal);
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
          // Se o módulo nativo falhar (ex: não suportado no ambiente atual), migra para Vosk WASM no WebView
          if (
            event?.error === 'service-not-allowed' ||
            event?.error === 'not-allowed' ||
            event?.error === 'client' ||
            event?.error === 'unknown'
          ) {
            if (shouldKeepListeningRef.current && !usingWebViewEngineRef.current) {
              startWebViewListening();
            }
            return;
          }
          if (event?.error !== 'no-speech') {
            onMessage({
              type: 'VOICE_ERROR',
              error: event?.message || 'Erro no reconhecimento de voz',
            });
          }
        });

        subEnd = NativeSpeechRecognizer.addListener('end', () => {
          isListeningRef.current = false;
          if (usingWebViewEngineRef.current) return;

          if (shouldKeepListeningRef.current) {
            if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
            restartTimerRef.current = setTimeout(() => {
              if (shouldKeepListeningRef.current && !isListeningRef.current && !usingWebViewEngineRef.current) {
                try {
                  NativeSpeechRecognizer.start({
                    lang: 'pt-BR',
                    interimResults: true,
                    continuous: true,
                  });
                } catch (_) {
                  startWebViewListening();
                }
              }
            }, 300);
          } else {
            onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
          }
        });
      } catch (_) {}

      return () => {
        if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
        subStart?.remove?.();
        subResult?.remove?.();
        subError?.remove?.();
        subEnd?.remove?.();
      };
    }, [onMessage, startWebViewListening]);

    useImperativeHandle(ref, () => ({
      startListening: async () => {
        shouldKeepListeningRef.current = true;

        // 1. Garante permissão nativa de microfone do SO (compatível com Expo Go no iOS e Android)
        try {
          if (Camera && typeof Camera.requestMicrophonePermissionsAsync === 'function') {
            const micPerm = await Camera.requestMicrophonePermissionsAsync();
            if (!micPerm.granted) {
              onMessage({
                type: 'VOICE_ERROR',
                error: 'Permissão de microfone negada. Autorize nas configurações do celular.',
              });
              onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
              return;
            }
          }
        } catch (_) {
          // Segue para tentativa via WebView caso a chamada de permissão falhe
        }

        // 2. Se o módulo nativo expo-speech-recognition estiver compilado e disponível
        if (checkNativeRecognizerAvailable() && !usingWebViewEngineRef.current) {
          try {
            if (typeof NativeSpeechRecognizer.requestPermissionsAsync === 'function') {
              const perm = await NativeSpeechRecognizer.requestPermissionsAsync();
              if (!perm?.granted) {
                startWebViewListening();
                return;
              }
            }
            NativeSpeechRecognizer.start({
              lang: 'pt-BR',
              interimResults: true,
              continuous: true,
            });
            return;
          } catch (_) {
            // Fallback imediato para a engine Vosk WASM 100% On-Device no WebView
          }
        }

        // 3. Engine On-Device Vosk WASM + Web Audio API (funciona no Expo Go iOS/Android 100% no client)
        startWebViewListening();
      },

      stopListening: () => {
        shouldKeepListeningRef.current = false;
        if (restartTimerRef.current) clearTimeout(restartTimerRef.current);

        if (NativeSpeechRecognizer && typeof NativeSpeechRecognizer.stop === 'function') {
          try {
            NativeSpeechRecognizer.stop();
          } catch (_) {}
        }

        stopWebViewListening();
        isListeningRef.current = false;
        onMessage({ type: 'VOICE_PROCESSING', isProcessing: false });
        onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
      },

      speakText: (text: string, rate = 1.0, pitch = 1.0) => {
        try {
          Speech.stop();
          setWebViewTtsSpeaking(true);
          onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });

          Speech.speak(text, {
            language: 'pt-BR',
            rate,
            pitch,
            onStart: () => {
              setWebViewTtsSpeaking(true);
              onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });
            },
            onDone: () => {
              setWebViewTtsSpeaking(false);
              onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
            },
            onStopped: () => {
              setWebViewTtsSpeaking(false);
              onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
            },
            onError: () => {
              setWebViewTtsSpeaking(false);
              onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
            },
          });
        } catch (_) {
          setWebViewTtsSpeaking(false);
          onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
        }
      },

      stopSpeaking: () => {
        try {
          Speech.stop();
        } catch (_) {}
        setWebViewTtsSpeaking(false);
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

    const handleWebViewMessage = (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as VoiceBridgeMessage;
        onMessage(data);
      } catch (_) {}
    };

    if (!active) {
      return null;
    }

    return (
      <View style={styles.hiddenContainer} pointerEvents="none">
        <WebView
          ref={webViewRef as any}
          originWhitelist={['*']}
          source={{
            html,
            baseUrl: 'https://localhost',
          }}
          onMessage={handleWebViewMessage}
          style={styles.webView}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          mediaCapturePermissionGrantType="grant"
          onPermissionRequest={(event: any) => {
            try {
              if (event && typeof event.grant === 'function') {
                event.grant(event.resources || []);
              }
            } catch (_) {}
          }}
          mixedContentMode="compatibility"
          androidLayerType="hardware"
        />
      </View>
    );
  }
);

VoiceRecognitionBridge.displayName = 'VoiceRecognitionBridge';

const styles = StyleSheet.create({
  hiddenContainer: {
    width: 2,
    height: 2,
    opacity: 0.01,
    position: 'absolute',
    bottom: 0,
    right: 0,
    overflow: 'hidden',
  },
  webView: {
    width: 2,
    height: 2,
    backgroundColor: 'transparent',
  },
});

export default VoiceRecognitionBridge;
