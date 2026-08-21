import { initializeApp, cert, getApps, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { env } from './env.js';

let firebaseApp: App | undefined;
let firestoreDb: Firestore | undefined;
let firebaseAuth: Auth | undefined;

/**
 * Inicializa a conexão desacoplada com o Firebase Admin SDK.
 * Suporta quatro métodos de inicialização:
 * 1. Firebase Local Emulator Suite (detectado via FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST)
 * 2. Arquivo de Service Account (indicado via `FIREBASE_SERVICE_ACCOUNT_PATH`)
 * 3. Credenciais via Variáveis de Ambiente (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
 * 4. Application Default Credentials (ADC)
 */
export function initializeFirebase(): { app: App; db: Firestore; auth: Auth } {
  if (getApps().length > 0) {
    const existingApp = getApps()[0];
    return {
      app: existingApp,
      db: getFirestore(existingApp),
      auth: getAuth(existingApp),
    };
  }

  const isEmulator = Boolean(
    process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST
  );

  let credentialOptions;

  if (isEmulator) {
    console.log('🧪 Modo Emulador Ativo:');
    if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
      console.log(`   🔐 Auth Emulator: ${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
    }
    if (process.env.FIRESTORE_EMULATOR_HOST) {
      console.log(`   📦 Firestore Emulator: ${process.env.FIRESTORE_EMULATOR_HOST}`);
    }
  } else {
    // Método 2: Caminho para o arquivo serviceAccountKey.json
    if (env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const absolutePath = resolve(process.cwd(), env.FIREBASE_SERVICE_ACCOUNT_PATH);
      if (existsSync(absolutePath)) {
        const serviceAccount = JSON.parse(readFileSync(absolutePath, 'utf-8'));
        credentialOptions = cert(serviceAccount);
      } else {
        console.warn(`⚠️ Arquivo de service account não encontrado em: ${absolutePath}`);
      }
    }

    // Método 3: Variáveis de ambiente diretas
    if (!credentialOptions && env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
      credentialOptions = cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      });
    }
  }

  // Inicializa o App do Firebase
  firebaseApp = initializeApp({
    projectId: env.FIREBASE_PROJECT_ID || 'tempera-b2025',
    ...(credentialOptions && { credential: credentialOptions }),
  });

  firestoreDb = getFirestore(firebaseApp);
  firebaseAuth = getAuth(firebaseApp);

  console.log('🔥 Firebase Admin SDK inicializado com sucesso.');

  return {
    app: firebaseApp,
    db: firestoreDb,
    auth: firebaseAuth,
  };
}

/**
 * Getter desacoplado para obter a instância do Firestore.
 */
export function getDb(): Firestore {
  if (!firestoreDb) {
    const { db } = initializeFirebase();
    return db;
  }
  return firestoreDb;
}

/**
 * Getter desacoplado para obter a instância do Firebase Auth.
 */
export function getFirebaseAuth(): Auth {
  if (!firebaseAuth) {
    const { auth } = initializeFirebase();
    return auth;
  }
  return firebaseAuth;
}
