import { z } from 'zod';
import type { UserSubscriptionData } from '../payments/payment.interface.js';

export const CURRENT_TERMS_VERSION = '1.0.0';

// Sanitiza strings removendo tags HTML, scripts, manipuladores de eventos e caracteres de controle (Prevenção de XSS, ReDoS e Injeções)
export function sanitizeText(value: string): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\0/g, '') // Remove caracteres nulos
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F]/g, '') // Remove caracteres de controle ASCII perigosos
    .replace(/<script[\s\S]*?<\/script>/gi, '') // Remove blocos de script completos
    .replace(/<style[\s\S]*?<\/style>/gi, '') // Remove blocos de estilo completos
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '') // Remove iframes
    .replace(/<[^>]+>/g, '') // Remove todas as tags HTML restantes
    .replace(/(?:javascript|vbscript|data\s*:\s*text\/html):/gi, '') // Remove esquemas de URI perigosos
    .replace(/\bon\w+\s*=/gi, '') // Remove manipuladores de evento HTML (ex: onerror=, onclick=)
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

// Consentimento LGPD (Lei nº 13.709/2018) para tratamento de dados e dados sensíveis de saúde
export const lgpdConsentInputSchema = z.object({
  termsAccepted: z.boolean().default(true),
  privacyAccepted: z.boolean().default(true),
  sensitiveHealthDataConsent: z.boolean().default(true),
  aiPersonalizationConsent: z.boolean().default(true),
  termsVersion: z.string().trim().min(1).max(20).default(CURRENT_TERMS_VERSION),
});

export type LgpdConsentInput = z.input<typeof lgpdConsentInputSchema>;

export const lgpdConsentRecordSchema = z.object({
  termsAccepted: z.boolean().default(true),
  privacyAccepted: z.boolean().default(true),
  sensitiveHealthDataConsent: z.boolean().default(true),
  aiPersonalizationConsent: z.boolean().default(true),
  termsVersion: z.string().default(CURRENT_TERMS_VERSION),
  acceptedAt: z.string(),
  updatedAt: z.string(),
  revokedAt: z.string().nullable().optional(),
});

export type LgpdConsentRecord = z.infer<typeof lgpdConsentRecordSchema>;

export const updateLgpdConsentSchema = z.object({
  sensitiveHealthDataConsent: z.boolean().optional(),
  aiPersonalizationConsent: z.boolean().optional(),
  termsVersion: z.string().trim().min(1).max(20).optional(),
});

export type UpdateLgpdConsentInput = z.input<typeof updateLgpdConsentSchema>;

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
  points?: number; // Pontuação acumulada de gamificação (XP)
  achievements: string[]; // IDs das conquistas/troféus desbloqueados
  accessibilitySettings: {
    voiceControlEnabled: boolean;
    gestureControlEnabled: boolean;
    highContrastMode: boolean;
    largeFont: boolean;
  };
  subscription?: UserSubscriptionData;
  lgpdConsent?: LgpdConsentRecord;
  createdAt: string;
  updatedAt: string;
}

// Regex básico para validar formato YYYY-MM-DD ou ISO de data
const dateStringRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/;

// Schema de atualização de perfil do usuário via API
export const updateProfileSchema = z.object({
  displayName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(60, 'Nome muito longo').transform(sanitizeText).optional(),
  photoURL: z.union([
    z.string().url('URL da foto inválida'),
    z.string().regex(/^\/avatars\/nano\/[a-z0-9-]+\.png$/i, 'URL da foto inválida'),
  ]).nullable().optional(),
  birthDate: z.string().regex(dateStringRegex, 'Data de nascimento inválida (use o formato YYYY-MM-DD)').nullable().optional(),
  culinaryLiteracyLevel: z.nativeEnum(CulinaryLiteracyLevel).optional(),
  diseases: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional(),
  diets: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional(),
  dietaryRestrictions: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional(),
  textureAversions: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional(),
  preferredCookingTime: z.string().max(30).transform(sanitizeText).optional(),
  defaultPortions: z.number().int().positive().max(100).optional(),
  favoriteIngredients: z.array(z.string().max(50).transform(sanitizeText)).max(30).optional(),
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
  email: z.string().email('E-mail inválido').max(100),
  password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres').max(128, 'Senha muito longa'),
  displayName: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres').max(60).transform(sanitizeText).optional(),
  birthDate: z.string().regex(dateStringRegex, 'Data de nascimento inválida (use o formato YYYY-MM-DD)').optional(),
  culinaryLiteracyLevel: z.nativeEnum(CulinaryLiteracyLevel).optional().default(CulinaryLiteracyLevel.BEGINNER),
  diseases: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  diets: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  dietaryRestrictions: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  textureAversions: z.array(z.string().max(50).transform(sanitizeText)).max(20).optional().default([]),
  preferredCookingTime: z.string().max(30).transform(sanitizeText).optional().default('30min'),
  defaultPortions: z.number().int().positive().max(100).optional().default(2),
  favoriteIngredients: z.array(z.string().max(50).transform(sanitizeText)).max(30).optional().default([]),
  accessibilitySettings: z.object({
    voiceControlEnabled: z.boolean().optional(),
    gestureControlEnabled: z.boolean().optional(),
    highContrastMode: z.boolean().optional(),
    largeFont: z.boolean().optional(),
  }).optional(),
  lgpdConsent: lgpdConsentInputSchema.optional(),
});

export type RegisterDTO = z.input<typeof registerSchema>;

// Schema de Login com E-mail e Senha
export const loginSchema = z.object({
  email: z.string().email('E-mail inválido').max(100),
  password: z.string().min(1, 'A senha é obrigatória').max(128),
});

export type LoginDTO = z.input<typeof loginSchema>;

// Schema de Autenticação com Google (OAuth Authorization Code, Firebase idToken, Google idToken/accessToken ou Emulador Local)
export const googleAuthSchema = z.object({
  oauthCompletionToken: z.string().min(10, 'oauthCompletionToken inválido').optional(),
  firebaseIdToken: z.string().min(10, 'firebaseIdToken inválido').optional(),
  refreshToken: z.string().optional(),
  idToken: z.string().min(10, 'idToken do Google inválido').optional(),
  accessToken: z.string().min(10, 'accessToken do Google inválido').optional(),
  email: z.string().email('E-mail inválido').max(100).optional(),
  displayName: z.string().min(1).max(60).transform(sanitizeText).optional(),
  photoURL: z.string().url('URL da foto inválida').optional(),
  lgpdConsent: lgpdConsentInputSchema.optional(),
});

export type GoogleAuthDTO = z.input<typeof googleAuthSchema>;
