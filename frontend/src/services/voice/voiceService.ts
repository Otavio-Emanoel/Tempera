import type {
  VoiceCommandMatch,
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

  // 2. Passo Anterior (avaliado ANTES de Próximo Passo para evitar conflito com "passo anterior" / "volta passo")
  if (
    /\b(anterior|anterio|voltar|volta|volte|retornar|passo anterior|recuar|atras|tras)\b/i.test(norm)
  ) {
    return { type: 'PREV_STEP', transcript: rawText, confidence, rawText };
  }

  // 3. Repetir Instrução (avaliado antes de Próximo Passo para capturar "repetir passo")
  if (
    /\b(repetir|repete|ler de novo|falar de novo|o que e pra fazer|repita|ler instrucao|leia)\b/i.test(norm)
  ) {
    return { type: 'REPEAT_STEP', transcript: rawText, confidence, rawText };
  }

  // 4. Timer: Iniciar / Pausar / Alternar
  if (/\b(iniciar timer|comecar timer|play timer|iniciar cronometro|comecar cronometro)\b/i.test(norm)) {
    return { type: 'START_TIMER', transcript: rawText, confidence, rawText };
  }
  if (/\b(pausar timer|parar timer|stop timer|pausar cronometro|parar cronometro)\b/i.test(norm)) {
    return { type: 'PAUSE_TIMER', transcript: rawText, confidence, rawText };
  }
  if (/\b(timer|cronometro|cronometro agora|tempo)\b/i.test(norm)) {
    return { type: 'TOGGLE_TIMER', transcript: rawText, confidence, rawText };
  }

  // 5. Ingredientes
  if (/\b(ingredientes|quais ingredientes|ingrediente|o que preciso|itens)\b/i.test(norm)) {
    return { type: 'READ_INGREDIENTS', transcript: rawText, confidence, rawText };
  }

  // 6. Concluir / Finalizar
  if (/\b(finalizar|concluir|terminei|acabei|pronto|finalizar receita|concluir receita)\b/i.test(norm)) {
    return { type: 'FINISH_RECIPE', transcript: rawText, confidence, rawText };
  }

  // 7. Adicionar Ingrediente por Voz (Geladeira Inteligente / Despensa)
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

  // 8. Gerar / Buscar Receita com IA
  if (
    /\b(buscar receita|encontrar receita|criar receita|gerar receita|gerar com ia|fazer receita|cozinhar com o que tenho|gerar da geladeira)\b/i.test(norm)
  ) {
    return { type: 'GENERATE_RECIPE', transcript: rawText, confidence, rawText };
  }

  // 9. Ajuda / Comandos
  if (/\b(ajuda|comandos|o que posso falar|quais os comandos|socorro|menu)\b/i.test(norm)) {
    return { type: 'HELP', transcript: rawText, confidence, rawText };
  }

  // 10. Próximo Passo (avaliado após comandos específicos que podem mencionar a palavra "passo")
  if (
    /\b(proximo|proxima|avancar|avanca|avance|avancar passo|proximo passo|proxima etapa|seguir|adiante|passo seguinte|seguinte|continua|continuar|frente|passo)\b/i.test(norm)
  ) {
    return { type: 'NEXT_STEP', transcript: rawText, confidence, rawText };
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

    const consumedLengthByIndex = new Map<number, number>();
    const lastFiredByType = new Map<string, number>();

    const origStart = recognition.start.bind(recognition);
    recognition.start = () => {
      consumedLengthByIndex.clear();
      origStart();
    };

    const canFireCommand = (cmdType: string): boolean => {
      const now = Date.now();
      const prev = lastFiredByType.get(cmdType) ?? 0;
      const cooldownMs = cmdType === 'HELP' ? 400 : 850;
      if (now - prev < cooldownMs) {
        return false;
      }
      lastFiredByType.set(cmdType, now);
      return true;
    };

    recognition.onresult = (event) => {
      const ttsActive = typeof window !== 'undefined' && Boolean(window.speechSynthesis?.speaking);

      let displayTranscript = '';
      let hasFinalSegment = false;

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        const fullSegment = (item[0]?.transcript || '').trimStart();
        const consumedLen = consumedLengthByIndex.get(i) ?? 0;
        const freshDelta = fullSegment.slice(consumedLen).trim();

        if (freshDelta) {
          displayTranscript = displayTranscript ? `${displayTranscript} ${freshDelta}` : freshDelta;
        }
        if (item.isFinal) {
          hasFinalSegment = true;
        }

        if (!freshDelta) continue;

        const normDelta = normalizeVoiceText(freshDelta);
        if (!normDelta) continue;

        const wordCount = normDelta.split(/\s+/).filter(Boolean).length;
        // Durante TTS ativo sem fone, bloqueia frases longas de eco, mantendo comandos curtos imediatos
        if (ttsActive && wordCount > 4) {
          if (item.isFinal) {
            consumedLengthByIndex.set(i, fullSegment.length);
          }
          continue;
        }

        // Se falou apenas "passo" em interim, aguarda 1 instante para distinguir de "passo anterior"
        if (!item.isFinal && normDelta === 'passo') {
          continue;
        }

        const command = parseVoiceCommand(freshDelta);
        // Perguntas livres à IA aguardam finalização da frase para não cortar a dúvida no meio
        if (command.type === 'ASK_AI' && !item.isFinal && wordCount < 3) {
          continue;
        }

        if (command.type !== 'UNKNOWN') {
          consumedLengthByIndex.set(i, fullSegment.length);
          if (canFireCommand(command.type)) {
            onTranscript(freshDelta, true);
            onResult(command);
            return;
          }
        } else if (item.isFinal) {
          consumedLengthByIndex.set(i, fullSegment.length);
        }
      }

      const activeText = displayTranscript.trim();
      if (activeText) {
        onTranscript(activeText, hasFinalSegment);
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
