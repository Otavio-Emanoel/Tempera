import { z } from 'zod';
import { CulinaryLiteracyLevel, sanitizeText } from '../auth/auth.schema.js';

export { sanitizeText };

// Informações nutricionais estimadas da receita
export interface RecipeNutrition {
  calories?: string; // ex: '310 kcal'
  carbs?: string;    // ex: '28g'
  protein?: string;  // ex: '18g'
  fat?: string;      // ex: '10g'
  fiber?: string;    // ex: '5g'
}

// Ingrediente de uma receita
export interface RecipeIngredient {
  name: string;
  quantity: string;
}

// Passo estruturado de uma receita (base para navegação por voz/gestos e vídeo)
export interface RecipeStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
  videoUrl?: string | null; // Vídeo demonstrativo do passo no Storage
}

// Documento de receita armazenado no Firestore (coleção 'recipes')
export interface Recipe {
  id: string;
  title: string;
  titleLower: string; // Normalizado (minúsculo, sem acento) para busca por prefixo
  description: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  tags: string[]; // ex: ['vegano', 'sobremesa', 'rapido']
  allergens: string[]; // ex: ['lactose', 'gluten', 'amendoim']
  textureTags: string[]; // ex: ['crocante', 'pastoso', 'viscoso']
  difficultyLevel: CulinaryLiteracyLevel;
  estimatedTimeMinutes?: number; // Tempo total estimado em minutos
  servings?: number; // Rendimento de porções
  imageUrl?: string | null; // Foto de capa da receita no Storage
  images?: string[]; // Galeria com fotos adicionais da receita (preparo, ingredientes, empratamento)
  videoUrl?: string | null; // Vídeo geral ou trailer do prato no Storage
  videos?: string[]; // Vídeos adicionais do prato
  nutrition?: RecipeNutrition; // Tabela nutricional
  averageRating?: number; // Média de avaliação da comunidade de 1.0 a 5.0 estrelas
  totalReviews?: number; // Quantidade total de avaliações recebidas
  inclusiveHighlights?: string[]; // Destaques inclusivos mais votados
  isOfficial: boolean; // True se for receita oficial da equipe Tempera
  authorName: string; // Nome público do autor (ex: 'Tempera Oficial' ou 'Equipe Tempera')
  createdBy: string; // UID do membro da equipe que cadastrou no Firestore (para auditoria)
  createdAt: string;
  updatedAt: string;
}

export interface ForYouRecipeItem extends Recipe {
  matchScore: number;
  recommendationReason: string;
}

const ingredientSchema = z.object({
  name: z.string().min(1, 'Nome do ingrediente é obrigatório').max(100, 'Nome muito longo').transform(sanitizeText),
  quantity: z.string().min(1, 'Quantidade é obrigatória').max(50, 'Quantidade muito longa').transform(sanitizeText),
});

const stepSchema = z.object({
  order: z.number().int().nonnegative().max(100),
  instruction: z.string().min(1, 'Instrução do passo é obrigatória').max(1000, 'Instrução muito longa').transform(sanitizeText),
  estimatedTimeMinutes: z.number().nonnegative().max(720).optional(),
  videoUrl: z.string().url().nullable().optional(),
});

export const recipeNutritionSchema = z.object({
  calories: z.string().max(30).transform(sanitizeText).optional(),
  carbs: z.string().max(30).transform(sanitizeText).optional(),
  protein: z.string().max(30).transform(sanitizeText).optional(),
  fat: z.string().max(30).transform(sanitizeText).optional(),
  fiber: z.string().max(30).transform(sanitizeText).optional(),
});

// Schema base de criação de receita (ZodObject preservado para gerar updateRecipeSchema.partial())
const baseCreateRecipeSchema = z.object({
  title: z.string().min(2, 'Título deve ter no mínimo 2 caracteres').max(100, 'Título muito longo').transform(sanitizeText),
  description: z.string().min(1, 'Descrição é obrigatória').max(2000, 'Descrição muito longa').transform(sanitizeText),
  ingredients: z.array(ingredientSchema).min(1, 'Adicione ao menos um ingrediente').max(50, 'Máximo 50 ingredientes'),
  steps: z.array(stepSchema).min(1, 'Adicione ao menos um passo').max(50, 'Máximo 50 passos'),
  tags: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  allergens: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  textureTags: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  difficultyLevel: z.nativeEnum(CulinaryLiteracyLevel).optional().default(CulinaryLiteracyLevel.BEGINNER),
  estimatedTimeMinutes: z.number().int().positive().max(720).optional().default(30),
  servings: z.number().int().positive().max(100).optional().default(2),
  imageUrl: z.string().url().nullable().optional(),
  images: z.array(z.string().url()).max(10).optional().default([]),
  videoUrl: z.string().url().nullable().optional(),
  videos: z.array(z.string().url()).max(5).optional().default([]),
  nutrition: recipeNutritionSchema.optional(),
  isOfficial: z.boolean().optional().default(false),
  authorName: z.string().max(100).transform(sanitizeText).optional(),
});

function hasAtLeastOneMedia(data: {
  imageUrl?: string | null;
  images?: string[];
  videoUrl?: string | null;
  videos?: string[];
  steps?: Array<{ videoUrl?: string | null }>;
}): boolean {
  const hasCover = Boolean(data.imageUrl && data.imageUrl.trim());
  const hasGallery = Array.isArray(data.images) && data.images.some((url) => Boolean(url?.trim()));
  const hasMainVideo = Boolean(data.videoUrl && data.videoUrl.trim());
  const hasExtraVideos = Array.isArray(data.videos) && data.videos.some((url) => Boolean(url?.trim()));
  const hasStepVideos =
    Array.isArray(data.steps) && data.steps.some((step) => Boolean(step.videoUrl && step.videoUrl.trim()));
  return hasCover || hasGallery || hasMainVideo || hasExtraVideos || hasStepVideos;
}

export const createRecipeSchema = baseCreateRecipeSchema.refine(hasAtLeastOneMedia, {
  message: 'Adicione ao menos uma imagem ou vídeo da receita para publicar.',
  path: ['imageUrl'],
});

export type CreateRecipeDTO = z.input<typeof createRecipeSchema>;

// Schema de atualização de receita (todos os campos opcionais)
export const updateRecipeSchema = baseCreateRecipeSchema.partial();

export type UpdateRecipeDTO = z.input<typeof updateRecipeSchema>;

// Schema de query de listagem/busca de receitas
export const listRecipesQuerySchema = z.object({
  search: z.string().max(50, 'Termo de busca muito longo').optional().transform((s) => (s ? sanitizeText(s) : undefined)),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      return (Array.isArray(value) ? value : value.split(','))
        .map((tag) => sanitizeText(tag))
        .filter(Boolean)
        .slice(0, 10);
    }),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  cursor: z.string().max(100).optional(),
});

export type ListRecipesQueryDTO = z.input<typeof listRecipesQuerySchema>;

// Schema de query para o algoritmo ForYou (Para Você)
export const forYouQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(50).optional().default(20),
  clientHour: z.coerce.number().int().min(0).max(23).optional(),
});

export type ForYouQueryDTO = z.input<typeof forYouQuerySchema>;

// Query para navegação sequencial de passos (voz/gestos)
export const nextStepQuerySchema = z.object({
  currentStep: z.coerce.number().int().min(-1).max(100).optional().default(-1),
});

export type NextStepQueryDTO = z.input<typeof nextStepQuerySchema>;

// Busca de receitas no banco por ingredientes disponíveis (Geladeira / Despensa)
export const matchRecipesByIngredientsSchema = z.object({
  ingredients: z
    .array(z.string().min(1, 'Ingrediente inválido').max(60, 'Nome de ingrediente muito longo').transform(sanitizeText))
    .min(1, 'Informe pelo menos 1 ingrediente disponível')
    .max(20, 'Máximo de 20 ingredientes por busca'),
  limit: z.coerce.number().int().positive().max(30).optional().default(10),
});

export type MatchRecipesByIngredientsDTO = z.input<typeof matchRecipesByIngredientsSchema>;
