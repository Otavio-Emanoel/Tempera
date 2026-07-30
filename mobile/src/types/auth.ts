/**
 * Definições de Tipos para Autenticação, Cadastro e Estado Inicial
 * Alinhadas com backend/src/modules/auth/auth.schema.ts
 */

import { CulinaryLiteracyLevel, UserProfile } from './user';

export interface LoginDTO {
  email: string;
  password: string;
}

export interface RegisterDTO {
  email: string;
  password: string;
  displayName?: string;
  birthDate?: string;
  culinaryLiteracyLevel?: CulinaryLiteracyLevel;
  dietaryRestrictions?: string[];
  textureAversions?: string[];
  accessibilitySettings?: {
    voiceControlEnabled?: boolean;
    gestureControlEnabled?: boolean;
    highContrastMode?: boolean;
    largeFont?: boolean;
  };
}

export interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isGuest: boolean;
  isLoading: boolean;
  error: string | null;
}

export type AuthStatus = 'loading' | 'unauthenticated' | 'triage_required' | 'authenticated';

export interface SplashState {
  isReady: boolean;
  statusMessage: string;
  version: string;
}
