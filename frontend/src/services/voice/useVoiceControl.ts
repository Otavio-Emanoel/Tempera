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
  speakText,
  cancelSpeech,
  parseVoiceCommand,
  type SpeechRecognitionInstance,
} from './voiceService';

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
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [lastCommand, setLastCommand] = useState<VoiceCommandMatch | null>(null);
  const [lastCommandTimestamp, setLastCommandTimestamp] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Tipagem interna do speech recognizer
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldListenRef = useRef<boolean>(false);

  useEffect(() => {
    setIsSupported(isSpeechRecognitionSupported());
  }, []);

  const executeCommand = useCallback(
    (command: VoiceCommandMatch) => {
      setLastCommand(command);
      setLastCommandTimestamp(Date.now());
      onCommand?.(command);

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
        // Limpar a transcrição após um breve intervalo para manter a interface limpa
        setTimeout(() => {
          setTranscript('');
        }, 3000);
      }
    },
    [onTranscriptChange]
  );

  const handleError = useCallback(
    (err: string) => {
      setError(err);
      onError?.(err);
    },
    [onError]
  );

  // Iniciar a escuta
  const startListening = useCallback(() => {
    if (!isSupported) {
      setError('Reconhecimento de voz não suportado neste navegador.');
      return;
    }

    try {
      if (!recognitionRef.current) {
        recognitionRef.current = createSpeechRecognizer(
          handleResult,
          handleTranscript,
          handleError,
          { continuous, lang: language }
        );

        if (recognitionRef.current) {
          recognitionRef.current.onstart = () => {
            setIsListening(true);
            setError(null);
          };

          recognitionRef.current.onend = () => {
            setIsListening(false);
            // Se continuous estiver ativo e o usuário não cancelou, reiniciar
            if (shouldListenRef.current) {
              try {
                recognitionRef.current?.start();
              } catch {
                // Ignore erros de reinicialização imediata
              }
            }
          };
        }
      }

      shouldListenRef.current = true;
      recognitionRef.current?.start();
      setIsListening(true);
      setError(null);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name !== 'InvalidStateError') {
        setError('Erro ao iniciar microfone.');
      }
    }
  }, [isSupported, continuous, language, handleResult, handleTranscript, handleError]);

  // Parar a escuta
  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignora erro
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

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

  // Inicialização / Desativação baseada na prop `enabled`
  useEffect(() => {
    if (enabled && isSupported) {
      // Pode iniciar a escuta automaticamente se desejado ou sob comando
    } else if (!enabled && isListening) {
      stopListening();
    }

    return () => {
      shouldListenRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignora
      }
      cancelSpeech();
    };
  }, [enabled, isSupported, isListening, stopListening]);

  return {
    isSupported,
    isListening,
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
