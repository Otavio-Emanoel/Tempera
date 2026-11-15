import { api } from './api';
import type { UserProfile } from '../types/api';

export interface GoogleAuthConsentPayload {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  sensitiveHealthDataConsent?: boolean;
  aiPersonalizationConsent?: boolean;
  termsVersion?: string;
}

function requestGoogleAccessTokenPopup(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Autenticação com Google disponível apenas no navegador.'));
      return;
    }

    const redirectUri = `${window.location.origin}/login`;
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('prompt', 'select_account');

    const width = 500;
    const height = 620;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    const popup = window.open(
      authUrl.toString(),
      'tempera-google-auth',
      `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no`
    );

    if (!popup) {
      reject(new Error('Permita pop-ups no navegador para entrar com sua conta Google.'));
      return;
    }

    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      if (!popup.closed) popup.close();
      reject(new Error('Tempo limite excedido ao autenticar com o Google.'));
    }, 120_000);

    const interval = window.setInterval(() => {
      try {
        if (popup.closed) {
          window.clearInterval(interval);
          window.clearTimeout(timeout);
          reject(new Error('Autenticação com o Google cancelada.'));
          return;
        }

        if (popup.location.origin === window.location.origin && popup.location.hash) {
          const hashParams = new URLSearchParams(popup.location.hash.replace(/^#/, ''));
          const accessToken = hashParams.get('access_token');
          const oauthError = hashParams.get('error');

          window.clearInterval(interval);
          window.clearTimeout(timeout);
          popup.close();

          if (oauthError || !accessToken) {
            reject(new Error('Não foi possível obter autorização da conta Google.'));
            return;
          }

          resolve(accessToken);
        }
      } catch {
        // Enquanto o popup estiver no domínio accounts.google.com, o acesso a location lança SecurityError esperado.
      }
    }, 250);
  });
}

/**
 * Executa login/cadastro com Google na Web:
 * - Se NEXT_PUBLIC_GOOGLE_CLIENT_ID estiver definido, abre OAuth 2.0 real do Google e envia accessToken.
 * - Caso contrário (ambiente local com Firebase Auth Emulator), autentica diretamente via /api/auth/google.
 */
export async function authenticateWithGoogleWeb(lgpdConsent?: GoogleAuthConsentPayload): Promise<{
  user: UserProfile;
  customToken?: string;
  idToken?: string;
  refreshToken?: string;
}> {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  if (clientId) {
    const accessToken = await requestGoogleAccessTokenPopup(clientId);
    return api.auth.googleAuth({ accessToken, lgpdConsent });
  }
  return api.auth.googleAuth({ lgpdConsent });
}
