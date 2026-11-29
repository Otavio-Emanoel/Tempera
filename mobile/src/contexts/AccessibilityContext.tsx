import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { theme } from '../constants/theme';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

export const MOBILE_ACCESSIBILITY_STORAGE_KEY = 'tempera_accessibility_v1';

export interface AccessibilityPalette {
  background: string;
  surface: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  accent: string;
  accentText: string;
}

const NORMAL_PALETTE: AccessibilityPalette = {
  background: theme.colors.background,
  surface: theme.colors.surface,
  surfaceMuted: '#F3F4F6',
  textPrimary: theme.colors.textPrimary,
  textSecondary: theme.colors.textSecondary,
  border: theme.colors.blackContour,
  accent: theme.colors.primary,
  accentText: theme.colors.textOnPrimary,
};

const HIGH_CONTRAST_PALETTE: AccessibilityPalette = {
  background: theme.colors.highContrast.background,
  surface: theme.colors.highContrast.surface,
  surfaceMuted: '#1F1F26',
  textPrimary: theme.colors.highContrast.textPrimary,
  textSecondary: '#D4D4D8',
  border: theme.colors.highContrast.border,
  accent: theme.colors.highContrast.primary,
  accentText: '#09090B',
};

interface AccessibilityContextData {
  highContrastMode: boolean;
  largeFont: boolean;
  fontScale: number;
  scaleFont: (baseSize: number) => number;
  colors: AccessibilityPalette;
  setHighContrastMode: (enabled: boolean) => Promise<void>;
  setLargeFont: (enabled: boolean) => Promise<void>;
}

const AccessibilityContext = createContext<AccessibilityContextData>({
  highContrastMode: false,
  largeFont: false,
  fontScale: 1,
  scaleFont: (baseSize: number) => baseSize,
  colors: NORMAL_PALETTE,
  setHighContrastMode: async () => {},
  setLargeFont: async () => {},
});

const WEB_STYLE_ID = 'tempera-mobile-a11y-style';

function applyWebAccessibilityClasses(highContrastMode: boolean, largeFont: boolean) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('tempera-high-contrast', highContrastMode);
  root.classList.toggle('tempera-large-font', largeFont);

  if (!document.getElementById(WEB_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = WEB_STYLE_ID;
    style.textContent = `
      html.tempera-large-font { font-size: 118%; }
      html.tempera-high-contrast, html.tempera-high-contrast body { background-color: #09090B !important; color: #FFFFFF !important; }
    `;
    document.head.appendChild(style);
  }
}

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isGuest, setProfileUser } = useAuth();
  const [highContrastMode, setHighContrastState] = useState(false);
  const [largeFont, setLargeFontState] = useState(false);

  // Carrega preferências salvas localmente ao iniciar
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(MOBILE_ACCESSIBILITY_STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw) as {
          highContrastMode?: boolean;
          largeFont?: boolean;
        };
        setHighContrastState(Boolean(parsed.highContrastMode));
        setLargeFontState(Boolean(parsed.largeFont));
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  // Sincroniza quando o perfil autenticado trouxer configurações da API
  useEffect(() => {
    if (!user?.accessibilitySettings) return;
    const { highContrastMode: serverHc, largeFont: serverLf } = user.accessibilitySettings;
    if (typeof serverHc === 'boolean') {
      setHighContrastState(serverHc);
    }
    if (typeof serverLf === 'boolean') {
      setLargeFontState(serverLf);
    }
    if (typeof serverHc === 'boolean' || typeof serverLf === 'boolean') {
      AsyncStorage.setItem(
        MOBILE_ACCESSIBILITY_STORAGE_KEY,
        JSON.stringify({
          highContrastMode: typeof serverHc === 'boolean' ? serverHc : highContrastMode,
          largeFont: typeof serverLf === 'boolean' ? serverLf : largeFont,
        })
      ).catch(() => {});
    }
  }, [user?.uid, user?.accessibilitySettings?.highContrastMode, user?.accessibilitySettings?.largeFont]);

  useEffect(() => {
    applyWebAccessibilityClasses(highContrastMode, largeFont);
  }, [highContrastMode, largeFont]);

  const persistUpdate = useCallback(
    async (nextHighContrast: boolean, nextLargeFont: boolean) => {
      setHighContrastState(nextHighContrast);
      setLargeFontState(nextLargeFont);

      await AsyncStorage.setItem(
        MOBILE_ACCESSIBILITY_STORAGE_KEY,
        JSON.stringify({
          highContrastMode: nextHighContrast,
          largeFont: nextLargeFont,
        })
      ).catch(() => {});

      if (isAuthenticated && !isGuest) {
        try {
          const updated = await api.auth.updateMe({
            accessibilitySettings: {
              ...user?.accessibilitySettings,
              highContrastMode: nextHighContrast,
              largeFont: nextLargeFont,
            },
          });
          setProfileUser(updated);
        } catch {
          if (user) {
            setProfileUser({
              ...user,
              accessibilitySettings: {
                ...user.accessibilitySettings,
                highContrastMode: nextHighContrast,
                largeFont: nextLargeFont,
              },
            });
          }
        }
      }
    },
    [isAuthenticated, isGuest, setProfileUser, user]
  );

  const setHighContrastMode = useCallback(
    async (enabled: boolean) => {
      await persistUpdate(enabled, largeFont);
    },
    [largeFont, persistUpdate]
  );

  const setLargeFont = useCallback(
    async (enabled: boolean) => {
      await persistUpdate(highContrastMode, enabled);
    },
    [highContrastMode, persistUpdate]
  );

  const fontScale = largeFont ? 1.2 : 1;
  const scaleFont = useCallback(
    (baseSize: number) => Math.round(baseSize * fontScale),
    [fontScale]
  );
  const colors = useMemo(
    () => (highContrastMode ? HIGH_CONTRAST_PALETTE : NORMAL_PALETTE),
    [highContrastMode]
  );

  const value = useMemo(
    () => ({
      highContrastMode,
      largeFont,
      fontScale,
      scaleFont,
      colors,
      setHighContrastMode,
      setLargeFont,
    }),
    [highContrastMode, largeFont, fontScale, scaleFont, colors, setHighContrastMode, setLargeFont]
  );

  return (
    <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => useContext(AccessibilityContext);
