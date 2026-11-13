import { z } from 'zod';
import { sanitizeText } from '../auth/auth.schema.js';

// Interface do registro histórico de uma receita preparada pelo usuário
export interface CookingHistoryItem {
  id: string;
  recipeId: string;
  recipeTitle: string;
  recipeImageUrl?: string | null;
  cookedImageUrl?: string | null; // Foto real tirada pelo usuário
  notes?: string | null; // Comentários ou adaptações pessoais feitas
  timeSpentMinutes?: number | null;
  usedHandsFree?: boolean; // Se utilizou comandos de voz ou gestos no preparo
  tags: string[];
  cookedAt: string; // Timestamp ISO
  createdAt: string;
}

// Resumo e estatísticas pessoais do usuário
export interface CookingHistoryStats {
  totalCooked: number;
  cookedThisMonth: number;
  topTags: Array<{ tag: string; count: number }>;
  recentPhotos: Array<{ id: string; recipeTitle: string; photoUrl: string; cookedAt: string }>;
}

// Schema de registro de receita preparada
export const recordCookingHistorySchema = z.object({
  recipeId: z.string().min(1, 'ID da receita é obrigatório'),
  cookedImageUrl: z.string().url('URL da foto inválida').optional(),
  notes: z.string().max(500, 'Notas devem ter no máximo 500 caracteres').transform(sanitizeText).optional(),
  timeSpentMinutes: z.number().int().positive().max(720).optional(),
  usedHandsFree: z.boolean().optional().default(false),
});

export type RecordCookingHistoryDTO = z.input<typeof recordCookingHistorySchema>;

// Schema de listagem do histórico
export const listHistoryQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  cursor: z.string().optional(),
});

export type ListHistoryQueryDTO = z.input<typeof listHistoryQuerySchema>;
