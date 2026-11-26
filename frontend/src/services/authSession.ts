import { api } from './api';
import { tokenStorage } from './tokenStorage';
import type { UserProfile } from '../types/api';

let inFlightSessionCheck: Promise<UserProfile | null> | null = null;

/**
 * Garante a hidratação da sessão autenticada mesmo quando tokens residem apenas
 * em cookies HttpOnly (ex.: nova aba ou recarregamento sem sessionStorage populado).
 * Retorna `null` imediatamente quando o usuário está em modo visitante.
 */
export async function ensureAuthenticatedSession(): Promise<UserProfile | null> {
  if (tokenStorage.isGuest()) {
    return null;
  }

  const cachedUser = tokenStorage.getUser<UserProfile>();
  if (cachedUser) {
    return cachedUser;
  }

  if (inFlightSessionCheck) {
    return inFlightSessionCheck;
  }

  inFlightSessionCheck = (async () => {
    try {
      const user = await api.auth.getMe();
      if (tokenStorage.isGuest()) {
        return null;
      }
      return user;
    } catch {
      return null;
    } finally {
      inFlightSessionCheck = null;
    }
  })();

  return inFlightSessionCheck;
}
