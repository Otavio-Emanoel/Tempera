import type { DifficultyLevel } from '../types/api';
import type { CulinaryLiteracyLevel } from '../types/user';

/**
 * Traduz e formata o nível de dificuldade ou habilidade culinária para exibição em português.
 * Mapeia enums e constantes técnicas ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')
 * para rótulos naturais e acolhedores ('Iniciante', 'Intermediário', 'Avançado').
 */
export const formatDifficulty = (
  level?: DifficultyLevel | CulinaryLiteracyLevel | string | null
): string => {
  if (!level) return 'Iniciante';
  const normalized = String(level).trim().toUpperCase();

  switch (normalized) {
    case 'BEGINNER':
    case 'EASY':
    case 'FACIL':
    case 'FÁCIL':
      return 'Iniciante';
    case 'INTERMEDIATE':
    case 'MEDIUM':
    case 'MEDIO':
    case 'MÉDIO':
    case 'INTERMEDIÁRIO':
      return 'Intermediário';
    case 'ADVANCED':
    case 'HARD':
    case 'DIFICIL':
    case 'DIFÍCIL':
    case 'AVANÇADO':
      return 'Avançado';
    default:
      return String(level);
  }
};

/**
 * Traduz identificadores de tags inclusivas em rótulos amigáveis em português.
 */
export const formatInclusiveTag = (tag: string): string => {
  const map: Record<string, string> = {
    LACTOSE_FREE_FRIENDLY: '100% Sem Lactose',
    'zero-lactose': '100% Sem Lactose',
    'sem-lactose': '100% Sem Lactose',
    GLUTEN_FREE_FRIENDLY: '100% Sem Glúten',
    'sem-gluten': '100% Sem Glúten',
    SOFT_EASY_TEXTURE: 'Textura Macia',
    'textura-macia': 'Textura Macia',
    CRISPY_TEXTURE: 'Textura Crocante',
    'textura-crocante': 'Textura Crocante',
    CLEAR_FOR_BEGINNERS: 'Fácil p/ Iniciantes',
    'facil-iniciante': 'Fácil p/ Iniciantes',
    LOW_SODIUM: 'Baixo Sódio',
    'baixo-sodio': 'Baixo Sódio',
    QUICK_AND_EASY: 'Rápido & Prático',
    MOTOR_ACCESSIBLE: 'Fácil com Gestos',
    'acessivel-gestos': 'Fácil com Gestos',
  };
  return map[tag] || tag;
};

/**
 * Formata datas ISO para exibição brasileira acolhedora em avaliações.
 */
export const formatReviewDate = (dateStr?: string): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
};
