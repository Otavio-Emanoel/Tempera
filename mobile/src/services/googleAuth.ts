import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { DATA_SOURCE } from '../constants/env';
import { api } from './api';
import type { UserProfile } from '../types/api';

WebBrowser.maybeCompleteAuthSession();

export interface GoogleAuthConsentPayload {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  sensitiveHealthDataConsent?: boolean;
  aiPersonalizationConsent?: boolean;
  termsVersion?: string;
}

async function authenticateWithGoogleWebInBrowser(
  lgpdConsent?: GoogleAuthConsentPayload
): Promise<{ user: UserProfile; token: string }> {
  if (typeof window === 'undefined') {
    throw new Error('Navegador indisponível para autenticação Google.');
  }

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
    throw new Error('O navegador bloqueou o popup do Google. Libere pop-ups e tente novamente.');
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
    throw err instanceof Error ? err : new Error('Não foi possível iniciar o login com o Google.');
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
      if (!data || data.type !== 'tempera-google-oauth' || data.state !== started.state) return;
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
          finishError(session.error || 'A autenticação com o Google não foi concluída.');
          return;
        }
      } catch {
        // ignora erro transitório de polling
      }

      if (popup.closed) {
        closedChecks += 1;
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

async function authenticateWithGoogleNative(
  lgpdConsent?: GoogleAuthConsentPayload
): Promise<{ user: UserProfile; token: string }> {
  const appReturnUri = Linking.createURL('google-callback');
  const started = await api.auth.startGoogleOAuth({
    platform: 'mobile',
    appReturnUri,
  });

  let completionToken: string | undefined;
  let browserClosed = false;

  const browserPromise = WebBrowser.openAuthSessionAsync(started.authUrl, appReturnUri)
    .then((result) => {
      browserClosed = true;
      return result;
    })
    .catch((err) => {
      browserClosed = true;
      throw err;
    });

  // Polling em paralelo para capturar conclusão imediata assim que o Google redirecionar ao backend
  const pollLoop = (async (): Promise<string> => {
    const deadline = Date.now() + 5 * 60 * 1000;
    while (Date.now() < deadline) {
      try {
        const session = await api.auth.getGoogleOAuthSession(started.state);
        if (session.status === 'completed' && session.completionToken) {
          return session.completionToken;
        }
        if (session.status === 'error' || session.status === 'expired') {
          throw new Error(session.error || 'A autenticação com o Google não foi concluída.');
        }
      } catch (err: any) {
        if (err instanceof Error && !err.message.includes('Network') && !err.message.includes('fetch')) {
          throw err;
        }
      }

      if (browserClosed) {
        // Última verificação após o fechamento do navegador
        await new Promise((r) => setTimeout(r, 400));
        const finalCheck = await api.auth.getGoogleOAuthSession(started.state);
        if (finalCheck.status === 'completed' && finalCheck.completionToken) {
          return finalCheck.completionToken;
        }
        if (finalCheck.status === 'error' || finalCheck.status === 'expired') {
          throw new Error(finalCheck.error || 'A autenticação com o Google não foi concluída.');
        }
        throw new Error('Autenticação com o Google cancelada antes da conclusão.');
      }

      await new Promise((r) => setTimeout(r, 900));
    }
    throw new Error('Tempo limite excedido aguardando autorização do Google.');
  })();

  try {
    completionToken = await Promise.race([
      pollLoop,
      browserPromise.then(async (result) => {
        if (result.type === 'success') {
          const check = await api.auth.getGoogleOAuthSession(started.state);
          if (check.status === 'completed' && check.completionToken) {
            return check.completionToken;
          }
        }
        // Dá chance para a checagem final do pollLoop rodar
        return pollLoop;
      }),
    ]);
  } finally {
    if (!browserClosed && Platform.OS === 'ios') {
      WebBrowser.dismissBrowser();
    }
  }

  return api.auth.googleAuth({
    oauthCompletionToken: completionToken,
    lgpdConsent,
  });
}

/**
 * Abre a tela oficial do Google no dispositivo (Chrome Custom Tabs / Safari / Browser Popup)
 * e conclui a sessão no backend + Firebase/Firestore Emulator local.
 */
export async function authenticateWithGoogleMobile(
  lgpdConsent?: GoogleAuthConsentPayload
): Promise<{ user: UserProfile; token: string }> {
  if (DATA_SOURCE === 'mock') {
    return api.auth.googleAuth({ lgpdConsent });
  }

  if (Platform.OS === 'web') {
    return authenticateWithGoogleWebInBrowser(lgpdConsent);
  }

  return authenticateWithGoogleNative(lgpdConsent);
}
