'use client';

import { useEffect } from 'react';
import { api } from '../../services/api';
import { PROFILE_UPDATED_EVENT } from '../profile/profileConstants';
import type { UserProfile } from '../../types/api';
import {
  ACCESSIBILITY_STORAGE_KEY,
  ACCESSIBILITY_UPDATED_EVENT,
  applyAccessibilityToDocument,
  extractAccessibilityFromUser,
  readAccessibilityPreferences,
  writeAccessibilityPreferences,
  type AccessibilityPreferencesState,
} from '../../utils/accessibilityPreferences';

/**
 * Mantém o Modo de Alto Contraste e as Letras Grandes sincronizados e aplicados
 * em todo o aplicativo Web (inclusive após reloads ou navegação entre rotas).
 */
export default function AccessibilityProvider() {
  useEffect(() => {
    const syncFromLocal = () => {
      applyAccessibilityToDocument(readAccessibilityPreferences());
    };

    syncFromLocal();

    let active = true;
    api.auth
      .getMe()
      .then((user) => {
        if (!active) return;
        const fromUser = extractAccessibilityFromUser(user);
        if (fromUser) {
          writeAccessibilityPreferences(fromUser);
        }
      })
      .catch(() => {
        // Visitante ou backend offline mantém preferências salvas localmente
      });

    const handleProfileUpdated = (event: Event) => {
      const custom = event as CustomEvent<UserProfile | undefined>;
      const fromUser = extractAccessibilityFromUser(custom.detail);
      if (fromUser) {
        applyAccessibilityToDocument(fromUser);
      } else {
        syncFromLocal();
      }
    };

    const handleAccessibilityUpdated = (event: Event) => {
      const custom = event as CustomEvent<AccessibilityPreferencesState | undefined>;
      if (custom.detail) {
        applyAccessibilityToDocument(custom.detail);
      } else {
        syncFromLocal();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === ACCESSIBILITY_STORAGE_KEY) {
        syncFromLocal();
      }
    };

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    window.addEventListener(ACCESSIBILITY_UPDATED_EVENT, handleAccessibilityUpdated);
    window.addEventListener('storage', handleStorage);

    return () => {
      active = false;
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
      window.removeEventListener(ACCESSIBILITY_UPDATED_EVENT, handleAccessibilityUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return null;
}
