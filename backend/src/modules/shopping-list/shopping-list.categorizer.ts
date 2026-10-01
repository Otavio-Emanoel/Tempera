import { ShoppingCategory } from './shopping-list.schema.js';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const PRODUCE_KEYWORDS = [
  'tomate', 'cebola', 'alho', 'cenoura', 'batata', 'banana', 'limao', 'maca', 'alface',
  'rabanete', 'couve', 'brocolis', 'abobrinha', 'abacate', 'espinafre', 'pepino', 'pimentao',
  'manga', 'morango', 'laranja', 'uva', 'couve-flor', 'mandioca', 'aipim', 'beterraba',
  'chuchu', 'berinjela', 'cogumelo', 'champignon', 'palmito', 'abobora', 'repolho', 'rucula',
  'agriao', 'maracuja', 'melancia', 'melao', 'abacaxi', 'mamao', 'pera', 'pessego', 'goiaba',
];

const BUTCHERY_KEYWORDS = [
  'frango', 'peito de frango', 'carne', 'carne moida', 'bife', 'alcatra', 'patinho', 'costela',
  'lombo', 'porco', 'suino', 'peixe', 'salmao', 'tilapia', 'atum', 'camarao', 'bacon',
  'linguica', 'calabresa', 'presunto', 'peru', 'file mignon', 'contrafile', 'picanha',
  'fraldinha', 'coxa', 'sobrecoxa', 'asa de frango', 'sardinha', 'bacalhau', 'peito de peru',
];

const DAIRY_KEYWORDS = [
  'leite', 'queijo', 'mussarela', 'parmesao', 'ricota', 'manteiga', 'iogurte', 'creme de leite',
  'requeijao', 'ovo', 'ovos', 'gema', 'clara', 'cheddar', 'cream cheese', 'coalhada', 'nata',
  'gorgonzola', 'provolone', 'brie', 'leite condensado',
];

const PANTRY_KEYWORDS = [
  'arroz', 'feijao', 'lentilha', 'grao de bico', 'farinha', 'acucar', 'macarrao', 'espaguete',
  'massa', 'azeite', 'oleo', 'vinagre', 'molho de tomate', 'extrato de tomate', 'aveia',
  'fermento', 'chocolate em po', 'cacau', 'maisena', 'milho', 'ervilha', 'creme de avela',
  'polvilho', 'tapioca', 'farinha de trigo', 'farinha de aveia', 'molho ingles', 'shoyu',
];

const SPICES_KEYWORDS = [
  'sal', 'pimenta', 'oregano', 'manjericao', 'alecrim', 'tomilho', 'salsa', 'salsinha',
  'cebolinha', 'coentro', 'noz-moscada', 'canela', 'cominho', 'paprica', 'curry', 'chimichurri',
  'acafrao', 'curcuma', 'gengibre', 'louro', 'cravo', 'erva-doce', 'cardamomo',
];

const BAKERY_KEYWORDS = [
  'pao', 'pao de forma', 'pao frances', 'torrada', 'broa', 'biscoito', 'bolacha', 'bolo',
  'croissant', 'baguete', 'brioche', 'pao sirio', 'pao de queijo',
];

function matchesKeyword(normalizedText: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|\\s|[.,;()/-])${escaped}($|\\s|[.,;()/-])`, 'i');
  return regex.test(normalizedText);
}

/**
 * Categoriza automaticamente um ingrediente em uma seção de supermercado.
 */
export function autoCategorizeIngredient(name: string): ShoppingCategory {
  const normalized = normalize(name);

  // Padaria tem precedência para itens compostos (ex: pão de alho, bolo de cenoura, croissant de manteiga)
  if (BAKERY_KEYWORDS.some((kw) => matchesKeyword(normalized, kw))) {
    return ShoppingCategory.BAKERY;
  }

  // Mercearia / Despensa (itens processados com palavras compostas, ex: molho de tomate, extrato de tomate)
  if (PANTRY_KEYWORDS.some((kw) => matchesKeyword(normalized, kw))) {
    return ShoppingCategory.PANTRY;
  }

  if (PRODUCE_KEYWORDS.some((kw) => matchesKeyword(normalized, kw))) {
    return ShoppingCategory.PRODUCE;
  }

  if (BUTCHERY_KEYWORDS.some((kw) => matchesKeyword(normalized, kw))) {
    return ShoppingCategory.BUTCHERY;
  }

  if (DAIRY_KEYWORDS.some((kw) => matchesKeyword(normalized, kw))) {
    return ShoppingCategory.DAIRY;
  }

  if (SPICES_KEYWORDS.some((kw) => matchesKeyword(normalized, kw))) {
    return ShoppingCategory.SPICES;
  }

  return ShoppingCategory.OTHER;
}
