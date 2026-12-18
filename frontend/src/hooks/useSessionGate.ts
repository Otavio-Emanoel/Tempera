'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '../services/tokenStorage';
import { verifyAuthenticatedSession } from '../services/authSession';
import type { UserProfile } from '../types/api';

export type SessionGateMode = 'guest-or-auth' | 'auth-only';
export type SessionGateStatus = 'checking' | 'authenticated' | 'guest' | 'unauthenticated';

export interface SessionGateState {
  status: SessionGateStatus;
  user: UserProfile | null;
}

/**
 * Guarda de entrada de sessão:
 * - Impede que visitantes sem escolha explícita pulem a tela inicial / login.
 * - Exige conta autenticada para páginas exclusivas (`auth-only`).
 */
export function useSessionGate(mode: SessionGateMode = 'guest-or-auth'): SessionGateState {
  const router = useRouter();
  const [state, setState] = useState<SessionGateState>({
    status: 'checking',
    user: null,
  });

  useEffect(() => {
    let active = true;

    const verify = async () => {
      if (tokenStorage.isGuest()) {
        if (!active) return;
        setState({ status: 'guest', user: null });
        return;
      }

      const user = await verifyAuthenticatedSession(false);
      if (!active) return;

      if (user) {
        setState({ status: 'authenticated', user });
        return;
      }

      setState({ status: 'unauthenticated', user: null });
      router.replace(mode === 'auth-only' ? '/login' : '/?screen=choice');
    };

    void verify();

    return () => {
      active = false;
    };
  }, [mode, router]);

  return state;
}
