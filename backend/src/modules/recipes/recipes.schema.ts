import { z } from 'zod';
import { CulinaryLiteracyLevel } from '../auth/auth.schema.js';

// Ingrediente de uma receita
export interface RecipeIngredient {
  name: string;
  quantity: string;
}

// Passo estruturado de uma receita (base para navegação por voz/gestos)
export interface RecipeStep {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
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
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const ingredientSchema = z.object({
  name: z.string().min(1, 'Nome do ingrediente é obrigatório'),
  quantity: z.string().min(1, 'Quantidade é obrigatória'),
});

const stepSchema = z.object({
  order: z.number().int().nonnegative(),
  instruction: z.string().min(1, 'Instrução do passo é obrigatória'),
  estimatedTimeMinutes: z.number().nonnegative().optional(),
});

// Schema de criação de receita
export const createRecipeSchema = z.object({
  title: z.string().min(2, 'Título deve ter no mínimo 2 caracteres'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  ingredients: z.array(ingredientSchema).min(1, 'Adicione ao menos um ingrediente'),
  steps: z.array(stepSchema).min(1, 'Adicione ao menos um passo'),
  tags: z.array(z.string()).optional().default([]),
  allergens: z.array(z.string()).optional().default([]),
  textureTags: z.array(z.string()).optional().default([]),
  difficultyLevel: z.nativeEnum(CulinaryLiteracyLevel).default(CulinaryLiteracyLevel.BEGINNER),
});

export type CreateRecipeDTO = z.infer<typeof createRecipeSchema>;

// Schema de atualização de receita (todos os campos opcionais)
export const updateRecipeSchema = createRecipeSchema.partial();

export type UpdateRecipeDTO = z.infer<typeof updateRecipeSchema>;

// Schema de query de listagem/busca de receitas
export const listRecipesQuerySchema = z.object({
  search: z.string().optional(),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      return Array.isArray(value) ? value : value.split(',').map((tag) => tag.trim()).filter(Boolean);
    }),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  cursor: z.string().optional(),
});

export type ListRecipesQueryDTO = z.infer<typeof listRecipesQuerySchema>;

// Query para navegação sequencial de passos (voz/gestos)
export const nextStepQuerySchema = z.object({
  currentStep: z.coerce.number().int().nonnegative().optional().default(-1),
});

export type NextStepQueryDTO = z.infer<typeof nextStepQuerySchema>;
