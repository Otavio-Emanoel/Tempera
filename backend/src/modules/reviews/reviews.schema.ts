import { z } from 'zod';
import { sanitizeText } from '../auth/auth.schema.js';

// Tags inclusivas de acessibilidade culinária e sensorial
export enum InclusiveFeedbackTag {
  CLEAR_FOR_BEGINNERS = 'CLEAR_FOR_BEGINNERS',       // Instruções muito claras para iniciantes 📖
  SOFT_EASY_TEXTURE = 'SOFT_EASY_TEXTURE',           // Textura suave e fácil de mastigar 🥄
  CRISPY_TEXTURE = 'CRISPY_TEXTURE',                 // Textura crocante e marcante ✨
  LACTOSE_FREE_FRIENDLY = 'LACTOSE_FREE_FRIENDLY',   // Fácil de adaptar sem lactose 🥛
  GLUTEN_FREE_FRIENDLY = 'GLUTEN_FREE_FRIENDLY',     // Excelente opção sem glúten 🌾
  LOW_SODIUM = 'LOW_SODIUM',                         // Baixo teor de sal / Amigo do coração 🫀
  MOTOR_ACCESSIBLE = 'MOTOR_ACCESSIBLE',             // Fácil preparo motor / Poucos cortes com faca ✂️
  QUICK_AND_EASY = 'QUICK_AND_EASY',                 // Rápido e prático para o dia a dia ⚡
}

export const INCLUSIVE_TAG_LABELS: Record<InclusiveFeedbackTag, string> = {
  [InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS]: 'Instruções muito claras para iniciantes 📖',
  [InclusiveFeedbackTag.SOFT_EASY_TEXTURE]: 'Textura suave e fácil de mastigar 🥄',
  [InclusiveFeedbackTag.CRISPY_TEXTURE]: 'Textura crocante e marcante ✨',
  [InclusiveFeedbackTag.LACTOSE_FREE_FRIENDLY]: 'Fácil de adaptar sem lactose 🥛',
  [InclusiveFeedbackTag.GLUTEN_FREE_FRIENDLY]: 'Excelente opção sem glúten 🌾',
  [InclusiveFeedbackTag.LOW_SODIUM]: 'Baixo teor de sal / Amigo do coração 🫀',
  [InclusiveFeedbackTag.MOTOR_ACCESSIBLE]: 'Fácil preparo motor / Poucos cortes com faca ✂️',
  [InclusiveFeedbackTag.QUICK_AND_EASY]: 'Rápido e prático para o dia a dia ⚡',
};

// Interface da avaliação no Firestore (`recipes/{recipeId}/reviews/{uid}`)
export interface RecipeReview {
  id: string; // UID do usuário
  recipeId: string;
  userId: string;
  userDisplayName: string;
  userPhotoURL: string | null;
  rating: number; // 1 a 5 estrelas
  comment: string | null;
  inclusiveTags: InclusiveFeedbackTag[];
  photoUrl: string | null; // Foto do prato preparado pelo usuário
  createdAt: string;
  updatedAt: string;
}

// Resumo e estatísticas de avaliações da receita
export interface RecipeReviewsSummary {
  recipeId: string;
  averageRating: number;
  totalReviews: number;
  starsBreakdown: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  topInclusiveTags: Array<{
    tag: InclusiveFeedbackTag;
    label: string;
    count: number;
  }>;
  reviews: RecipeReview[];
}

export const normalizeInclusiveTag = (tag: string): InclusiveFeedbackTag => {
  const map: Record<string, InclusiveFeedbackTag> = {
    'zero-lactose': InclusiveFeedbackTag.LACTOSE_FREE_FRIENDLY,
    'sem-lactose': InclusiveFeedbackTag.LACTOSE_FREE_FRIENDLY,
    'sem-gluten': InclusiveFeedbackTag.GLUTEN_FREE_FRIENDLY,
    'textura-macia': InclusiveFeedbackTag.SOFT_EASY_TEXTURE,
    'textura-crocante': InclusiveFeedbackTag.CRISPY_TEXTURE,
    'facil-iniciante': InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS,
    'baixo-sodio': InclusiveFeedbackTag.LOW_SODIUM,
    'acessivel-gestos': InclusiveFeedbackTag.MOTOR_ACCESSIBLE,
  };
  return map[tag] || (tag as InclusiveFeedbackTag);
};

// Schema de criação/edição de avaliação
export const createReviewSchema = z.object({
  rating: z.coerce.number().min(1, 'Nota mínima é 1 estrela').max(5, 'Nota máxima é 5 estrelas'),
  comment: z.string().max(500, 'Comentário deve ter no máximo 500 caracteres').transform(sanitizeText).optional(),
  inclusiveTags: z
    .array(z.string().transform(normalizeInclusiveTag).pipe(z.nativeEnum(InclusiveFeedbackTag)))
    .max(8)
    .optional()
    .default([]),
  photoUrl: z.string().url('URL da foto inválida').optional(),
});

export type CreateReviewDTO = {
  rating: number;
  comment?: string;
  inclusiveTags?: (InclusiveFeedbackTag | string)[];
  photoUrl?: string;
};

export const updateReviewSchema = createReviewSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Informe pelo menos um campo para atualizar a avaliação.' }
);

export type UpdateReviewDTO = {
  rating?: number;
  comment?: string;
  inclusiveTags?: (InclusiveFeedbackTag | string)[];
  photoUrl?: string;
};

// Schema de listagem de avaliações
export const listReviewsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type ListReviewsQueryDTO = z.input<typeof listReviewsQuerySchema>;
