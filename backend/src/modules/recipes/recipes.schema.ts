import { z } from 'zod';
import { CulinaryLiteracyLevel } from '../auth/auth.schema.js';

// Sanitiza strings removendo tags HTML e conteúdo de scripts para prevenir XSS
export function sanitizeText(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]*>?/gm, '')
    .trim();
}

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
  videoUrl?: string; // Vídeo demonstrativo do passo no Storage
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
  imageUrl?: string; // Foto de capa da receita no Storage
  videoUrl?: string; // Vídeo geral ou trailer do prato no Storage
  nutrition?: RecipeNutrition; // Tabela nutricional
  isOfficial: boolean; // True se for receita oficial da equipe Tempera
  authorName: string; // Nome público do autor (ex: 'Tempera Oficial' ou 'Equipe Tempera')
  createdBy: string; // UID do membro da equipe que cadastrou no Firestore (para auditoria)
  createdAt: string;
  updatedAt: string;
}

const ingredientSchema = z.object({
  name: z.string().min(1, 'Nome do ingrediente é obrigatório').transform(sanitizeText),
  quantity: z.string().min(1, 'Quantidade é obrigatória').transform(sanitizeText),
});

const stepSchema = z.object({
  order: z.number().int().nonnegative(),
  instruction: z.string().min(1, 'Instrução do passo é obrigatória').transform(sanitizeText),
  estimatedTimeMinutes: z.number().nonnegative().optional(),
  videoUrl: z.string().url().optional(),
});

export const recipeNutritionSchema = z.object({
  calories: z.string().transform(sanitizeText).optional(),
  carbs: z.string().transform(sanitizeText).optional(),
  protein: z.string().transform(sanitizeText).optional(),
  fat: z.string().transform(sanitizeText).optional(),
  fiber: z.string().transform(sanitizeText).optional(),
});

// Schema de criação de receita
export const createRecipeSchema = z.object({
  title: z.string().min(2, 'Título deve ter no mínimo 2 caracteres').transform(sanitizeText),
  description: z.string().min(1, 'Descrição é obrigatória').transform(sanitizeText),
  ingredients: z.array(ingredientSchema).min(1, 'Adicione ao menos um ingrediente'),
  steps: z.array(stepSchema).min(1, 'Adicione ao menos um passo'),
  tags: z.array(z.string().transform(sanitizeText)).optional().default([]),
  allergens: z.array(z.string().transform(sanitizeText)).optional().default([]),
  textureTags: z.array(z.string().transform(sanitizeText)).optional().default([]),
  difficultyLevel: z.nativeEnum(CulinaryLiteracyLevel).optional().default(CulinaryLiteracyLevel.BEGINNER),
  estimatedTimeMinutes: z.number().int().positive().optional().default(30),
  servings: z.number().int().positive().optional().default(2),
  imageUrl: z.string().url().optional(),
  videoUrl: z.string().url().optional(),
  nutrition: recipeNutritionSchema.optional(),
  isOfficial: z.boolean().optional().default(true),
  authorName: z.string().transform(sanitizeText).optional().default('Tempera Oficial'),
});

export type CreateRecipeDTO = z.input<typeof createRecipeSchema>;

// Schema de atualização de receita (todos os campos opcionais)
export const updateRecipeSchema = createRecipeSchema.partial();

export type UpdateRecipeDTO = z.input<typeof updateRecipeSchema>;

// Schema de query de listagem/busca de receitas
export const listRecipesQuerySchema = z.object({
  search: z.string().optional().transform((s) => (s ? sanitizeText(s) : undefined)),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      return (Array.isArray(value) ? value : value.split(','))
        .map((tag) => sanitizeText(tag))
        .filter(Boolean);
    }),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  cursor: z.string().optional(),
});

export type ListRecipesQueryDTO = z.input<typeof listRecipesQuerySchema>;

// Query para navegação sequencial de passos (voz/gestos)
export const nextStepQuerySchema = z.object({
  currentStep: z.coerce.number().int().min(-1).optional().default(-1),
});

export type NextStepQueryDTO = z.input<typeof nextStepQuerySchema>;
