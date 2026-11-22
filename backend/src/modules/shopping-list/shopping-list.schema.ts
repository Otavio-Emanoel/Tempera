import { z } from 'zod';
import { sanitizeText } from '../auth/auth.schema.js';

// Categorias de supermercado para organização da lista de compras
export enum ShoppingCategory {
  PRODUCE = 'produce',   // Hortifrúti (Frutas, Legumes, Verduras)
  BUTCHERY = 'butchery', // Açougue / Peixaria / Proteínas
  DAIRY = 'dairy',       // Laticínios e Ovos
  PANTRY = 'pantry',     // Despensa (Grãos, Massas, Óleos, Conservas)
  SPICES = 'spices',     // Temperos, Ervas e Condimentos
  BAKERY = 'bakery',     // Padaria e Pães
  OTHER = 'other',       // Outros itens
}

// Interface do item da lista de compras persistido no Firestore
export interface ShoppingListItem {
  id: string;
  name: string;
  quantity: string;
  category: ShoppingCategory;
  checked: boolean;
  sourceRecipeId?: string | null;
  sourceRecipeTitle?: string | null;
  createdAt: string;
  updatedAt: string;
}

// Resumo agrupado retornado para o app
export interface ShoppingListSummary {
  totalItems: number;
  checkedItems: number;
  pendingItems: number;
  items: ShoppingListItem[];
  groupedByCategory: Record<ShoppingCategory, ShoppingListItem[]>;
}

// Schema de criação manual de um item
export const createShoppingItemSchema = z.object({
  name: z.string().min(1, 'Nome do item é obrigatório').max(100, 'Nome muito longo').transform(sanitizeText),
  quantity: z.string().min(1, 'Quantidade é obrigatória').max(50, 'Quantidade muito longa').transform(sanitizeText),
  category: z.nativeEnum(ShoppingCategory).optional(),
});

export type CreateShoppingItemDTO = z.input<typeof createShoppingItemSchema>;

// Schema para adicionar ingredientes de uma receita inteira
export const addRecipeToShoppingListSchema = z.object({
  recipeId: z.string().min(1, 'ID da receita é obrigatório'),
  recipeTitle: z.string().max(120).transform(sanitizeText).optional(),
  selectedIngredients: z.array(z.string().transform(sanitizeText)).optional(), // Se não enviado, adiciona todos
  ingredients: z
    .array(
      z.object({
        name: z.string().min(1).max(100).transform(sanitizeText),
        quantity: z.string().min(1).max(50).transform(sanitizeText),
      })
    )
    .max(50)
    .optional(),
});

export type AddRecipeToShoppingListDTO = z.input<typeof addRecipeToShoppingListSchema>;

// Schema de atualização de um item da lista
export const updateShoppingItemSchema = z.object({
  name: z.string().min(1).max(100).transform(sanitizeText).optional(),
  quantity: z.string().min(1).max(50).transform(sanitizeText).optional(),
  category: z.nativeEnum(ShoppingCategory).optional(),
  checked: z.boolean().optional(),
});

export type UpdateShoppingItemDTO = z.input<typeof updateShoppingItemSchema>;
