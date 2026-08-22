import { z } from 'zod';

// Sanitiza strings removendo tags HTML e scripts para prevenir XSS
export function sanitizeText(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]*>?/gm, '')
    .trim();
}

// Permissões/Roles de Usuário
export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

// Nível de Letramento Culinário do Usuário
export enum CulinaryLiteracyLevel {
  BEGINNER = 'BEGINNER',           // Iniciante (precisa de instruções ultra simplificadas e detalhadas)
  INTERMEDIATE = 'INTERMEDIATE',   // Intermediário (conhece técnicas básicas)
  ADVANCED = 'ADVANCED',           // Avançado (domina termos técnicos e processos complexos)
}

// Interface do perfil de usuário armazenado no Firestore (coleção 'users')
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  birthDate: string | null; // Data de nascimento no formato YYYY-MM-DD ou ISO
  role: UserRole; // Papel de acesso do usuário no sistema (USER ou ADMIN)
  culinaryLiteracyLevel: CulinaryLiteracyLevel; // Nível de letramento culinário
  diseases: string[]; // Doenças crônicas/condições (ex: ['diabetes', 'hipertensao', 'celiaco'])
  diets: string[]; // Dietas específicas (ex: ['vegano', 'vegetariano', 'low-carb', 'cetogenica'])
  dietaryRestrictions: string[]; // Alergias e intolerâncias alimentares (ex: ['lactose', 'gluten', 'amendoim'])
  textureAversions: string[];    // Aversões sensoriais a texturas (ex: ['pastoso', 'crocante', 'viscoso', 'fibroso'])
  preferredCookingTime?: string; // Tempo médio desejado (ex: '15min', '30min', '60min', 'any')
  defaultPortions?: number; // Número de porções padrão (ex: 2)
  favoriteIngredients: string[]; // Ingredientes favoritos (ex: ['frango', 'massas', 'cogumelos'])
  completedRecipesCount: number; // Quantidade de receitas concluídas
  achievements: string[]; // IDs das conquistas/troféus desbloqueados
  accessibilitySettings: {
    voiceControlEnabled: boolean;
    gestureControlEnabled: boolean;
    highContrastMode: boolean;
    largeFont: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

// Regex básico para validar formato YYYY-MM-DD ou ISO de data
const dateStringRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/;

// Schema de atualização de perfil do usuário via API
export const updateProfileSchema = z.object({
  displayName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').transform(sanitizeText).optional(),
  photoURL: z.string().url('URL da foto inválida').nullable().optional(),
  birthDate: z.string().regex(dateStringRegex, 'Data de nascimento inválida (use o formato YYYY-MM-DD)').nullable().optional(),
  culinaryLiteracyLevel: z.nativeEnum(CulinaryLiteracyLevel).optional(),
  diseases: z.array(z.string().transform(sanitizeText)).optional(),
  diets: z.array(z.string().transform(sanitizeText)).optional(),
  dietaryRestrictions: z.array(z.string().transform(sanitizeText)).optional(),
  textureAversions: z.array(z.string().transform(sanitizeText)).optional(),
  preferredCookingTime: z.string().transform(sanitizeText).optional(),
  defaultPortions: z.number().int().positive().optional(),
  favoriteIngredients: z.array(z.string().transform(sanitizeText)).optional(),
  accessibilitySettings: z.object({
    voiceControlEnabled: z.boolean().optional(),
    gestureControlEnabled: z.boolean().optional(),
    highContrastMode: z.boolean().optional(),
    largeFont: z.boolean().optional(),
  }).optional(),
});

export type UpdateProfileDTO = z.input<typeof updateProfileSchema>;

// Schema de Cadastro de Usuário
export const registerSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
  displayName: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres').transform(sanitizeText).optional(),
  birthDate: z.string().regex(dateStringRegex, 'Data de nascimento inválida (use o formato YYYY-MM-DD)').optional(),
  culinaryLiteracyLevel: z.nativeEnum(CulinaryLiteracyLevel).optional().default(CulinaryLiteracyLevel.BEGINNER),
  diseases: z.array(z.string().transform(sanitizeText)).optional().default([]),
  diets: z.array(z.string().transform(sanitizeText)).optional().default([]),
  dietaryRestrictions: z.array(z.string().transform(sanitizeText)).optional().default([]),
  textureAversions: z.array(z.string().transform(sanitizeText)).optional().default([]),
  preferredCookingTime: z.string().transform(sanitizeText).optional().default('30min'),
  defaultPortions: z.number().int().positive().optional().default(2),
  favoriteIngredients: z.array(z.string().transform(sanitizeText)).optional().default([]),
  accessibilitySettings: z.object({
    voiceControlEnabled: z.boolean().optional(),
    gestureControlEnabled: z.boolean().optional(),
    highContrastMode: z.boolean().optional(),
    largeFont: z.boolean().optional(),
  }).optional(),
});

export type RegisterDTO = z.input<typeof registerSchema>;

// Schema de Login com E-mail e Senha
export const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'A senha é obrigatória'),
});

export type LoginDTO = z.input<typeof loginSchema>;
