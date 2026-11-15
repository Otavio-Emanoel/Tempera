function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const INVARIABLE_WORDS = new Set([
  'brocolis',
  'paris',
  'couscous',
  'cuscuz',
  'humus',
  'mais',
  'menos',
  'tres',
  'dois',
  'seis',
  'lapis',
  'onibus',
  'gratis',
  'salsichao',
  'camarao',
  'feijao',
  'macarrao',
  'melao',
  'limao',
  'pao',
  'mamao',
  'requeijao',
  'manjericao',
  'acafrao',
  'gergelim',
  'amendoim',
  'atum',
]);

const CONNECTORS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'em',
  'com',
  'sem',
  'para',
  'ao',
  'a',
  'o',
]);

function singularizePtWord(word: string): string {
  if (word.length < 4 || CONNECTORS.has(word) || INVARIABLE_WORDS.has(word)) {
    return word;
  }

  if (word.endsWith('oes')) return `${word.slice(0, -3)}ao`;
  if (word.endsWith('aes')) return `${word.slice(0, -3)}ao`;
  if (word.endsWith('ns')) return `${word.slice(0, -2)}m`;
  if (word.length >= 5 && word.endsWith('ais')) return `${word.slice(0, -3)}al`;
  if (word.length >= 5 && word.endsWith('eis')) return `${word.slice(0, -3)}el`;
  if (word.length >= 5 && word.endsWith('res')) return word.slice(0, -2);
  if (word.length >= 5 && word.endsWith('zes')) return word.slice(0, -2);

  if (/[aeiou]s$/.test(word) && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }

  return word;
}

/**
 * Normaliza o nome de um ingrediente/item para comparação canônica:
 * ignora maiúsculas, acentos, pontuação e variações comuns de plural/singular em português.
 */
export function normalizeShoppingItemKey(rawName: string): string {
  const cleaned = stripAccents(rawName || '')
    .toLowerCase()
    .replace(/[-_.,/()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .filter(Boolean)
    .map(singularizePtWord)
    .join(' ');
}

interface ParsedQuantity {
  val: number;
  canonicalUnit: string;
  displayUnit: string;
}

function normalizeUnitAlias(rawUnit: string): { canonical: string; display: string } {
  const cleaned = stripAccents(rawUnit || '').toLowerCase().trim();
  const singleToken = cleaned.replace(/\.$/, '');

  if (!singleToken || singleToken === 'un' || singleToken === 'unid' || singleToken === 'unidade' || singleToken === 'unidades' || singleToken === 'x') {
    return { canonical: 'un', display: 'un' };
  }
  if (singleToken === 'g' || singleToken === 'gr' || singleToken === 'grama' || singleToken === 'gramas') {
    return { canonical: 'g', display: 'g' };
  }
  if (singleToken === 'kg' || singleToken === 'quilo' || singleToken === 'quilos' || singleToken === 'kilo' || singleToken === 'kilos') {
    return { canonical: 'kg', display: 'kg' };
  }
  if (singleToken === 'ml' || singleToken === 'mililitro' || singleToken === 'mililitros') {
    return { canonical: 'ml', display: 'ml' };
  }
  if (singleToken === 'l' || singleToken === 'lt' || singleToken === 'litro' || singleToken === 'litros') {
    return { canonical: 'l', display: 'L' };
  }

  const canonicalCustom = singleToken
    .split(/\s+/)
    .map(singularizePtWord)
    .join(' ');

  return { canonical: canonicalCustom, display: rawUnit.trim() };
}

function parseQuantity(str: string): ParsedQuantity | null {
  const normalized = (str || '').trim().replace(',', '.');
  const match = normalized.match(/^([\d.]+)\s*(.*)$/);
  if (!match) return null;

  const val = parseFloat(match[1]);
  if (!Number.isFinite(val)) return null;

  const { canonical, display } = normalizeUnitAlias(match[2] || '');
  return { val, canonicalUnit: canonical, displayUnit: display };
}

function formatNumber(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Soma ou combina duas quantidades de forma inteligente (ex: "2 un" + "3" -> "5 un",
 * "500g" + "1 kg" -> "1.5 kg", "1 pacote" + "2 pacotes" -> "3 pacotes").
 */
export function sumOrCombineQuantities(q1: string, q2: string): string {
  const norm1 = (q1 || '').trim();
  const norm2 = (q2 || '').trim();

  if (!norm1) return norm2 || '1 un';
  if (!norm2) return norm1 || '1 un';

  const p1 = parseQuantity(norm1);
  const p2 = parseQuantity(norm2);

  if (p1 && p2) {
    if ((p1.canonicalUnit === 'kg' && p2.canonicalUnit === 'g') || (p1.canonicalUnit === 'g' && p2.canonicalUnit === 'kg') || (p1.canonicalUnit === 'g' && p2.canonicalUnit === 'g')) {
      const g1 = p1.canonicalUnit === 'kg' ? p1.val * 1000 : p1.val;
      const g2 = p2.canonicalUnit === 'kg' ? p2.val * 1000 : p2.val;
      const totalG = g1 + g2;
      if (totalG >= 1000) {
        return `${formatNumber(totalG / 1000)} kg`;
      }
      return `${formatNumber(totalG)}g`;
    }

    if ((p1.canonicalUnit === 'l' && p2.canonicalUnit === 'ml') || (p1.canonicalUnit === 'ml' && p2.canonicalUnit === 'l') || (p1.canonicalUnit === 'ml' && p2.canonicalUnit === 'ml')) {
      const ml1 = p1.canonicalUnit === 'l' ? p1.val * 1000 : p1.val;
      const ml2 = p2.canonicalUnit === 'l' ? p2.val * 1000 : p2.val;
      const totalMl = ml1 + ml2;
      if (totalMl >= 1000) {
        return `${formatNumber(totalMl / 1000)} L`;
      }
      return `${formatNumber(totalMl)}ml`;
    }

    if (p1.canonicalUnit === p2.canonicalUnit) {
      const sum = Math.round((p1.val + p2.val) * 100) / 100;
      const preferredUnit =
        p2.displayUnit.length >= p1.displayUnit.length && p2.displayUnit
          ? p2.displayUnit
          : p1.displayUnit || 'un';
      return `${formatNumber(sum)} ${preferredUnit}`.trim();
    }
  }

  if (stripAccents(norm1).toLowerCase() === stripAccents(norm2).toLowerCase()) {
    return norm1;
  }

  return `${norm1} + ${norm2}`;
}
