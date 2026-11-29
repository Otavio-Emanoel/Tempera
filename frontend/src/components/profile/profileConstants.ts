import type { DifficultyLevel, UserProfile } from '../../types/api';
import { readAccessibilityPreferences } from '../../utils/accessibilityPreferences';

export const ALLERGEN_OPTIONS: string[] = [
  'Glúten (Doença Celíaca)',
  'Lactose / Proteína do Leite',
  'Soja',
  'Ovos',
  'Amendoim e Castanhas',
  'Frutos do Mar e Crustáceos',
  'Peixes',
  'Gergelim',
];

export const TEXTURE_AVERSIONS: string[] = [
  'Pastoso / Purê espesso',
  'Viscoso / Gelatinoso',
  'Crocante excessivo',
  'Fibroso / Carnes duras',
  'Arenoso / Farinhento',
  'Oleoso / Gorduroso',
];

export interface ProfileModalConfig {
  isOpen: boolean;
  title?: string;
  message: string;
  buttonText?: string;
  variant?: 'angry' | 'success' | 'info' | 'confused';
  secondaryButtonText?: string;
  onConfirm?: () => void;
}

export interface ProfileFormState {
  displayName: string;
  culinaryLevel: DifficultyLevel;
  selectedRestrictions: string[];
  selectedConditions: string[];
  selectedTextures: string[];
  voiceControl: boolean;
  gestureControl: boolean;
  highContrast: boolean;
  largeFont: boolean;
}

export const INITIAL_PROFILE_MODAL_CONFIG: ProfileModalConfig = {
  isOpen: false,
  message: '',
};

export const INITIAL_PROFILE_FORM_STATE: ProfileFormState = {
  displayName: '',
  culinaryLevel: 'BEGINNER',
  selectedRestrictions: [],
  selectedConditions: [],
  selectedTextures: [],
  voiceControl: true,
  gestureControl: true,
  highContrast: false,
  largeFont: false,
};

export const DEFAULT_DIETARY_RESTRICTIONS: string[] = [];

export const DEFAULT_TEXTURE_AVERSIONS: string[] = [];

export const DEFAULT_GUEST_PROFILE: UserProfile = {
  uid: 'guest_1',
  email: 'visitante@tempera.app',
  displayName: 'Visitante',
  culinaryLiteracyLevel: 'BEGINNER',
  diseases: [],
  diets: [],
  dietaryRestrictions: DEFAULT_DIETARY_RESTRICTIONS,
  textureAversions: DEFAULT_TEXTURE_AVERSIONS,
  preferredCookingTime: '30min',
  defaultPortions: 2,
  favoriteIngredients: [],
};

/** Converte o perfil retornado pela API ou fallback em estado de formulário. */
export function mapUserToFormState(user: UserProfile, isGuestFallback = false): ProfileFormState {
  const storedA11y = readAccessibilityPreferences();
  const resolvedHighContrast =
    user.accessibilitySettings?.highContrastMode ?? storedA11y.highContrast;
  const resolvedLargeFont = user.accessibilitySettings?.largeFont ?? storedA11y.largeFont;

  if (isGuestFallback) {
    return {
      ...INITIAL_PROFILE_FORM_STATE,
      displayName: user.displayName || 'Visitante',
      selectedRestrictions: user.dietaryRestrictions ?? [],
      selectedTextures: user.textureAversions ?? [],
      voiceControl: user.accessibilitySettings?.voiceControlEnabled ?? true,
      gestureControl: user.accessibilitySettings?.gestureControlEnabled ?? true,
      highContrast: resolvedHighContrast,
      largeFont: resolvedLargeFont,
    };
  }
  return {
    displayName: user.displayName || 'Cozinheiro Tempera',
    culinaryLevel: user.culinaryLiteracyLevel || 'BEGINNER',
    selectedRestrictions: user.dietaryRestrictions ?? [],
    selectedConditions: user.diseases || [],
    selectedTextures: user.textureAversions ?? [],
    voiceControl: user.accessibilitySettings?.voiceControlEnabled ?? true,
    gestureControl: user.accessibilitySettings?.gestureControlEnabled ?? true,
    highContrast: resolvedHighContrast,
    largeFont: resolvedLargeFont,
  };
}

/** Constrói o payload de atualização enviado para `api.auth.updateMe`. */
export function buildProfileUpdatePayload(
  form: ProfileFormState,
  trimmedName: string
): Partial<UserProfile> {
  return {
    displayName: trimmedName,
    culinaryLiteracyLevel: form.culinaryLevel,
    dietaryRestrictions: form.selectedRestrictions,
    diseases: form.selectedConditions,
    textureAversions: form.selectedTextures,
    accessibilitySettings: {
      voiceControlEnabled: form.voiceControl,
      gestureControlEnabled: form.gestureControl,
      highContrastMode: form.highContrast,
      largeFont: form.largeFont,
    },
  };
}

/**
 * Valida formato e tamanho (máx. 5MB) do arquivo de avatar enviado pelo usuário.
 * Retorna a mensagem de erro ou null caso o arquivo seja válido.
 */
export function validateAvatarFile(file: File): string | null {
  const fileName = (file.name || '').toLowerCase();
  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    fileName.endsWith('.heic') ||
    fileName.endsWith('.heif');
  const hasSupportedExtension = /\.(jpe?g|png|webp|heic|heif)$/.test(fileName);
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/jpg',
    'image/heic',
    'image/heif',
  ];

  const hasUnknownMimeType = !file.type || file.type === 'application/octet-stream';
  if (!allowedTypes.includes(file.type) && !isHeic && !(hasUnknownMimeType && hasSupportedExtension)) {
    return 'Formato inválido. Envie uma imagem em JPG, PNG, WebP ou HEIC (iPhone).';
  }

  if (file.size === 0) {
    return 'O arquivo selecionado está vazio ou corrompido.';
  }

  const MAX_SIZE = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    return `Imagem muito grande (${(file.size / 1024 / 1024).toFixed(1)}MB). O limite é de 5MB.`;
  }

  return null;
}

/** Alterna a presença de um item em uma lista de strings imutável. */
export function toggleListItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export const PROFILE_UPDATED_EVENT = 'user-profile-updated';

/** Notifica outros componentes (ex: AppHeader) sobre atualização no perfil do usuário. */
export function dispatchProfileUpdatedEvent(detail: UserProfile | null): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail }));
  }
}
