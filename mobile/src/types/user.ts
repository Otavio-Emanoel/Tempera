/**
 * Tipos de Usuário e Perfil do Tempera Mobile
 * Alinhados com backend/src/modules/auth/auth.schema.ts
 */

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
  dietaryRestrictions: string[]; // ex: ['lactose', 'gluten', 'amendoim']
  textureAversions: string[];    // ex: ['pastoso', 'crocante', 'viscoso']
  accessibilitySettings: AccessibilitySettings;
  createdAt?: string;
  updatedAt?: string;
}

// DTO para atualização do perfil do usuário
export interface UpdateProfileDTO {
  displayName?: string;
  photoURL?: string | null;
  birthDate?: string | null;
  culinaryLiteracyLevel?: CulinaryLiteracyLevel;
  dietaryRestrictions?: string[];
  textureAversions?: string[];
  accessibilitySettings?: Partial<AccessibilitySettings>;
}
