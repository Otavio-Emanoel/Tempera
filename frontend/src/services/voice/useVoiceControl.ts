import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  VoiceCommandMatch,
  VoiceCommandType,
  VoiceControlOptions,
  SpeechSynthesisOptions,
} from './types';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  isWebSpeechApiAvailable,
  shouldPreferLocalVosk,
  speakText,
  cancelSpeech,
  type SpeechRecognitionInstance,
} from './voiceService';
import {
  isVoskAudioSupported,
  startVoskListening,
  stopVoskListening,
} from './voskEngine';

export function useVoiceControl(options: VoiceControlOptions = {}) {
  const {
    enabled = true,
    continuous = true,
    language = 'pt-BR',
    onCommand,
    onNextStep,
    onPrevStep,
    onRepeatStep,
    onToggleTimer,
    onStartTimer,
    onPauseTimer,
    onReadIngredients,
    onFinishRecipe,
    onHelp,
    onAskAi,
    onAddIngredient,
    onGenerateRecipe,
    onTranscriptChange,
    onError,
  } = options;

  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isLoadingEngine, setIsLoadingEngine] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [lastCommand, setLastCommand] = useState<VoiceCommandMatch | null>(null);
  const [lastCommandTimestamp, setLastCommandTimestamp] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Tipagem interna do speech recognizer e controle de fallback Web Speech -> Vosk local
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const engineModeRef = useRef<'web-speech' | 'vosk'>('web-speech');
  const webSpeechUnavailableRef = useRef<boolean>(false);
  const shouldListenRef = useRef<boolean>(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transcriptClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsSupported(isSpeechRecognitionSupported());
  }, []);

  const executeCommand = useCallback(
    (command: VoiceCommandMatch) => {
      setLastCommand(command);
      setLastCommandTimestamp(Date.now());
      onCommand?.(command);

      if (command.type !== 'UNKNOWN') {
        if (transcriptClearTimerRef.current) {
          clearTimeout(transcriptClearTimerRef.current);
        }
        transcriptClearTimerRef.current = setTimeout(() => {
          setTranscript('');
        }, 900);
      }

      switch (command.type) {
        case 'NEXT_STEP':
          onNextStep?.();
          break;
        case 'PREV_STEP':
          onPrevStep?.();
          break;
        case 'REPEAT_STEP':
          onRepeatStep?.();
          break;
        case 'TOGGLE_TIMER':
          onToggleTimer?.();
          break;
        case 'START_TIMER':
          onStartTimer?.();
          break;
        case 'PAUSE_TIMER':
          onPauseTimer?.();
          break;
        case 'READ_INGREDIENTS':
          onReadIngredients?.();
          break;
        case 'FINISH_RECIPE':
          onFinishRecipe?.();
          break;
        case 'HELP':
          onHelp?.();
          break;
        case 'ASK_AI':
          onAskAi?.(command.query || command.transcript, command);
          break;
        case 'ADD_INGREDIENT':
          onAddIngredient?.(command.ingredientPayload || command.transcript, command);
          break;
        case 'GENERATE_RECIPE':
          onGenerateRecipe?.(command);
          break;
        default:
          break;
      }
    },
    [
      onCommand,
      onNextStep,
      onPrevStep,
      onRepeatStep,
      onToggleTimer,
      onStartTimer,
      onPauseTimer,
      onReadIngredients,
      onFinishRecipe,
      onHelp,
      onAskAi,
      onAddIngredient,
      onGenerateRecipe,
    ]
  );

  const handleResult = useCallback(
    (command: VoiceCommandMatch) => {
      executeCommand(command);
    },
    [executeCommand]
  );

  const handleTranscript = useCallback(
    (text: string, isFinal: boolean) => {
      setTranscript(text);
      onTranscriptChange?.(text);
      if (isFinal) {
        if (transcriptClearTimerRef.current) {
          clearTimeout(transcriptClearTimerRef.current);
        }
        // Limpar a transcrição após um breve intervalo para manter a interface limpa
        transcriptClearTimerRef.current = setTimeout(() => {
          setTranscript('');
        }, 1200);
      }
    },
    [onTranscriptChange]
  );

  const handleError = useCallback(
    (errCode: string, customMessage?: string) => {
      const fatalErrors = new Set([
        'not-allowed',
        'service-not-allowed',
        'audio-capture',
        'language-not-supported',
        'network',
      ]);
      const errorMessages: Record<string, string> = {
        'not-allowed': 'Permissão do microfone negada. Autorize o acesso no navegador.',
        'service-not-allowed': 'Reconhecimento de voz bloqueado pelo navegador.',
        'audio-capture': 'Nenhum microfone encontrado ou disponível no dispositivo.',
        'language-not-supported': 'Reconhecimento de voz em português não está disponível neste navegador.',
        'bad-grammar': 'Não foi possível compreender o comando de voz. Tente falar novamente.',
        aborted: 'Reconhecimento de voz interrompido. Toque no microfone para retomar.',
        network: 'Sem conexão para o reconhecimento de voz. Verifique sua internet e tente novamente.',
      };

      const mappedMessage =
        customMessage ||
        errorMessages[errCode] ||
        'Não foi possível usar o controle de voz agora. Tente novamente.';
      if (fatalErrors.has(errCode)) {
        shouldListenRef.current = false;
        setIsListening(false);
        setIsLoadingEngine(false);
      }
      setError(mappedMessage);
      onError?.(mappedMessage);
    },
    [onError]
  );

  // Refs sempre atualizadas para evitar stale closures dentro dos handlers do SpeechRecognition/Vosk
  const resultHandlerRef = useRef(handleResult);
  const transcriptHandlerRef = useRef(handleTranscript);
  const errorHandlerRef = useRef(handleError);

  useEffect(() => {
    resultHandlerRef.current = handleResult;
  }, [handleResult]);

  useEffect(() => {
    transcriptHandlerRef.current = handleTranscript;
  }, [handleTranscript]);

  useEffect(() => {
    errorHandlerRef.current = handleError;
  }, [handleError]);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const startVoskFallback = useCallback(() => {
    engineModeRef.current = 'vosk';
    shouldListenRef.current = true;
    clearRestartTimer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {
        // Ignora erro ao encerrar Web Speech API antes do fallback
      }
      recognitionRef.current = null;
    }

    setError(null);
    void startVoskListening({
      onTranscript: (text, isFinal) => transcriptHandlerRef.current(text, isFinal),
      onResult: (cmd) => resultHandlerRef.current(cmd),
      onListeningChange: (listening) => setIsListening(listening),
      onLoadingChange: (loading) => setIsLoadingEngine(loading),
      onError: (errCode, customMsg) => errorHandlerRef.current(errCode, customMsg),
    });
  }, [clearRestartTimer]);

  const startVoskRef = useRef(startVoskFallback);
  useEffect(() => {
    startVoskRef.current = startVoskFallback;
  }, [startVoskFallback]);

  // Iniciar a escuta (tenta Web Speech API; em erro de rede/bloqueio ou ausência, usa Vosk pt-BR local)
  const startListening = useCallback(() => {
    const supportedNow = isSupported || isSpeechRecognitionSupported();
    if (!supportedNow) {
      const secureHint =
        typeof window !== 'undefined' && !window.isSecureContext
          ? 'Acesse o Tempera via HTTPS ou localhost para liberar o microfone.'
          : 'Reconhecimento de voz não suportado neste navegador.';
      setError(secureHint);
      return;
    }
    if (!isSupported) {
      setIsSupported(true);
    }

    clearRestartTimer();

    const mustUseVosk =
      shouldPreferLocalVosk() ||
      webSpeechUnavailableRef.current ||
      !isWebSpeechApiAvailable();

    if (mustUseVosk) {
      startVoskFallback();
      return;
    }

    try {
      engineModeRef.current = 'web-speech';
      if (!recognitionRef.current) {
        recognitionRef.current = createSpeechRecognizer(
          (cmd) => resultHandlerRef.current(cmd),
          (text, isFinal) => transcriptHandlerRef.current(text, isFinal),
          (errCode) => {
            const fallbackCodes = new Set([
              'network',
              'service-not-allowed',
              'language-not-supported',
              'audio-capture',
            ]);

            if (fallbackCodes.has(errCode) && isVoskAudioSupported()) {
              webSpeechUnavailableRef.current = true;
              if (shouldListenRef.current) {
                startVoskRef.current();
                return;
              }
            }

            errorHandlerRef.current(errCode);
          },
          { continuous, lang: language }
        );

        if (recognitionRef.current) {
          recognitionRef.current.onstart = () => {
            if (engineModeRef.current !== 'web-speech') return;
            setIsListening(true);
            setError(null);
          };

          recognitionRef.current.onend = () => {
            if (engineModeRef.current !== 'web-speech') return;
            setIsListening(false);
            if (shouldListenRef.current && !webSpeechUnavailableRef.current) {
              clearRestartTimer();
              restartTimerRef.current = setTimeout(() => {
                if (
                  !shouldListenRef.current ||
                  webSpeechUnavailableRef.current ||
                  engineModeRef.current !== 'web-speech'
                ) {
                  return;
                }
                try {
                  recognitionRef.current?.start();
                } catch {
                  // Ignora se já estiver iniciando
                }
              }, 200);
            }
          };
        }
      } else {
        recognitionRef.current.continuous = continuous;
        recognitionRef.current.lang = language;
      }

      if (!recognitionRef.current) {
        if (isVoskAudioSupported()) {
          webSpeechUnavailableRef.current = true;
          startVoskFallback();
        } else {
          setError('Não foi possível inicializar o reconhecimento de voz neste navegador.');
        }
        return;
      }

      shouldListenRef.current = true;
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'InvalidStateError') {
        shouldListenRef.current = true;
        setIsListening(true);
      } else if (isVoskAudioSupported()) {
        webSpeechUnavailableRef.current = true;
        startVoskFallback();
      } else {
        shouldListenRef.current = false;
        setIsListening(false);
        setError('Erro ao iniciar o microfone.');
      }
    }
  }, [isSupported, continuous, language, clearRestartTimer, startVoskFallback]);

  // Parar a escuta
  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    clearRestartTimer();
    if (engineModeRef.current === 'vosk') {
      stopVoskListening();
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignora erro
    }
    setIsLoadingEngine(false);
    setIsListening(false);
  }, [clearRestartTimer]);

  const toggleListening = useCallback(() => {
    if (isListening || isLoadingEngine || shouldListenRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, isLoadingEngine, startListening, stopListening]);

  // Simular comando de voz (para testes e acessibilidade)
  const simulateVoiceCommand = useCallback(
    (type: VoiceCommandType, customText?: string) => {
      const defaultTexts: Record<VoiceCommandType, string> = {
        NEXT_STEP: 'Próximo passo',
        PREV_STEP: 'Passo anterior',
        REPEAT_STEP: 'Repetir instrução',
        TOGGLE_TIMER: 'Timer',
        START_TIMER: 'Iniciar timer',
        PAUSE_TIMER: 'Pausar timer',
        READ_INGREDIENTS: 'Quais os ingredientes',
        FINISH_RECIPE: 'Concluir receita',
        ASK_AI: 'Chef Nano, como substituo o ovo?',
        ADD_INGREDIENT: 'Adicionar Tomate',
        GENERATE_RECIPE: 'Criar receita com IA',
        HELP: 'Quais os comandos',
        UNKNOWN: 'Comando não reconhecido',
      };

      const text = customText || defaultTexts[type];
      setTranscript(text);
      const match: VoiceCommandMatch = {
        type,
        transcript: text,
        confidence: 0.99,
        rawText: text,
      };

      executeCommand(match);

      setTimeout(() => {
        setTranscript('');
      }, 3000);
    },
    [executeCommand]
  );

  // Síntese de voz com acompanhamento de estado
  const speak = useCallback(
    (text: string, synthOptions?: SpeechSynthesisOptions) => {
      setIsSpeaking(true);
      const success = speakText(text, synthOptions);
      if (success && typeof window !== 'undefined' && window.speechSynthesis) {
        const checkSpeaking = setInterval(() => {
          if (!window.speechSynthesis.speaking) {
            setIsSpeaking(false);
            clearInterval(checkSpeaking);
          }
        }, 200);
      } else {
        setIsSpeaking(false);
      }
      return success;
    },
    []
  );

  const stopSpeaking = useCallback(() => {
    cancelSpeech();
    setIsSpeaking(false);
  }, []);

  // Parar a escuta se `enabled` for explicitamente desativado
  useEffect(() => {
    if (!enabled && (isListening || shouldListenRef.current)) {
      stopListening();
    }
  }, [enabled, isListening, stopListening]);

  // Limpeza apenas ao desmontar o componente
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      clearRestartTimer();
      if (transcriptClearTimerRef.current) {
        clearTimeout(transcriptClearTimerRef.current);
      }
      stopVoskListening();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignora
      }
      cancelSpeech();
    };
  }, [clearRestartTimer]);

  return {
    isSupported,
    isListening,
    isLoadingEngine,
    isSpeaking,
    transcript,
    lastCommand,
    lastCommandTimestamp,
    error,
    startListening,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking,
    simulateVoiceCommand,
  };
}

export default useVoiceControl;
