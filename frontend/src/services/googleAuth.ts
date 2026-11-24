import { api } from './api';
import { sanitizeErrorMessage } from '../utils/friendlyError';
import type { UserProfile } from '../types/api';

export interface GoogleAuthConsentPayload {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  sensitiveHealthDataConsent?: boolean;
  aiPersonalizationConsent?: boolean;
  termsVersion?: string;
}

/**
 * Abre a tela oficial de autenticação do Google em um popup e autentica o usuário
 * no backend + emulador local do Firebase/Firestore após o callback OAuth 2.0.
 */
export async function authenticateWithGoogleWeb(lgpdConsent?: GoogleAuthConsentPayload): Promise<{
  user: UserProfile;
  customToken?: string;
  idToken?: string;
  refreshToken?: string;
}> {
  if (typeof window === 'undefined') {
    throw new Error('Autenticação Google disponível apenas no navegador.');
  }

  // Abre o popup de forma síncrona no clique do usuário para evitar bloqueio de pop-ups do navegador
  const width = 500;
  const height = 660;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
  const popup = window.open(
    'about:blank',
    'tempera-google-oauth',
    `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
  );

  if (!popup) {
    throw new Error('O navegador bloqueou a janela de login do Google. Permita a abertura de janelas para este site e tente novamente.');
  }

  let started: { state: string; authUrl: string };
  try {
    started = await api.auth.startGoogleOAuth({
      platform: 'web',
      origin: window.location.origin,
    });
    popup.location.replace(started.authUrl);
  } catch (err) {
    try {
      popup.close();
    } catch {
      // ignora erro ao fechar janela
    }
    throw new Error(
      sanitizeErrorMessage(
        err,
        'Não foi possível iniciar o acesso com o Google. Tente novamente.',
        'autenticacao'
      )
    );
  }

  const completionToken = await new Promise<string>((resolve, reject) => {
    let settled = false;
    let closedChecks = 0;

    const cleanup = () => {
      window.removeEventListener('message', handleMessage);
      window.clearInterval(pollTimer);
      window.clearTimeout(timeoutTimer);
    };

    const finishSuccess = (token: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        if (!popup.closed) popup.close();
      } catch {
        // ignora erro de COOP
      }
      resolve(token);
    };

    const finishError = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        if (!popup.closed) popup.close();
      } catch {
        // ignora erro de COOP
      }
      reject(new Error(message));
    };

    const handleMessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        success?: boolean;
        state?: string;
        completionToken?: string;
      } | null;
      if (!data || data.type !== 'tempera-google-oauth' || data.state !== started.state) {
        return;
      }
      if (data.success && data.completionToken) {
        finishSuccess(data.completionToken);
      } else if (!data.success) {
        void checkSession();
      }
    };

    const checkSession = async () => {
      if (settled) return;
      try {
        const session = await api.auth.getGoogleOAuthSession(started.state);
        if (session.status === 'completed' && session.completionToken) {
          finishSuccess(session.completionToken);
          return;
        }
        if (session.status === 'error' || session.status === 'expired') {
          finishError(
            sanitizeErrorMessage(
              session.error,
              'Não foi possível concluir o acesso com o Google. Tente novamente.',
              'autenticacao'
            )
          );
          return;
        }
      } catch {
        // ignora falha transitória de rede durante polling
      }

      if (popup.closed) {
        closedChecks += 1;
        // Aguarda 2 ciclos para dar tempo de uma eventual resposta do callback antes de acusar fechamento
        if (closedChecks >= 2) {
          finishError('A janela de autenticação com o Google foi fechada antes da conclusão.');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    const pollTimer = window.setInterval(() => {
      void checkSession();
    }, 900);

    const timeoutTimer = window.setTimeout(() => {
      finishError('Tempo limite excedido aguardando autorização do Google.');
    }, 5 * 60 * 1000);
  });

  return api.auth.googleAuth({
    oauthCompletionToken: completionToken,
    lgpdConsent,
  });
}
