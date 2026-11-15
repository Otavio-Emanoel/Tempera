import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  connectAuthEmulator,
  signOut,
} from 'firebase/auth';
import { api } from './api';
import type { UserProfile } from '../types/api';

export interface GoogleAuthConsentPayload {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  sensitiveHealthDataConsent?: boolean;
  aiPersonalizationConsent?: boolean;
  termsVersion?: string;
}

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'emulator-api-key',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'tempera-b2025.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'tempera-b2025',
};

let emulatorConnected = false;

function getFirebaseClientAuth() {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  if (!emulatorConnected && typeof window !== 'undefined') {
    const explicitUrl = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL?.trim();
    const host = window.location.hostname;
    const isLocalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(host);

    const emulatorUrl = explicitUrl || (isLocalHost ? `http://${host}:9099` : '');
    if (emulatorUrl) {
      connectAuthEmulator(auth, emulatorUrl, { disableWarnings: true });
      emulatorConnected = true;
    }
  }

  return auth;
}

function mapFirebasePopupError(err: unknown): Error {
  const code = (err as { code?: string })?.code;
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('A janela de autenticação com o Google foi fechada antes da conclusão.');
  }
  if (code === 'auth/popup-blocked') {
    return new Error('O navegador bloqueou o popup do Google. Libere pop-ups para este site e tente novamente.');
  }
  if (err instanceof Error) return err;
  return new Error('Não foi possível autenticar com sua conta Google.');
}

/**
 * Abre o popup interativo de autenticação Google (Firebase Auth Emulator local ou Google OAuth real)
 * e envia o firebaseIdToken verificado para o backend criar/carregar o perfil no Firestore.
 */
export async function authenticateWithGoogleWeb(lgpdConsent?: GoogleAuthConsentPayload): Promise<{
  user: UserProfile;
  customToken?: string;
  idToken?: string;
  refreshToken?: string;
}> {
  const auth = getFirebaseClientAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    // Limpa eventual sessão anterior no SDK web para garantir que o seletor de conta abra sempre
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }

    const credential = await signInWithPopup(auth, provider);
    const firebaseIdToken = await credential.user.getIdToken();
    const refreshToken = credential.user.refreshToken;

    return await api.auth.googleAuth({
      firebaseIdToken,
      refreshToken,
      email: credential.user.email || undefined,
      displayName: credential.user.displayName || undefined,
      photoURL: credential.user.photoURL || undefined,
      lgpdConsent,
    });
  } catch (err) {
    throw mapFirebasePopupError(err);
  }
}
