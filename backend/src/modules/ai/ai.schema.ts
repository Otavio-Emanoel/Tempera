import { z } from 'zod';
import { sanitizeText } from '../auth/auth.schema.js';

// Schema de requisição da Geladeira Inteligente (com limites de segurança anti-flooding)
export const generateFromFridgeSchema = z.object({
  ingredients: z
    .array(z.string().min(1).max(60, 'Nome de ingrediente muito longo').transform(sanitizeText))
    .min(1, 'Informe pelo menos um ingrediente disponível na sua geladeira ou despensa')
    .max(20, 'Máximo de 20 ingredientes por receita'),
  mealType: z.string().max(60).transform(sanitizeText).optional().default('refeição rápida'),
  maxTimeMinutes: z.number().int().positive().max(720).optional().default(30),
  allowFallback: z.boolean().optional().default(true),
});

export type GenerateFromFridgeDTO = z.input<typeof generateFromFridgeSchema>;

// Schema da receita estruturada retornada pela IA
export const generatedRecipeOutputSchema = z.object({
  title: z.string().describe('Nome apetitoso e claro do prato'),
  description: z.string().describe('Breve resumo do prato e por que ele é perfeito para as restrições do usuário'),
  ingredients: z
    .array(
      z.object({
        name: z.string().describe('Nome do ingrediente'),
        quantity: z.string().describe('Quantidade recomendada para a receita'),
        isFromFridge: z.boolean().describe('True se foi um dos ingredientes fornecidos pelo usuário, false se for básico de despensa como azeite/sal'),
      })
    )
    .max(12),
  steps: z
    .array(
      z.object({
        order: z.number().int().describe('Número sequencial do passo iniciando em 0'),
        instruction: z.string().describe('Instrução clara e detalhada adaptada ao nível do usuário'),
        estimatedTimeMinutes: z.number().int().optional().describe('Tempo estimado deste passo em minutos'),
      })
    )
    .max(6),
  estimatedTimeMinutes: z.number().int().describe('Tempo total de preparo em minutos'),
  difficultyLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  tags: z.array(z.string()).max(5).describe('Tags relevantes ex: sem-gluten, zero-lactose, rapido, vegano'),
  nutrition: z.object({
    calories: z.string().optional().describe('Estimativa de calorias por porção ex: 250 kcal'),
    carbs: z.string().optional().describe('Estimativa de carboidratos ex: 15g'),
    protein: z.string().optional().describe('Estimativa de proteínas ex: 22g'),
    fat: z.string().optional().describe('Estimativa de gorduras ex: 8g'),
    fiber: z.string().optional().describe('Estimativa de fibras ex: 4g'),
  }),
  nanoTip: z.string().describe('Dica amigável, acolhedora e prática dada pelo Mascote Nano com emojis'),
});

export type GeneratedRecipeOutput = z.infer<typeof generatedRecipeOutputSchema>;

// Schema de requisição de substituição de ingredientes
export const substituteIngredientSchema = z.object({
  targetIngredient: z
    .string()
    .min(1, 'O ingrediente a ser substituído é obrigatório')
    .max(200, 'Nome ou pedido muito longo')
    .transform(sanitizeText),
  reason: z.string().max(250).transform(sanitizeText).optional().default('preferência ou alergia'),
  recipeContext: z.string().max(800).transform(sanitizeText).optional().default('receita geral'),
  recipeIngredients: z
    .array(
      z.object({
        name: z.string().max(120).transform(sanitizeText),
        quantity: z.string().max(80).transform(sanitizeText).optional().default(''),
      })
    )
    .max(30)
    .optional(),
  allowFallback: z.boolean().optional().default(true),
});

export type SubstituteIngredientDTO = z.input<typeof substituteIngredientSchema>;

// Schema da resposta estruturada de substituições pela IA
export const substitutionOutputSchema = z.object({
  targetIngredient: z.string(),
  foundInRecipe: z.boolean().optional().default(true),
  spokenSummary: z
    .string()
    .optional()
    .describe('Resumo falado em linguagem natural e direta das opções para o assistente de voz do Chef Nano'),
  options: z.array(
    z.object({
      name: z.string().describe('Nome do ingrediente substituto'),
      ratio: z.string().describe('Proporção de substituição ex: 1:1 ou 1 colher para cada xícara'),
      textureImpact: z.string().describe('Como a textura final será alterada ex: mantém a cremosidade, fica mais crocante'),
      preparationTip: z.string().describe('Dica de como preparar ou incorporar o substituto'),
    })
  ),
  nanoAdvice: z.string().describe('Conselho culinário do Mascote Nano sobre o resultado da receita'),
});

export type SubstitutionOutput = z.infer<typeof substitutionOutputSchema>;

// Schema de requisição de dica rápida do Mascote Nano
export const nanoTipSchema = z.object({
  topic: z.string().min(2, 'Informe o tema ou dúvida culinária').max(100, 'Tema muito longo').transform(sanitizeText),
});

export type NanoTipDTO = z.input<typeof nanoTipSchema>;

// Schema da resposta de dica rápida da IA
export const nanoTipOutputSchema = z.object({
  topic: z.string(),
  tip: z.string().describe('Dica prática e simplificada do Mascote Nano'),
  safetyWarning: z.string().optional().describe('Aviso importante de segurança se envolver facas, fogo ou contaminação cruzada'),
});

export type NanoTipOutput = z.infer<typeof nanoTipOutputSchema>;

// Schema de refinamento / customização de receita com IA
export const refineAiRecipeSchema = z.object({
  instruction: z
    .string()
    .min(2, 'Informe a instrução de alteração desejada')
    .max(300, 'Instrução muito longa')
    .transform(sanitizeText),
  allowFallback: z.boolean().optional().default(true),
});

export type RefineAiRecipeDTO = z.input<typeof refineAiRecipeSchema>;

// Interface da receita de IA salva no histórico do usuário
export interface SavedAiRecipe extends GeneratedRecipeOutput {
  id: string;
  promptIngredients?: string[];
  mealType?: string;
  refinements?: Array<{ instruction: string; refinedAt: string }>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

