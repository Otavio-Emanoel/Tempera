/**
 * Tipos de Usuário e Perfil do Tempera Mobile
 * Alinhados com backend/src/modules/auth/auth.schema.ts
 */

import type { UserLgpdConsent, UserSubscriptionData } from './api';

// Permissões/Roles de Usuário
export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

// Nível de Letramento Culinário do Usuário
export enum CulinaryLiteracyLevel {
  BEGINNER = 'BEGINNER',         // Iniciante ("Não sei nem fritar ovo")
  INTERMEDIATE = 'INTERMEDIATE', // Intermediário ("Faço o básico")
  ADVANCED = 'ADVANCED',         // Avançado ("MasterChef caseiro")
}

// Configurações Globais de Acessibilidade
export interface AccessibilitySettings {
  voiceControlEnabled: boolean;
  gestureControlEnabled: boolean;
  highContrastMode: boolean;
  largeFont: boolean;
}

// Interface do Perfil de Usuário alinhada com o Firestore Backend
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  birthDate: string | null; // YYYY-MM-DD
  role: UserRole;
  culinaryLiteracyLevel: CulinaryLiteracyLevel;
  diseases: string[];
  diets: string[];
  dietaryRestrictions: string[]; // ex: ['lactose', 'gluten', 'amendoim']
  textureAversions: string[];    // ex: ['pastoso', 'crocante', 'viscoso']
  preferredCookingTime: string;
  defaultPortions: number;
  favoriteIngredients: string[];
  completedRecipesCount?: number;
  achievements?: string[];
  accessibilitySettings: AccessibilitySettings;
  lgpdConsent?: UserLgpdConsent;
  subscription?: UserSubscriptionData;
  createdAt?: string;
  updatedAt?: string;
}

// DTO para atualização do perfil do usuário
export interface UpdateProfileDTO {
  displayName?: string | null;
  photoURL?: string | null;
  birthDate?: string | null;
  culinaryLiteracyLevel?: CulinaryLiteracyLevel;
  diseases?: string[];
  diets?: string[];
  dietaryRestrictions?: string[];
  textureAversions?: string[];
  preferredCookingTime?: string;
  defaultPortions?: number;
  favoriteIngredients?: string[];
  accessibilitySettings?: Partial<AccessibilitySettings>;
}
