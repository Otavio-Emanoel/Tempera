import { getDb, getFirebaseAuth } from '../../config/firebase.js';
import { env } from '../../config/env.js';
import { UserRole, CulinaryLiteracyLevel, type UserProfile, type UpdateProfileDTO, type RegisterDTO, type LoginDTO } from './auth.schema.js';
import type { DecodedIdToken } from 'firebase-admin/auth';

export class AuthService {
  private collectionName = 'users';

  /**
   * Realiza o cadastro do usuário no Firebase Auth e cria o perfil no Firestore.
   */
  async register(dto: RegisterDTO): Promise<{ user: UserProfile; customToken: string }> {
    const auth = getFirebaseAuth();

    // 1. Criar a conta no Firebase Auth
    const userRecord = await auth.createUser({
      email: dto.email,
      password: dto.password,
      displayName: dto.displayName,
    });

    const now = new Date().toISOString();

    // 2. Montar o perfil do usuário no Firestore
    const profile: UserProfile = {
      uid: userRecord.uid,
      email: userRecord.email || dto.email,
      displayName: dto.displayName || null,
      photoURL: null,
      birthDate: dto.birthDate || null,
      role: UserRole.USER,
      culinaryLiteracyLevel: dto.culinaryLiteracyLevel || CulinaryLiteracyLevel.BEGINNER,
      dietaryRestrictions: dto.dietaryRestrictions || [],
      textureAversions: dto.textureAversions || [],
      accessibilitySettings: {
        voiceControlEnabled: dto.accessibilitySettings?.voiceControlEnabled ?? false,
        gestureControlEnabled: dto.accessibilitySettings?.gestureControlEnabled ?? false,
        highContrastMode: dto.accessibilitySettings?.highContrastMode ?? false,
        largeFont: dto.accessibilitySettings?.largeFont ?? false,
      },
      createdAt: now,
      updatedAt: now,
    };

    // 3. Salvar no Firestore (`users/{uid}`)
    const db = getDb();
    await db.collection(this.collectionName).doc(userRecord.uid).set(profile);

    // 4. Gerar Custom Token para que o cliente possa autenticar imediatamente
    const customToken = await auth.createCustomToken(userRecord.uid);

    return {
      user: profile,
      customToken,
    };
  }

  /**
   * Realiza o login com email e senha.
   * Caso `FIREBASE_WEB_API_KEY` esteja disponível, valida a senha via Identity Toolkit API.
   * Em qualquer caso, gera o Custom Token de sessão para o usuário.
   */
  async login(dto: LoginDTO): Promise<{ user: UserProfile; customToken: string; idToken?: string; refreshToken?: string }> {
    const auth = getFirebaseAuth();

    // 1. Buscar conta de usuário pelo email no Firebase Auth
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(dto.email);
    } catch {
      throw new Error('E-mail ou senha inválidos.');
    }

    let idToken: string | undefined;
    let refreshToken: string | undefined;

    // 2. Se a Web API Key estiver configurada, faz a verificação da senha via Firebase Identity REST API
    if (env.FIREBASE_WEB_API_KEY) {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${env.FIREBASE_WEB_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: dto.email,
            password: dto.password,
            returnSecureToken: true,
          }),
        }
      );

      const data = (await response.json()) as { idToken?: string; refreshToken?: string; error?: { message: string } };

      if (!response.ok || data.error) {
        throw new Error('E-mail ou senha inválidos.');
      }

      idToken = data.idToken;
      refreshToken = data.refreshToken;
    }

    // 3. Buscar ou criar perfil do usuário no Firestore
    const db = getDb();
    const doc = await db.collection(this.collectionName).doc(userRecord.uid).get();

    let user: UserProfile;

    if (doc.exists) {
      user = doc.data() as UserProfile;
    } else {
      const now = new Date().toISOString();
      user = {
        uid: userRecord.uid,
        email: userRecord.email || dto.email,
        displayName: userRecord.displayName || null,
        photoURL: userRecord.photoURL || null,
        birthDate: null,
        role: UserRole.USER,
        culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
        dietaryRestrictions: [],
        textureAversions: [],
        accessibilitySettings: {
          voiceControlEnabled: false,
          gestureControlEnabled: false,
          highContrastMode: false,
          largeFont: false,
        },
        createdAt: now,
        updatedAt: now,
      };
      await db.collection(this.collectionName).doc(userRecord.uid).set(user);
    }

    // 4. Gerar Custom Token assinado do Firebase
    const customToken = await auth.createCustomToken(userRecord.uid);

    return {
      user,
      customToken,
      idToken,
      refreshToken,
    };
  }

  /**
   * Obtém o perfil do usuário no Firestore (`users/{uid}`).
   * Se o documento não existir, cria o perfil inicial com os dados do Firebase Auth.
   */
  async getOrCreateProfile(decodedToken: DecodedIdToken): Promise<UserProfile> {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(decodedToken.uid);
    const doc = await userRef.get();

    if (doc.exists) {
      return doc.data() as UserProfile;
    }

    // Se o usuário ainda não tiver um registro no Firestore, cria um padrão
    const now = new Date().toISOString();
    
    // Tenta buscar dados mais completos do Firebase Auth se disponíveis
    let authUserDisplayName = decodedToken.name || null;
    let authUserPhoto = decodedToken.picture || null;

    try {
      const authUser = await getFirebaseAuth().getUser(decodedToken.uid);
      authUserDisplayName = authUser.displayName || authUserDisplayName;
      authUserPhoto = authUser.photoURL || authUserPhoto;
    } catch {
      // Caso não consiga buscar do Auth, usa os dados do decodedToken
    }

    const defaultProfile: UserProfile = {
      uid: decodedToken.uid,
      email: decodedToken.email || '',
      displayName: authUserDisplayName,
      photoURL: authUserPhoto,
      birthDate: null,
      role: decodedToken.admin ? UserRole.ADMIN : UserRole.USER,
      culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
      dietaryRestrictions: [],
      textureAversions: [],
      accessibilitySettings: {
        voiceControlEnabled: false,
        gestureControlEnabled: false,
        highContrastMode: false,
        largeFont: false,
      },
      createdAt: now,
      updatedAt: now,
    };

    await userRef.set(defaultProfile);
    return defaultProfile;
  }

  /**
   * Atualiza as informações de perfil e preferências do usuário no Firestore.
   */
  async updateProfile(uid: string, dto: UpdateProfileDTO): Promise<UserProfile> {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      throw new Error('Perfil de usuário não encontrado.');
    }

    const existingProfile = doc.data() as UserProfile;
    const now = new Date().toISOString();

    const updatedProfile: UserProfile = {
      ...existingProfile,
      displayName: dto.displayName !== undefined ? dto.displayName : existingProfile.displayName,
      photoURL: dto.photoURL !== undefined ? dto.photoURL : existingProfile.photoURL,
      birthDate: dto.birthDate !== undefined ? dto.birthDate : (existingProfile.birthDate || null),
      culinaryLiteracyLevel: dto.culinaryLiteracyLevel !== undefined ? dto.culinaryLiteracyLevel : (existingProfile.culinaryLiteracyLevel || CulinaryLiteracyLevel.BEGINNER),
      dietaryRestrictions: dto.dietaryRestrictions !== undefined ? dto.dietaryRestrictions : existingProfile.dietaryRestrictions,
      textureAversions: dto.textureAversions !== undefined ? dto.textureAversions : existingProfile.textureAversions,
      accessibilitySettings: dto.accessibilitySettings
        ? { ...existingProfile.accessibilitySettings, ...dto.accessibilitySettings }
        : existingProfile.accessibilitySettings,
      updatedAt: now,
    };

    await userRef.set(updatedProfile, { merge: true });
    return updatedProfile;
  }
}

export const authService = new AuthService();

