/**
 * Utilitário de persistência para Tokens de Autenticação (JWT) e Sessão
 */

const TOKEN_KEY = 'tempera_auth_token';
const REFRESH_TOKEN_KEY = 'tempera_refresh_token';
const USER_KEY = 'tempera_user_profile';
const GUEST_KEY = 'tempera_is_guest';

export const tokenStorage = {
  isGuest: (): boolean => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(GUEST_KEY) === 'true';
  },

  setIsGuest: (isGuest: boolean): void => {
    if (typeof window === 'undefined') return;
    if (isGuest) {
      localStorage.setItem(GUEST_KEY, 'true');
    } else {
      localStorage.removeItem(GUEST_KEY);
    }
  },

  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken: (token: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TOKEN_KEY, token);
  },

  getRefreshToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  setRefreshToken: (token: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  },

  removeToken: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(GUEST_KEY);
  },

  getUser: <T>(): T | null => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  setUser: <T>(user: T): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
};
