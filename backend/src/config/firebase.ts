import { initializeApp, cert, getApps, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getStorage, type Storage } from 'firebase-admin/storage';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { env } from './env.js';

let firebaseApp: App | undefined;
let firestoreDb: Firestore | undefined;
let firebaseAuth: Auth | undefined;
let firebaseStorage: Storage | undefined;

/**
 * Inicializa a conexão desacoplada com o Firebase Admin SDK (Auth, Firestore e Storage).
 */
export function initializeFirebase(): { app: App; db: Firestore; auth: Auth; storage: Storage } {
  if (getApps().length > 0) {
    const existingApp = getApps()[0];
    const existingDb = getFirestore(existingApp);
    existingDb.settings({ ignoreUndefinedProperties: true });
    return {
      app: existingApp,
      db: existingDb,
      auth: getAuth(existingApp),
      storage: getStorage(existingApp),
    };
  }

  const isEmulator = Boolean(
    process.env.FIRESTORE_EMULATOR_HOST ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIREBASE_STORAGE_EMULATOR_HOST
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
    if (process.env.FIREBASE_STORAGE_EMULATOR_HOST) {
      console.log(`   🪣 Storage Emulator: ${process.env.FIREBASE_STORAGE_EMULATOR_HOST}`);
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

  const projectId = env.FIREBASE_PROJECT_ID || 'tempera-b2025';

  // Inicializa o App do Firebase com Bucket padrão
  firebaseApp = initializeApp({
    projectId,
    storageBucket: `${projectId}.appspot.com`,
    ...(credentialOptions && { credential: credentialOptions }),
  });

  firestoreDb = getFirestore(firebaseApp);
  firestoreDb.settings({ ignoreUndefinedProperties: true });
  firebaseAuth = getAuth(firebaseApp);
  firebaseStorage = getStorage(firebaseApp);

  console.log('🔥 Firebase Admin SDK (Auth, Firestore, Storage) inicializado com sucesso.');

  return {
    app: firebaseApp,
    db: firestoreDb,
    auth: firebaseAuth,
    storage: firebaseStorage,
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

/**
 * Getter desacoplado para obter a instância do Firebase Storage.
 */
export function getFirebaseStorage(): Storage {
  if (!firebaseStorage) {
    const { storage } = initializeFirebase();
    return storage;
  }
  return firebaseStorage;
}
