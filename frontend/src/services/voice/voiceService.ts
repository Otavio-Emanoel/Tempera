import type {
  VoiceCommandMatch,
  VoiceCommandType,
  SpeechSynthesisOptions,
} from './types';

// Tipagem global para navegadores que usam prefixo webkit
export type SpeechRecognitionInstance = EventTarget & {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: { error: string }) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: {
    resultIndex: number;
    results: {
      length: number;
      [index: number]: {
        isFinal: boolean;
        [subIndex: number]: {
          transcript: string;
          confidence: number;
        };
      };
    };
  }) => void) | null;
};

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

/**
 * Normaliza um texto para facilitar o match de comandos em português:
 * remove acentos, converte para minúsculas e remove pontuações.
 */
export function normalizeVoiceText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?[\]"']/g, '')
    .trim();
}

/**
 * Analisa a transcrição e identifica qual comando de voz foi dito.
 */
export function parseVoiceCommand(rawText: string, confidence: number = 0.95): VoiceCommandMatch {
  const norm = normalizeVoiceText(rawText);

  // 1. Consultar Chef Nano / IA Culinária (alta especificidade)
  if (
    /\b(chef nano|chef|nano|pergunta para ia|pergunta pra ia|perguntar ia|ajuda do chef|dica do chef|como substituo|posso trocar|substituir|substituicao|pergunta)\b/i.test(norm)
  ) {
    const cleanedQuery = rawText
      .replace(/^(chef nano|chef|nano|pergunta pra ia|pergunta para ia|perguntar ia|dica do chef|pergunta)[,:]?\s*/i, '')
      .trim();
    return {
      type: 'ASK_AI',
      transcript: rawText,
      confidence,
      rawText,
      query: cleanedQuery || rawText,
    };
  }

  // 2. Próximo Passo
  if (
    /\b(proximo|avancar|avanca|avancar passo|proximo passo|seguir|adiante|passo seguinte|continua|continuar|passo)\b/i.test(norm) &&
    !/\b(anterior|voltar)\b/i.test(norm)
  ) {
    return { type: 'NEXT_STEP', transcript: rawText, confidence, rawText };
  }

  // 3. Passo Anterior
  if (
    /\b(anterior|voltar|volta|retornar|passo anterior|recuar|atras)\b/i.test(norm)
  ) {
    return { type: 'PREV_STEP', transcript: rawText, confidence, rawText };
  }

  // 4. Repetir Instrução
  if (
    /\b(repetir|repete|ler de novo|falar de novo|o que e pra fazer|repita|ler instrucao|leia)\b/i.test(norm)
  ) {
    return { type: 'REPEAT_STEP', transcript: rawText, confidence, rawText };
  }

  // 5. Timer: Iniciar / Pausar / Alternar
  if (/\b(iniciar timer|comecar timer|play timer|iniciar cronometro|comecar cronometro)\b/i.test(norm)) {
    return { type: 'START_TIMER', transcript: rawText, confidence, rawText };
  }
  if (/\b(pausar timer|parar timer|stop timer|pausar cronometro|parar cronometro)\b/i.test(norm)) {
    return { type: 'PAUSE_TIMER', transcript: rawText, confidence, rawText };
  }
  if (/\b(timer|cronometro|cronometro agora|tempo)\b/i.test(norm)) {
    return { type: 'TOGGLE_TIMER', transcript: rawText, confidence, rawText };
  }

  // 6. Ingredientes
  if (/\b(ingredientes|quais ingredientes|ingrediente|o que preciso|itens)\b/i.test(norm)) {
    return { type: 'READ_INGREDIENTS', transcript: rawText, confidence, rawText };
  }

  // 7. Concluir / Finalizar
  if (/\b(finalizar|concluir|terminei|acabei|pronto|finalizar receita|concluir receita)\b/i.test(norm)) {
    return { type: 'FINISH_RECIPE', transcript: rawText, confidence, rawText };
  }

  // 8. Adicionar Ingrediente por Voz (Geladeira Inteligente / Despensa)
  if (
    /\b(adicionar|coloque|colocar|adicione|por ingrediente|bota)\b/i.test(norm) &&
    !/\b(passo|timer)\b/i.test(norm)
  ) {
    const cleanedIng = rawText
      .replace(/^(adicionar ingrediente|adicionar|adicione|coloque|colocar|bota)\s*/i, '')
      .trim();
    return {
      type: 'ADD_INGREDIENT',
      transcript: rawText,
      confidence,
      rawText,
      ingredientPayload: cleanedIng,
    };
  }

  // 9. Gerar / Buscar Receita com IA
  if (
    /\b(buscar receita|encontrar receita|criar receita|gerar receita|gerar com ia|fazer receita|cozinhar com o que tenho|gerar da geladeira)\b/i.test(norm)
  ) {
    return { type: 'GENERATE_RECIPE', transcript: rawText, confidence, rawText };
  }

  // 10. Ajuda / Comandos
  if (/\b(ajuda|comandos|o que posso falar|quais os comandos|socorro|menu)\b/i.test(norm)) {
    return { type: 'HELP', transcript: rawText, confidence, rawText };
  }

  return { type: 'UNKNOWN', transcript: rawText, confidence, rawText };
}

/**
 * Utilitário de Síntese de Voz (Text-to-Speech)
 */
export const speakText = (text: string, options: SpeechSynthesisOptions = {}): boolean => {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang || 'pt-BR';
    utterance.rate = options.rate ?? 1.05;
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;

    const voices = window.speechSynthesis.getVoices();
    const ptVoice = voices.find(
      (v) => v.lang.startsWith('pt') || v.lang.includes('BR')
    );
    if (ptVoice) {
      utterance.voice = ptVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    console.warn('Erro na síntese de voz:', err);
    return false;
  }
};

/**
 * Cancela qualquer fala em andamento.
 */
export const cancelSpeech = (): void => {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};

import { isVoskAudioSupported } from './voskEngine';

/**
 * Verifica se o navegador expõe a Web Speech API nativa (Chrome/Edge/Safari).
 */
export const isWebSpeechApiAvailable = (): boolean => {
  if (typeof window === 'undefined') return false;
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
};

/**
 * Detecta navegadores que bloqueiam os servidores proprietários da Web Speech API (ex.: Brave)
 * ou ambientes sem Web Speech nativa, preferindo o motor local Vosk pt-BR diretamente.
 */
export const shouldPreferLocalVosk = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (!isWebSpeechApiAvailable()) return true;
  const nav = navigator as Navigator & { brave?: unknown };
  return Boolean(nav.brave);
};

/**
 * Verifica se o navegador suporta reconhecimento de voz (Web Speech API ou Vosk via Web Audio).
 */
export const isSpeechRecognitionSupported = (): boolean => {
  if (typeof window === 'undefined') return false;
  return isWebSpeechApiAvailable() || isVoskAudioSupported();
};

/**
 * Cria e configura a instância do SpeechRecognition
 */
export function createSpeechRecognizer(
  onResult: (match: VoiceCommandMatch) => void,
  onTranscript: (text: string, isFinal: boolean) => void,
  onError: (err: string) => void,
  options: { continuous?: boolean; lang?: string } = {}
): SpeechRecognitionInstance | null {
  if (typeof window === 'undefined') return null;

  const SpeechRecognitionClass =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognitionClass) {
    return null;
  }

  try {
    const recognition = new SpeechRecognitionClass();
    recognition.continuous = options.continuous ?? true;
    recognition.interimResults = true;
    recognition.lang = options.lang ?? 'pt-BR';
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      if (typeof window !== 'undefined' && window.speechSynthesis?.speaking) {
        return;
      }

      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalTranscript += item[0].transcript;
        } else {
          interimTranscript += item[0].transcript;
        }
      }

      const activeText = (finalTranscript || interimTranscript).trim();
      if (activeText) {
        onTranscript(activeText, !!finalTranscript);
      }

      if (finalTranscript) {
        const command = parseVoiceCommand(finalTranscript);
        onResult(command);
      }
    };

    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        onError(event.error);
      }
    };

    return recognition;
  } catch (err) {
    console.error('Falha ao inicializar SpeechRecognition:', err);
    return null;
  }
}
