import { api } from './api';
import { tokenStorage } from './tokenStorage';
import type { UserProfile } from '../types/api';

let inFlightSessionCheck: Promise<UserProfile | null> | null = null;

/**
 * Garante a validação da sessão autenticada junto ao backend (via Bearer em memória
 * ou cookie HttpOnly), limpando cache local obsoleto se a sessão não for mais válida.
 * Retorna `null` imediatamente quando o usuário está em modo visitante.
 */
export async function verifyAuthenticatedSession(forceVerify = false): Promise<UserProfile | null> {
  if (tokenStorage.isGuest()) {
    return null;
  }

  const cachedUser = tokenStorage.getUser<UserProfile>();
  if (!forceVerify && cachedUser && tokenStorage.getToken()) {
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
      if (!tokenStorage.isGuest()) {
        tokenStorage.removeToken();
      }
      return null;
    } finally {
      inFlightSessionCheck = null;
    }
  })();

  return inFlightSessionCheck;
}

export async function ensureAuthenticatedSession(): Promise<UserProfile | null> {
  return verifyAuthenticatedSession(false);
}
