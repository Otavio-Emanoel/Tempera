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
