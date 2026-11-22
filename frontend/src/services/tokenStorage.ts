/**
 * Utilitário de persistência segura para Sessão e Tokens de Autenticação.
 * - Access token e refresh token permanecem EXCLUSIVAMENTE em memória JS (nunca em localStorage/sessionStorage).
 * - Apenas metadados não-sensíveis (usuário em cache e flag de visitante) são mantidos em sessionStorage.
 * - Chaves legadas em localStorage são purgadas na inicialização, no logout e ao entrar como visitante.
 */

const USER_KEY = 'tempera_user_data';
const GUEST_KEY = 'tempera_guest_mode';

const LEGACY_LOCAL_STORAGE_KEYS = [
  'tempera_auth_token',
  'tempera_refresh_token',
  'tempera_user_data',
  'tempera_guest_mode',
  'tempera_user_profile',
  'tempera_is_guest',
] as const;

const FORBIDDEN_SESSION_STORAGE_KEYS = [
  'tempera_auth_token',
  'tempera_refresh_token',
  'tempera_user_profile',
  'tempera_is_guest',
] as const;

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

function purgeLegacyStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignora caso localStorage esteja bloqueado pelo navegador
  }
  try {
    for (const key of FORBIDDEN_SESSION_STORAGE_KEYS) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignora caso sessionStorage esteja bloqueado pelo navegador
  }
}

function safeGetSessionItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetSessionItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignora falhas de quota/privacidade do navegador
  }
}

function safeRemoveSessionItem(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignora falhas de acesso ao sessionStorage
  }
}

// Purga imediata de chaves legadas ao carregar o módulo no navegador
if (typeof window !== 'undefined') {
  purgeLegacyStorage();
}

export const tokenStorage = {
  isGuest: (): boolean => {
    if (typeof window === 'undefined') return false;
    return safeGetSessionItem(GUEST_KEY) === 'true';
  },

  setGuestMode: (isGuest: boolean): void => {
    if (isGuest) {
      memoryAccessToken = null;
      memoryRefreshToken = null;
      purgeLegacyStorage();
      safeRemoveSessionItem(USER_KEY);
      safeSetSessionItem(GUEST_KEY, 'true');
    } else {
      safeRemoveSessionItem(GUEST_KEY);
      purgeLegacyStorage();
    }
  },

  setIsGuest: (isGuest: boolean): void => {
    tokenStorage.setGuestMode(isGuest);
  },

  getToken: (): string | null => memoryAccessToken,

  setToken: (token: string): void => {
    memoryAccessToken = token || null;
    if (token) {
      safeRemoveSessionItem(GUEST_KEY);
    }
  },

  getRefreshToken: (): string | null => memoryRefreshToken,

  setRefreshToken: (token: string): void => {
    memoryRefreshToken = token || null;
  },

  removeToken: (): void => {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    safeRemoveSessionItem(USER_KEY);
    safeRemoveSessionItem(GUEST_KEY);
    purgeLegacyStorage();
  },

  getUser: <T>(): T | null => {
    if (typeof window === 'undefined') return null;
    const raw = safeGetSessionItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      safeRemoveSessionItem(USER_KEY);
      return null;
    }
  },

  setUser: <T>(user: T): void => {
    if (typeof window === 'undefined') return;
    if (tokenStorage.isGuest()) return;
    if (!user) {
      safeRemoveSessionItem(USER_KEY);
      return;
    }
    safeSetSessionItem(USER_KEY, JSON.stringify(user));
  },

  isAuthenticated: (): boolean =>
    !tokenStorage.isGuest() && Boolean(memoryAccessToken || tokenStorage.getUser()),
};
