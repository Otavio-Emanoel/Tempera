import type { VoiceCommandMatch, VoiceCommandType } from './types';

/**
 * Normaliza um texto para facilitar o match de comandos em português brasileiro:
 * remove acentos, converte para minúsculas e remove pontuações.
 */
export function normalizeVoiceText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
    .trim();
}

/**
 * Analisa a transcrição e identifica qual comando de voz foi dito.
 */
export function parseVoiceCommand(rawText: string, confidence: number = 0.95): VoiceCommandMatch {
  const norm = normalizeVoiceText(rawText);

  // 1. Próximo Passo
  if (
    /\b(proximo|avancar|avanca|avancar passo|proximo passo|seguir|adiante|passo seguinte|continua|continuar|passo)\b/i.test(norm) &&
    !/\b(anterior|voltar)\b/i.test(norm)
  ) {
    return { type: 'NEXT_STEP', transcript: rawText, confidence, rawText };
  }

  // 2. Passo Anterior
  if (
    /\b(anterior|voltar|volta|retornar|passo anterior|recuar|atras)\b/i.test(norm)
  ) {
    return { type: 'PREV_STEP', transcript: rawText, confidence, rawText };
  }

  // 3. Repetir Instrução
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

  // 7. Ajuda / Comandos
  if (/\b(ajuda|comandos|o que posso falar|quais os comandos|socorro|menu)\b/i.test(norm)) {
    return { type: 'HELP', transcript: rawText, confidence, rawText };
  }

  return { type: 'UNKNOWN', transcript: rawText, confidence, rawText };
}
