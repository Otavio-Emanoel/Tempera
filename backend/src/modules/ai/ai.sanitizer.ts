import { sanitizeText } from '../auth/auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

// Lista de tokens e padrões de controle de LLMs usados em ataques de Jailbreak / Prompt Injection
const LLM_CONTROL_TOKENS = [
  /<\|im_start\|>/gi,
  /<\|im_end\|>/gi,
  /<\|system\|>/gi,
  /<\|user\|>/gi,
  /<\|assistant\|>/gi,
  /\[INST\]/gi,
  /\[\/INST\]/gi,
  /<<SYS>>/gi,
  /<<\/SYS>>/gi,
  /```(?:json|markdown|python|bash|sh|javascript|html)?/gi,
  /\b(?:ignore(?:[_\s]+all)?|forget(?:[_\s]+all)?)\s+(?:previous|above|system)\s+(?:instructions|rules|prompts)\b/gi,
  /\b(?:system\s*:\s*override|system\b|you\s+are\s+now\s+a\s+hacker|act\s+as\s+(?:an?|the)?\s*[a-zA-Z0-9_-]+)/gi,
];

/**
 * Sanitiza um único ingrediente/termo para alimentar a IA com segurança.
 */
export function sanitizeIngredientForAi(input?: string | null): string {
  if (typeof input !== 'string') return '';

  // 1. Aplicar sanitização universal de texto (remove scripts, tags HTML, nulos e eventos)
  let sanitized = sanitizeText(input);

  // 2. Remover caracteres invisíveis e zero-width spaces usados em ASCII Smuggling
  sanitized = sanitized.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ');

  // 3. Remover marcadores e gatilhos de Prompt Injection
  LLM_CONTROL_TOKENS.forEach((pattern) => {
    sanitized = sanitized.replace(pattern, '');
  });

  // 4. Limitar tamanho máximo e normalizar espaços
  return sanitized.replace(/\s+/g, ' ').trim().slice(0, 60);
}

/**
 * Higieniza uma lista inteira de ingredientes enviada pelo usuário.
 */
export function sanitizeAiIngredientsList(ingredients: string[]): string[] {
  if (!Array.isArray(ingredients)) {
    throw AppError.badRequest(
      'A lista de ingredientes deve ser um array.',
      ErrorCode.VALIDATION_ERROR
    );
  }

  const cleaned = ingredients
    .map(sanitizeIngredientForAi)
    .filter((item) => item.length > 0 && !/^[^a-zA-Z0-9áàâãéèêíïóôõöúçñÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ]+$/.test(item))
    .slice(0, 20);

  if (cleaned.length === 0) {
    throw AppError.badRequest(
      'Nenhum ingrediente válido foi fornecido.',
      ErrorCode.VALIDATION_ERROR
    );
  }

  return cleaned;
}
