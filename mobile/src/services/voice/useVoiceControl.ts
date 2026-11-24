import { useState, useRef, useCallback, useEffect } from 'react';
import type {
  VoiceCommandType,
  VoiceCommandMatch,
  VoiceBridgeMessage,
  VoiceControlOptions,
  SpeechSynthesisOptions,
} from './types';
import type { VoiceRecognitionBridgeRef } from './VoiceRecognitionBridge';
import { parseVoiceCommand } from './voiceService';
import { sanitizeErrorMessage } from '../../utils/friendlyError';

export function useVoiceControl(options: VoiceControlOptions = {}) {
  const {
    enabled = true,
    onCommand,
    onNextStep,
    onPrevStep,
    onRepeatStep,
    onToggleTimer,
    onStartTimer,
    onPauseTimer,
    onReadIngredients,
    onFinishRecipe,
    onAskChefNano,
    onHelp,
    onTranscriptChange,
    onError,
  } = options;

  const [isReady, setIsReady] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isTranscriptFinal, setIsTranscriptFinal] = useState(false);
  const [transcriptSeq, setTranscriptSeq] = useState(0);
  const [lastCommand, setLastCommand] = useState<VoiceCommandMatch | null>(null);
  const [lastCommandTimestamp, setLastCommandTimestamp] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const bridgeRef = useRef<VoiceRecognitionBridgeRef>(null);
  const lastActionTimeRef = useRef<number>(0);
  const transcriptClearTimerRef = useRef<any>(null);
  const COOLDOWN_MS = 1000;

  const executeCommand = useCallback(
    (commandType: VoiceCommandType, rawText: string, confidence: number = 0.95) => {
      if (!enabled) return;

      const now = Date.now();
      if (now - lastActionTimeRef.current < COOLDOWN_MS && commandType !== 'HELP') {
        return;
      }
      lastActionTimeRef.current = now;

      const match: VoiceCommandMatch = {
        type: commandType,
        transcript: rawText,
        confidence,
        rawText,
      };

      setLastCommand(match);
      setLastCommandTimestamp(now);
      onCommand?.(match);

      switch (commandType) {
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
        case 'ASK_CHEF_NANO':
          onAskChefNano?.(rawText);
          break;
        case 'HELP':
          onHelp?.();
          break;
        default:
          break;
      }
    },
    [
      enabled,
      onCommand,
      onNextStep,
      onPrevStep,
      onRepeatStep,
      onToggleTimer,
      onStartTimer,
      onPauseTimer,
      onReadIngredients,
      onFinishRecipe,
      onAskChefNano,
      onHelp,
    ]
  );

  const handleBridgeMessage = useCallback(
    (msg: VoiceBridgeMessage) => {
      switch (msg.type) {
        case 'VOICE_READY':
          setIsReady(true);
          setError(null);
          if (enabled && msg.supported !== false) {
            bridgeRef.current?.startListening();
            setIsListening(true);
          }
          break;
        case 'VOICE_LISTENING_STATE':
          setIsListening(msg.isListening);
          break;
        case 'VOICE_SPEAKING_STATE':
          setIsSpeaking(msg.isSpeaking);
          break;
        case 'VOICE_PROCESSING':
          setIsProcessing(msg.isProcessing);
          break;
        case 'VOICE_TRANSCRIPT':
          if (transcriptClearTimerRef.current) {
            clearTimeout(transcriptClearTimerRef.current);
            transcriptClearTimerRef.current = null;
          }
          setTranscript(msg.text);
          setIsTranscriptFinal(Boolean(msg.isFinal));
          setTranscriptSeq((s) => s + 1);
          onTranscriptChange?.(msg.text, msg.isFinal);
          if (msg.isFinal) {
            transcriptClearTimerRef.current = setTimeout(() => {
              setTranscript('');
              setIsTranscriptFinal(false);
            }, 3500);
          }
          break;
        case 'VOICE_COMMAND':
          executeCommand(msg.command, msg.transcript, msg.confidence);
          break;
        case 'VOICE_ERROR': {
          const safeError = sanitizeErrorMessage(
            msg.error,
            'Não foi possível usar o controle de voz agora.'
          );
          setError(safeError);
          onError?.(safeError);
          setTimeout(() => setError(null), 4500);
          break;
        }
      }
    },
    [enabled, executeCommand, onTranscriptChange, onError]
  );

  const startListening = useCallback(() => {
    bridgeRef.current?.startListening();
    setIsListening(true);
  }, []);

  const stopListening = useCallback(() => {
    bridgeRef.current?.stopListening();
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const speak = useCallback((text: string, options: SpeechSynthesisOptions = {}) => {
    bridgeRef.current?.speakText(text, options.rate, options.pitch);
    setIsSpeaking(true);
  }, []);

  const stopSpeaking = useCallback(() => {
    bridgeRef.current?.stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const simulateVoiceCommand = useCallback(
    (commandType: VoiceCommandType, customText?: string) => {
      const defaultTexts: Record<VoiceCommandType, string> = {
        NEXT_STEP: 'Próximo passo',
        PREV_STEP: 'Passo anterior',
        REPEAT_STEP: 'Repetir instrução',
        TOGGLE_TIMER: 'Timer',
        START_TIMER: 'Iniciar timer',
        PAUSE_TIMER: 'Pausar timer',
        READ_INGREDIENTS: 'Quais os ingredientes',
        FINISH_RECIPE: 'Concluir receita',
        ASK_CHEF_NANO: 'Ei Chef Nano',
        HELP: 'Quais os comandos',
        UNKNOWN: 'Comando não reconhecido',
      };

      const text = customText || defaultTexts[commandType];
      setTranscript(text);
      bridgeRef.current?.simulateVoiceCommand(commandType, text);
      executeCommand(commandType, text, 0.99);

      setTimeout(() => setTranscript(''), 3000);
    },
    [executeCommand]
  );

  // Sincroniza a escuta automaticamente quando enabled mudar
  useEffect(() => {
    if (enabled) {
      const timer = setTimeout(() => {
        startListening();
      }, 300);
      return () => clearTimeout(timer);
    } else {
      stopListening();
    }
  }, [enabled, startListening, stopListening]);

  // Limpeza de ciclo de vida ao desmontar (desliga microfone e áudio)
  useEffect(() => {
    return () => {
      bridgeRef.current?.stopListening();
      bridgeRef.current?.stopSpeaking();
    };
  }, []);

  return {
    isReady,
    isListening,
    isSpeaking,
    isProcessing,
    transcript,
    isTranscriptFinal,
    transcriptSeq,
    lastCommand,
    lastCommandTimestamp,
    error,
    bridgeRef,
    handleBridgeMessage,
    startListening,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking,
    simulateVoiceCommand,
  };
}

export default useVoiceControl;
