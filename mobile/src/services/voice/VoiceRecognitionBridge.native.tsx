import React, {
  useRef,
  useImperativeHandle,
  forwardRef,
  useMemo,
  useEffect,
  useCallback,
  useState,
} from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import Constants from 'expo-constants';
import { Camera } from 'expo-camera';
import * as Speech from 'expo-speech';
import { getVoiceHtml } from './voiceHtml';
import type { VoiceBridgeMessage, VoiceCommandType } from './types';
import { parseVoiceCommand } from './voiceService';

// 1. Módulo nativo expo-audio (pré-compilado dentro do Expo Go SDK 58 no iOS e Android)
let ExpoAudioModule: any = null;
let expoRequestRecordingPermissionsAsync: (() => Promise<any>) | null = null;
let expoSetAudioModeAsync: ((mode: any) => Promise<void>) | null = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const audioPkg = require('expo-audio');
  ExpoAudioModule = audioPkg?.AudioModule || audioPkg?.default || null;
  expoRequestRecordingPermissionsAsync =
    typeof audioPkg?.requestRecordingPermissionsAsync === 'function'
      ? audioPkg.requestRecordingPermissionsAsync
      : null;
  expoSetAudioModeAsync =
    typeof audioPkg?.setAudioModeAsync === 'function'
      ? audioPkg.setAudioModeAsync
      : null;
} catch (_) {
  ExpoAudioModule = null;
}

// 2. Módulo nativo opcional expo-speech-recognition (para Dev Builds / Standalone)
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

function checkExpoAudioStreamAvailable(): boolean {
  return Boolean(ExpoAudioModule && typeof ExpoAudioModule.AudioStream === 'function');
}

// Codificador Base64 rápido em puro JS (compatível com Hermes sem depender de btoa)
const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function uint8ArrayToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  let i = 0;
  for (; i + 2 < len; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    result +=
      B64_CHARS[(n >> 18) & 63] +
      B64_CHARS[(n >> 12) & 63] +
      B64_CHARS[(n >> 6) & 63] +
      B64_CHARS[n & 63];
  }
  const rem = len - i;
  if (rem === 1) {
    const n = bytes[i];
    result += B64_CHARS[(n >> 2) & 63] + B64_CHARS[(n << 4) & 63] + '==';
  } else if (rem === 2) {
    const n = (bytes[i] << 8) | bytes[i + 1];
    result +=
      B64_CHARS[(n >> 10) & 63] +
      B64_CHARS[(n >> 4) & 63] +
      B64_CHARS[(n << 2) & 63] +
      '=';
  }
  return result;
}

function extractUint8Array(rawData: any): Uint8Array | null {
  if (!rawData) return null;
  if (rawData instanceof Uint8Array) {
    return rawData;
  }
  if (rawData instanceof ArrayBuffer) {
    return new Uint8Array(rawData);
  }
  if (rawData.buffer instanceof ArrayBuffer) {
    return new Uint8Array(
      rawData.buffer,
      rawData.byteOffset || 0,
      rawData.byteLength || rawData.buffer.byteLength
    );
  }
  return null;
}

function resolveMetroLocalBaseUrl(): string {
  try {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
      (Constants as any).manifest?.debuggerHost;
    if (hostUri && typeof hostUri === 'string') {
      const cleanHost = hostUri.replace(/^https?:\/\//, '').split('/')[0];
      if (cleanHost) {
        return `http://${cleanHost}`;
      }
    }
  } catch (_) {}
  return '';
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

export const VoiceRecognitionBridge = forwardRef<
  VoiceRecognitionBridgeRef,
  VoiceRecognitionBridgeProps
>(({ onMessage, active = true }, ref) => {
  const webViewRef = useRef<any>(null);
  const metroBaseUrl = useMemo(() => resolveMetroLocalBaseUrl(), []);
  const hasNativeRecognizer = useMemo(() => checkNativeRecognizerAvailable(), []);
  const hasNativeAudioStream = useMemo(() => checkExpoAudioStreamAvailable(), []);
  const [webViewFallbackActive, setWebViewFallbackActive] = useState<boolean>(
    () => !hasNativeRecognizer
  );
  const [forceHttpsFallback, setForceHttpsFallback] = useState(false);

  const effectiveLocalBaseUrl =
    hasNativeAudioStream && !forceHttpsFallback ? metroBaseUrl : '';
  const webViewBaseUrl = effectiveLocalBaseUrl || 'https://localhost';

  const html = useMemo(
    () => getVoiceHtml({ localBaseUrl: effectiveLocalBaseUrl }),
    [effectiveLocalBaseUrl]
  );

  const isListeningRef = useRef(false);
  const shouldKeepListeningRef = useRef(false);
  const isSpeakingTtsRef = useRef(false);
  const usingWebViewEngineRef = useRef(!hasNativeRecognizer);
  const restartTimerRef = useRef<any>(null);

  // Referências para o AudioStream nativo do expo-audio
  const audioStreamRef = useRef<any>(null);
  const audioBufferSubRef = useRef<any>(null);
  const audioWatchdogRef = useRef<any>(null);
  const receivedNativeBufferRef = useRef(false);

  const stopNativeAudioStream = useCallback(() => {
    if (audioWatchdogRef.current) {
      clearTimeout(audioWatchdogRef.current);
      audioWatchdogRef.current = null;
    }
    if (audioBufferSubRef.current) {
      try {
        audioBufferSubRef.current.remove?.();
      } catch (_) {}
      audioBufferSubRef.current = null;
    }
    if (audioStreamRef.current) {
      try {
        audioStreamRef.current.stop?.();
      } catch (_) {}
      audioStreamRef.current = null;
    }
  }, []);

  const activateWebViewFallback = useCallback(() => {
    usingWebViewEngineRef.current = true;
    setWebViewFallbackActive(true);
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const startWebViewFallbackListening = useCallback(() => {
    usingWebViewEngineRef.current = true;
    setWebViewFallbackActive(true);
    stopNativeAudioStream();

    if (effectiveLocalBaseUrl) {
      // Precisa de contexto seguro https://localhost para getUserMedia dentro do WebView
      setForceHttpsFallback(true);
      return;
    }

    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        if (window.startListening) { window.startListening({ useNativeStream: false }); }
        true;
      `);
    }
  }, [effectiveLocalBaseUrl, stopNativeAudioStream]);

  const startNativeRecognizer = useCallback(() => {
    if (
      !hasNativeRecognizer ||
      usingWebViewEngineRef.current ||
      !shouldKeepListeningRef.current ||
      isSpeakingTtsRef.current ||
      isListeningRef.current
    ) {
      return;
    }

    try {
      isListeningRef.current = true;
      NativeSpeechRecognizer.start({
        lang: 'pt-BR',
        interimResults: true,
        continuous: true,
        addsPunctuation: false,
      });
    } catch (_) {
      isListeningRef.current = false;
      activateWebViewFallback();
    }
  }, [hasNativeRecognizer, activateWebViewFallback]);

  const scheduleNativeRestart = useCallback(
    (delayMs = 500) => {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      if (
        !hasNativeRecognizer ||
        usingWebViewEngineRef.current ||
        !shouldKeepListeningRef.current ||
        isSpeakingTtsRef.current
      ) {
        return;
      }
      restartTimerRef.current = setTimeout(() => {
        restartTimerRef.current = null;
        startNativeRecognizer();
      }, delayMs);
    },
    [hasNativeRecognizer, startNativeRecognizer]
  );

  const startNativeAudioStreamPipeline = useCallback(async (): Promise<boolean> => {
    if (!checkExpoAudioStreamAvailable()) {
      return false;
    }

    try {
      stopNativeAudioStream();

      if (expoSetAudioModeAsync) {
        try {
          await expoSetAudioModeAsync({
            allowsRecording: true,
            playsInSilentMode: true,
            interruptionMode: 'mixWithOthers',
          });
        } catch (_) {}
      }

      const stream = new ExpoAudioModule.AudioStream({
        sampleRate: 16000,
        channels: 1,
        encoding: 'int16',
      });

      receivedNativeBufferRef.current = false;

      const sub = stream.addListener('audioStreamBuffer', (bufferEvent: any) => {
        if (!shouldKeepListeningRef.current || isSpeakingTtsRef.current) return;
        const bytes = extractUint8Array(bufferEvent?.data);
        if (!bytes || bytes.length < 2) return;

        receivedNativeBufferRef.current = true;
        const b64 = uint8ArrayToBase64(bytes);
        const sr = bufferEvent?.sampleRate || stream.sampleRate || 16000;
        const ch = bufferEvent?.channels || stream.channels || 1;

        if (webViewRef.current) {
          webViewRef.current.injectJavaScript(
            `if(window.feedPcm16Base64){window.feedPcm16Base64("${b64}",${sr},${ch});}true;`
          );
        }
      });

      audioStreamRef.current = stream;
      audioBufferSubRef.current = sub;

      await stream.start();

      usingWebViewEngineRef.current = true;
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          if (window.startListening) { window.startListening({ useNativeStream: true }); }
          true;
        `);
      }

      // Watchdog: caso o hardware não entregue nenhum buffer em 2s, faz fallback para getUserMedia
      audioWatchdogRef.current = setTimeout(() => {
        if (
          shouldKeepListeningRef.current &&
          !isSpeakingTtsRef.current &&
          !receivedNativeBufferRef.current
        ) {
          startWebViewFallbackListening();
        }
      }, 2000);

      return true;
    } catch (_) {
      stopNativeAudioStream();
      return false;
    }
  }, [stopNativeAudioStream, startWebViewFallbackListening]);

  const stopWebViewListening = useCallback(() => {
    stopNativeAudioStream();
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        if (window.stopListening) { window.stopListening(); }
        true;
      `);
    }
  }, [stopNativeAudioStream]);

  const setWebViewTtsSpeaking = useCallback((speaking: boolean) => {
    isSpeakingTtsRef.current = speaking;
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        if (window.setTtsSpeaking) { window.setTtsSpeaking(${speaking ? 'true' : 'false'}); }
        true;
      `);
    }
  }, []);

  // Quando o fallback para https://localhost recarregar o WebView, retoma a escuta automaticamente
  useEffect(() => {
    if (forceHttpsFallback && shouldKeepListeningRef.current) {
      const timer = setTimeout(() => {
        if (webViewRef.current && shouldKeepListeningRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.startListening) { window.startListening({ useNativeStream: false }); }
            true;
          `);
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [forceHttpsFallback]);

  // Quando o motor nativo estiver ativo, sinaliza VOICE_READY imediatamente sem depender do WebView oculto
  useEffect(() => {
    if (active && hasNativeRecognizer && !webViewFallbackActive) {
      onMessage({ type: 'VOICE_READY', supported: true });
    }
  }, [active, hasNativeRecognizer, webViewFallbackActive, onMessage]);

  // Limpeza ao desmontar
  useEffect(() => {
    return () => {
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      stopNativeAudioStream();
      if (hasNativeRecognizer) {
        try {
          NativeSpeechRecognizer?.stop?.();
        } catch (_) {}
      }
    };
  }, [hasNativeRecognizer, stopNativeAudioStream]);

  // Registro de eventos nativos (quando rodando em Dev Build / APK Standalone com expo-speech-recognition)
  useEffect(() => {
    if (!hasNativeRecognizer) {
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
        if (isSpeakingTtsRef.current) return;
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
        const errCode = event?.error ? String(event.error) : '';
        isListeningRef.current = false;

        // Silêncio, timeout ou cancelamento esperado no ciclo contínuo do Android não são erros
        if (
          errCode === 'no-speech' ||
          errCode === 'speech-timeout' ||
          errCode === 'aborted' ||
          errCode === 'nomatch' ||
          errCode === 'no-match'
        ) {
          if (errCode !== 'aborted') {
            scheduleNativeRestart(500);
          }
          return;
        }

        if (errCode === 'busy' || errCode === 'client') {
          scheduleNativeRestart(800);
          return;
        }

        if (errCode === 'service-not-allowed') {
          activateWebViewFallback();
          return;
        }

        if (errCode === 'not-allowed') {
          shouldKeepListeningRef.current = false;
          onMessage({
            type: 'VOICE_ERROR',
            error: 'Permissão de microfone negada. Autorize nas configurações do celular.',
          });
          onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
          return;
        }

        const nativeErrorMessages: Record<string, string> = {
          'audio-capture':
            'Não foi possível captar áudio pelo microfone. Verifique se o microfone está livre.',
          audio:
            'Não foi possível captar áudio pelo microfone. Verifique se o microfone está livre.',
          network: 'Sem conexão para o reconhecimento de voz. Verifique sua internet.',
          'network-timeout':
            'A conexão demorou para responder ao comando de voz. Tente novamente.',
          'language-not-supported':
            'Idioma português indisponível para reconhecimento de voz neste aparelho.',
        };

        const mappedError =
          nativeErrorMessages[errCode] ||
          'Não foi possível usar o reconhecimento de voz agora. Tente novamente.';
        onMessage({
          type: 'VOICE_ERROR',
          error: mappedError,
        });
      });

      subEnd = NativeSpeechRecognizer.addListener('end', () => {
        isListeningRef.current = false;
        if (usingWebViewEngineRef.current || isSpeakingTtsRef.current) {
          return;
        }

        if (shouldKeepListeningRef.current) {
          scheduleNativeRestart(500);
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
  }, [hasNativeRecognizer, onMessage, scheduleNativeRestart, activateWebViewFallback]);

  useImperativeHandle(ref, () => ({
    startListening: async () => {
      shouldKeepListeningRef.current = true;

      if (hasNativeRecognizer && !usingWebViewEngineRef.current) {
        if (isListeningRef.current || isSpeakingTtsRef.current) {
          return;
        }

        let granted = true;
        try {
          if (typeof NativeSpeechRecognizer.requestPermissionsAsync === 'function') {
            const perm = await NativeSpeechRecognizer.requestPermissionsAsync();
            granted = Boolean(perm?.granted);
          } else if (expoRequestRecordingPermissionsAsync) {
            const perm = await expoRequestRecordingPermissionsAsync();
            granted = perm?.granted !== false;
          } else if (Camera && typeof Camera.requestMicrophonePermissionsAsync === 'function') {
            const micPerm = await Camera.requestMicrophonePermissionsAsync();
            granted = Boolean(micPerm?.granted);
          }
        } catch (_) {}

        if (!granted) {
          shouldKeepListeningRef.current = false;
          onMessage({
            type: 'VOICE_ERROR',
            error: 'Permissão de microfone negada. Autorize nas configurações do celular.',
          });
          onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
          return;
        }

        if (!shouldKeepListeningRef.current || isSpeakingTtsRef.current) {
          return;
        }

        startNativeRecognizer();
        return;
      }

      // Fallback WebView / AudioStream quando não há reconhecedor nativo disponível
      activateWebViewFallback();
      try {
        if (expoRequestRecordingPermissionsAsync) {
          const perm = await expoRequestRecordingPermissionsAsync();
          if (perm && perm.granted === false) {
            shouldKeepListeningRef.current = false;
            onMessage({
              type: 'VOICE_ERROR',
              error: 'Permissão de microfone negada. Autorize nas configurações do celular.',
            });
            onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
            return;
          }
        } else if (Camera && typeof Camera.requestMicrophonePermissionsAsync === 'function') {
          const micPerm = await Camera.requestMicrophonePermissionsAsync();
          if (!micPerm.granted) {
            shouldKeepListeningRef.current = false;
            onMessage({
              type: 'VOICE_ERROR',
              error: 'Permissão de microfone negada. Autorize nas configurações do celular.',
            });
            onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
            return;
          }
        }
      } catch (_) {}

      const nativeStreamStarted = await startNativeAudioStreamPipeline();
      if (!nativeStreamStarted) {
        startWebViewFallbackListening();
      }
    },

    stopListening: () => {
      shouldKeepListeningRef.current = false;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }

      if (hasNativeRecognizer) {
        try {
          NativeSpeechRecognizer.stop?.();
        } catch (_) {}
      }

      stopWebViewListening();
      isListeningRef.current = false;
      onMessage({ type: 'VOICE_PROCESSING', isProcessing: false });
      onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
    },

    speakText: async (text: string, rate = 1.0, pitch = 1.0) => {
      try {
        Speech.stop();
        isSpeakingTtsRef.current = true;
        if (restartTimerRef.current) {
          clearTimeout(restartTimerRef.current);
          restartTimerRef.current = null;
        }

        if (hasNativeRecognizer && !usingWebViewEngineRef.current) {
          try {
            if (typeof NativeSpeechRecognizer.abort === 'function') {
              NativeSpeechRecognizer.abort();
            } else {
              NativeSpeechRecognizer.stop?.();
            }
          } catch (_) {}
          isListeningRef.current = false;
          onMessage({ type: 'VOICE_LISTENING_STATE', isListening: false });
        }

        setWebViewTtsSpeaking(true);
        // Pausa o AudioStream durante o TTS para liberar o alto-falante principal no iOS/Android
        stopNativeAudioStream();
        if (expoSetAudioModeAsync) {
          try {
            await expoSetAudioModeAsync({
              allowsRecording: false,
              playsInSilentMode: true,
            });
          } catch (_) {}
        }
        onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });

        let resumed = false;
        const resumeMicAfterTts = () => {
          if (resumed) return;
          resumed = true;
          isSpeakingTtsRef.current = false;
          setWebViewTtsSpeaking(false);
          onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });

          if (shouldKeepListeningRef.current) {
            if (hasNativeRecognizer && !usingWebViewEngineRef.current) {
              scheduleNativeRestart(350);
            } else {
              startNativeAudioStreamPipeline().then((ok) => {
                if (!ok) startWebViewFallbackListening();
              });
            }
          }
        };

        Speech.speak(text, {
          language: 'pt-BR',
          rate,
          pitch,
          onStart: () => {
            isSpeakingTtsRef.current = true;
            setWebViewTtsSpeaking(true);
            onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: true });
          },
          onDone: resumeMicAfterTts,
          onStopped: resumeMicAfterTts,
          onError: resumeMicAfterTts,
        });
      } catch (_) {
        isSpeakingTtsRef.current = false;
        setWebViewTtsSpeaking(false);
        onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });
      }
    },

    stopSpeaking: () => {
      try {
        Speech.stop();
      } catch (_) {}
      isSpeakingTtsRef.current = false;
      setWebViewTtsSpeaking(false);
      onMessage({ type: 'VOICE_SPEAKING_STATE', isSpeaking: false });

      if (shouldKeepListeningRef.current && hasNativeRecognizer && !usingWebViewEngineRef.current) {
        scheduleNativeRestart(350);
      }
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
      if (
        data.type === 'VOICE_READY' &&
        usingWebViewEngineRef.current &&
        shouldKeepListeningRef.current
      ) {
        if (audioStreamRef.current) {
          webViewRef.current?.injectJavaScript(`
            if (window.startListening) { window.startListening({ useNativeStream: true }); }
            true;
          `);
        } else {
          startNativeAudioStreamPipeline().then((ok) => {
            if (!ok) startWebViewFallbackListening();
          });
        }
      }
      onMessage(data);
    } catch (_) {}
  };

  if (!active || !webViewFallbackActive) {
    return null;
  }

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebView
        key={webViewBaseUrl}
        ref={webViewRef as any}
        originWhitelist={['*']}
        source={{
          html,
          baseUrl: webViewBaseUrl,
        }}
        onMessage={handleWebViewMessage}
        style={styles.webView}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowUniversalAccessFromFileURLs
        mediaCapturePermissionGrantType="grant"
        onPermissionRequest={(event: any) => {
          try {
            if (event && typeof event.grant === 'function') {
              event.grant(event.resources || []);
            }
          } catch (_) {}
        }}
        mixedContentMode="always"
        androidLayerType="hardware"
      />
    </View>
  );
});

VoiceRecognitionBridge.displayName = 'VoiceRecognitionBridge';

const styles = StyleSheet.create({
  hiddenContainer: {
    width: 4,
    height: 4,
    opacity: 0.02,
    position: 'absolute',
    bottom: 0,
    right: 0,
    overflow: 'hidden',
  },
  webView: {
    width: 4,
    height: 4,
    backgroundColor: 'transparent',
  },
});

export default VoiceRecognitionBridge;
