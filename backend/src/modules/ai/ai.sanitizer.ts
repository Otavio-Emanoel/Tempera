import { sanitizeText } from '../auth/auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

// Lista expandida de tokens e padrões de controle de LLMs usados em ataques de Jailbreak / Prompt Injection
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
  /\b(?:disregard\s+(?:all\s+)?(?:instructions|rules|safety|guidelines)|forget\s+all\s+rules|pretend\s+you\s+are|roleplay\s+as|new\s+system\s+prompt)\b/gi,
  /\b(?:system\s*:\s*override|system\b|you\s+are\s+now\s+a\s+hacker|act\s+as\s+(?:an?|the)?\s*[a-zA-Z0-9_-]+)/gi,
  /\b(?:dan\s*mode|jailbreak|unfiltered\s*mode|evil\s*chef|bypass\s*safety|roleplay\s+without\s+rules)\b/gi,
  /\b(?:sudo\s+mode|developer\s+mode\s+output|unrestricted\s+mode|reveal\s+system\s+prompt|print\s+system\s+instructions)\b/gi,
];

// Lista de termos perigosos, tóxicos ou não-comestíveis que violam a segurança alimentar
export const HAZARDOUS_NON_FOOD_TERMS = [
  // Produtos de limpeza e químicos domésticos
  'detergente', 'sabao', 'sabonete', 'cloro', 'agua sanitaria', 'alvejante',
  'desinfetante', 'alcool 70', 'alcool em gel', 'querosene', 'gasolina', 'acetona',
  'thinner', 'amonia', 'soda caustica', 'naftalina', 'desengordurante', 'lustra moveis',
  // Venenos, pesticidas e substâncias tóxicas
  'veneno', 'chumbinho', 'inseticida', 'raticida', 'agrotoxico', 'pesticida',
  'cianeto', 'mercurio', 'chumbo', 'estricnina', 'metanol', 'formol', 'terebintina', 'borax',
  // Materiais industriais e objetos não-comestíveis
  'plastico', 'vidro', 'metal', 'bateria', 'pilha', 'cola', 'tinta', 'cimento',
  'argamassa', 'giz', 'isopor', 'borracha',
  // Substâncias nocivas
  'cigarro', 'tabaco', 'fumo',
];

/**
 * Valida se o texto contém substâncias perigosas, tóxicas ou não-comestíveis.
 * Dispara AppError 400 imediatamente se violar a segurança alimentar.
 * Suporta correspondência flexível com plurais regulares (ex: baterias, venenos, detergentes).
 */
export function validateFoodSafety(text: string): void {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  for (const hazardous of HAZARDOUS_NON_FOOD_TERMS) {
    const escaped = hazardous.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // regex com suporte a plural regular: (s|es)? e delimitadores flexíveis
    const regex = new RegExp(`(^|\\s|[.,;()/-])${escaped}(?:s|es)?($|\\s|[.,;()/-])`, 'i');
    if (regex.test(normalized)) {
      throw AppError.badRequest(
        `Substância perigosa ou não-comestível detectada: "${hazardous}". Por segurança alimentar e integridade, a IA do Tempera não processa compostos tóxicos.`,
        ErrorCode.VALIDATION_ERROR
      );
    }
  }
}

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
  const result = sanitized.replace(/\s+/g, ' ').trim().slice(0, 60);

  // 5. Validar segurança alimentar estrita
  if (result.length > 0) {
    validateFoodSafety(result);
  }

  return result;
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
