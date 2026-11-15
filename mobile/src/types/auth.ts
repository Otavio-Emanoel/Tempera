/**
 * Definições de Tipos para Autenticação, Cadastro e Estado Inicial
 * Alinhadas com backend/src/modules/auth/auth.schema.ts
 */

import { CulinaryLiteracyLevel, UserProfile } from './user';

export interface LoginDTO {
  email: string;
  password: string;
}

export interface GoogleAuthDTO {
  idToken?: string;
  accessToken?: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  lgpdConsent?: {
    termsAccepted: boolean;
    privacyAccepted: boolean;
    sensitiveHealthDataConsent?: boolean;
    aiPersonalizationConsent?: boolean;
    termsVersion?: string;
  };
}

export interface LgpdConsentRegistrationDTO {
  privacyPolicyAccepted: boolean;
  termsOfUseAccepted: boolean;
  sensitiveHealthDataConsent?: boolean;
  aiPersonalizationConsent?: boolean;
  termsVersion?: string;
}

export interface RegisterDTO {
  email: string;
  password: string;
  displayName?: string;
  birthDate?: string;
  culinaryLiteracyLevel?: CulinaryLiteracyLevel;
  diseases?: string[];
  diets?: string[];
  dietaryRestrictions?: string[];
  textureAversions?: string[];
  preferredCookingTime?: string;
  defaultPortions?: number;
  favoriteIngredients?: string[];
  accessibilitySettings?: {
    voiceControlEnabled?: boolean;
    gestureControlEnabled?: boolean;
    highContrastMode?: boolean;
    largeFont?: boolean;
  };
  lgpdConsent?: LgpdConsentRegistrationDTO;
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
