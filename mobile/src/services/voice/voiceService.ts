import type { VoiceCommandMatch, VoiceCommandType } from './types';

/**
 * Normaliza um texto para facilitar o match de comandos em português brasileiro:
 * remove acentos, converte para minúsculas, remove tokens [unk] e pontuações.
 */
export function normalizeVoiceText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\[unk\]/g, '')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Analisa a transcrição e identifica qual comando de voz foi dito.
 * @param rawText Texto reconhecido
 * @param confidence Nível de confiança (0.0 a 1.0)
 * @param isFinal Indica se o resultado é final (true) ou parcial (false)
 */
export function parseVoiceCommand(
  rawText: string,
  confidence: number = 0.95,
  isFinal: boolean = true
): VoiceCommandMatch {
  const norm = normalizeVoiceText(rawText);
  if (!norm) {
    return { type: 'UNKNOWN', transcript: rawText, confidence, rawText };
  }

  // 1. Passo Anterior (avaliado antes de Próximo Passo para evitar falso positivo na palavra "passo")
  if (
    /\b(anterior|voltar|volta|retornar|passo anterior|voltar passo|recuar|atras|tras)\b/i.test(norm)
  ) {
    return { type: 'PREV_STEP', transcript: rawText, confidence, rawText };
  }

  // 2. Repetir Instrução (avaliado antes de Próximo Passo para capturar "repetir passo")
  if (
    /\b(repetir|repete|repita|ler de novo|falar de novo|o que e pra fazer|ler instrucao|repetir instrucao|repetir passo|instrucao|leia|novamente|ouvir passo)\b/i.test(norm)
  ) {
    return { type: 'REPEAT_STEP', transcript: rawText, confidence, rawText };
  }

  // 3. Timer: Iniciar / Pausar / Alternar
  if (
    /\b(iniciar timer|comecar timer|play timer|iniciar cronometro|comecar cronometro|iniciar tempo|comecar tempo|ligar timer|ligar cronometro|iniciar time|comecar time|iniciar|comecar|ligar)\b/i.test(norm)
  ) {
    return { type: 'START_TIMER', transcript: rawText, confidence, rawText };
  }
  if (
    /\b(pausar timer|parar timer|stop timer|pausar cronometro|parar cronometro|pausar tempo|parar tempo|pausar time|parar time|pausar|parar|pausa|desligar)\b/i.test(norm)
  ) {
    return { type: 'PAUSE_TIMER', transcript: rawText, confidence, rawText };
  }
  if (/\b(timer|cronometro|cronometro agora|tempo|relogio|time)\b/i.test(norm)) {
    return { type: 'TOGGLE_TIMER', transcript: rawText, confidence, rawText };
  }

  // 4. Wake-word / Substituição com Chef Nano (avaliado antes de Ingredientes para capturar "trocar ingrediente")
  if (
    /\b(ei chef|oi chef|ola chef|ei chefe|oi chefe|ola chefe|chef nano|chefe nano|ei nano|oi nano|chef|chefe|trocar ingrediente|substituir ingrediente|trocar ingredientes|substituir ingredientes|quero trocar|posso trocar|trocar|substituir)\b/i.test(
      norm
    )
  ) {
    return { type: 'ASK_CHEF_NANO', transcript: rawText, confidence, rawText };
  }

  // 5. Ingredientes
  if (
    /\b(ingredientes|quais ingredientes|quais os ingredientes|ler ingredientes|ingrediente|o que preciso|itens|lista)\b/i.test(norm)
  ) {
    return { type: 'READ_INGREDIENTS', transcript: rawText, confidence, rawText };
  }

  // 5. Concluir / Finalizar
  if (
    /\b(finalizar|concluir|terminei|acabei|pronto|finalizar receita|concluir receita|receita)\b/i.test(norm)
  ) {
    return { type: 'FINISH_RECIPE', transcript: rawText, confidence, rawText };
  }

  // 6. Ajuda / Comandos
  if (/\b(ajuda|comandos|o que posso falar|quais os comandos|socorro|menu)\b/i.test(norm)) {
    return { type: 'HELP', transcript: rawText, confidence, rawText };
  }

  // 7. Próximo Passo
  // Se for apenas a palavra isolada "passo" em resultado parcial, aguarda o restante da fala (ex: "passo anterior")
  if (norm === 'passo' && !isFinal) {
    return { type: 'UNKNOWN', transcript: rawText, confidence, rawText };
  }
  if (
    /\b(proximo|proxima|avancar|avanca|avancar passo|proximo passo|proxima etapa|seguir|adiante|passo seguinte|continua|continuar|frente|passo)\b/i.test(norm)
  ) {
    return { type: 'NEXT_STEP', transcript: rawText, confidence, rawText };
  }

  return { type: 'UNKNOWN', transcript: rawText, confidence, rawText };
}
