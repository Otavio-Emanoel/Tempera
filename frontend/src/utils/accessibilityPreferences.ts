import { tokenStorage } from '../services/tokenStorage';
import type { UserProfile } from '../types/api';

export const ACCESSIBILITY_STORAGE_KEY = 'tempera_accessibility_prefs_v1';
export const ACCESSIBILITY_UPDATED_EVENT = 'tempera:accessibility-updated';

export interface AccessibilityPreferencesState {
  highContrast: boolean;
  largeFont: boolean;
}

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AccessibilityPreferencesState = {
  highContrast: false,
  largeFont: false,
};

export function extractAccessibilityFromUser(
  user?: UserProfile | null
): AccessibilityPreferencesState | null {
  if (!user?.accessibilitySettings) return null;
  const { highContrastMode, largeFont } = user.accessibilitySettings;
  if (highContrastMode === undefined && largeFont === undefined) return null;
  return {
    highContrast: Boolean(highContrastMode),
    largeFont: Boolean(largeFont),
  };
}

export function readAccessibilityPreferences(): AccessibilityPreferencesState {
  if (typeof window === 'undefined') {
    return DEFAULT_ACCESSIBILITY_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AccessibilityPreferencesState>;
      return {
        highContrast: Boolean(parsed.highContrast),
        largeFont: Boolean(parsed.largeFont),
      };
    }
  } catch {
    // Fallback abaixo
  }

  const cachedUser = tokenStorage.getUser<UserProfile>();
  return extractAccessibilityFromUser(cachedUser) ?? DEFAULT_ACCESSIBILITY_PREFERENCES;
}

export function writeAccessibilityPreferences(
  prefs: AccessibilityPreferencesState
): AccessibilityPreferencesState {
  const normalized: AccessibilityPreferencesState = {
    highContrast: Boolean(prefs.highContrast),
    largeFont: Boolean(prefs.largeFont),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignora indisponibilidade de storage
    }

    const cachedUser = tokenStorage.getUser<UserProfile>();
    if (cachedUser) {
      tokenStorage.setUser({
        ...cachedUser,
        accessibilitySettings: {
          ...cachedUser.accessibilitySettings,
          highContrastMode: normalized.highContrast,
          largeFont: normalized.largeFont,
        },
      });
    }

    window.dispatchEvent(new CustomEvent(ACCESSIBILITY_UPDATED_EVENT, { detail: normalized }));
  }

  applyAccessibilityToDocument(normalized);
  return normalized;
}

export function applyAccessibilityToDocument(prefs: AccessibilityPreferencesState): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('tempera-high-contrast', Boolean(prefs.highContrast));
  root.classList.toggle('tempera-large-font', Boolean(prefs.largeFont));
  root.dataset.highContrast = prefs.highContrast ? 'true' : 'false';
  root.dataset.largeFont = prefs.largeFont ? 'true' : 'false';
}
