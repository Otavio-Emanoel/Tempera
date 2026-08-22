import { getDb, getFirebaseAuth } from '../../config/firebase.js';
import { env } from '../../config/env.js';
import { UserRole, CulinaryLiteracyLevel, type UserProfile, type UpdateProfileDTO, type RegisterDTO, type LoginDTO } from './auth.schema.js';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class AuthService {
  private collectionName = 'users';

  /**
   * Realiza o cadastro do usuário no Firebase Auth e cria o perfil no Firestore.
   */
  async register(dto: RegisterDTO): Promise<{ user: UserProfile; customToken: string }> {
    const auth = getFirebaseAuth();

    let userRecord;
    try {
      // 1. Criar a conta no Firebase Auth
      userRecord = await auth.createUser({
        email: dto.email,
        password: dto.password,
        displayName: dto.displayName,
      });
    } catch (err: any) {
      if (err.code === 'auth/email-already-exists' || err.code === 'auth/email-already-in-use') {
        throw AppError.conflict(
          'Este e-mail já está cadastrado no sistema.',
          ErrorCode.AUTH_EMAIL_ALREADY_IN_USE
        );
      }
      throw AppError.badRequest(
        'Falha ao criar conta de usuário.',
        ErrorCode.BAD_REQUEST,
        err.message
      );
    }

    const now = new Date().toISOString();

    // 2. Montar o perfil do usuário no Firestore com todos os dados inclusivos
    const profile: UserProfile = {
      uid: userRecord.uid,
      email: userRecord.email || dto.email,
      displayName: dto.displayName || null,
      photoURL: null,
      birthDate: dto.birthDate || null,
      role: UserRole.USER,
      culinaryLiteracyLevel: dto.culinaryLiteracyLevel || CulinaryLiteracyLevel.BEGINNER,
      diseases: dto.diseases || [],
      diets: dto.diets || [],
      dietaryRestrictions: dto.dietaryRestrictions || [],
      textureAversions: dto.textureAversions || [],
      preferredCookingTime: dto.preferredCookingTime || '30min',
      defaultPortions: dto.defaultPortions || 2,
      favoriteIngredients: dto.favoriteIngredients || [],
      completedRecipesCount: 0,
      achievements: [],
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
   * Valida a senha obrigatoriamente através da Identity Toolkit API do Firebase.
   * Lança erro explícito caso a senha esteja incorreta ou a chave Web API não esteja configurada.
   */
  async login(dto: LoginDTO): Promise<{ user: UserProfile; customToken: string; idToken?: string; refreshToken?: string }> {
    // 1. A chave Web API é estritamente obrigatória para validação de senha
    if (!env.FIREBASE_WEB_API_KEY) {
      throw new AppError(
        503,
        ErrorCode.AUTH_SERVICE_UNCONFIGURED,
        'Serviço de autenticação por senha temporariamente indisponível (FIREBASE_WEB_API_KEY não configurada).'
      );
    }

    // 2. Fazer verificação estrita de senha via Firebase Identity REST API
    let idToken: string;
    let refreshToken: string;
    let localId: string;

    try {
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

      const data = (await response.json()) as {
        idToken?: string;
        refreshToken?: string;
        localId?: string;
        error?: { message: string };
      };

      if (!response.ok || data.error || !data.idToken || !data.localId) {
        throw AppError.unauthorized(
          'E-mail ou senha incorretos.',
          ErrorCode.AUTH_INVALID_CREDENTIALS
        );
      }

      idToken = data.idToken;
      refreshToken = data.refreshToken || '';
      localId = data.localId;
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw AppError.unauthorized(
        'E-mail ou senha incorretos.',
        ErrorCode.AUTH_INVALID_CREDENTIALS
      );
    }

    // 3. Buscar ou criar perfil do usuário no Firestore
    const db = getDb();
    const doc = await db.collection(this.collectionName).doc(localId).get();

    let user: UserProfile;

    if (doc.exists) {
      user = doc.data() as UserProfile;
    } else {
      const now = new Date().toISOString();
      user = {
        uid: localId,
        email: dto.email,
        displayName: null,
        photoURL: null,
        birthDate: null,
        role: UserRole.USER,
        culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
        diseases: [],
        diets: [],
        dietaryRestrictions: [],
        textureAversions: [],
        preferredCookingTime: '30min',
        defaultPortions: 2,
        favoriteIngredients: [],
        completedRecipesCount: 0,
        achievements: [],
        accessibilitySettings: {
          voiceControlEnabled: false,
          gestureControlEnabled: false,
          highContrastMode: false,
          largeFont: false,
        },
        createdAt: now,
        updatedAt: now,
      };
      await db.collection(this.collectionName).doc(localId).set(user);
    }

    // 4. Gerar Custom Token assinado do Firebase
    const auth = getFirebaseAuth();
    const customToken = await auth.createCustomToken(localId);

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
      diseases: [],
      diets: [],
      dietaryRestrictions: [],
      textureAversions: [],
      preferredCookingTime: '30min',
      defaultPortions: 2,
      favoriteIngredients: [],
      completedRecipesCount: 0,
      achievements: [],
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
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const existingProfile = doc.data() as UserProfile;
    const now = new Date().toISOString();

    const updatedProfile: UserProfile = {
      ...existingProfile,
      displayName: dto.displayName !== undefined ? dto.displayName : existingProfile.displayName,
      photoURL: dto.photoURL !== undefined ? dto.photoURL : existingProfile.photoURL,
      birthDate: dto.birthDate !== undefined ? dto.birthDate : (existingProfile.birthDate || null),
      culinaryLiteracyLevel: dto.culinaryLiteracyLevel !== undefined ? dto.culinaryLiteracyLevel : (existingProfile.culinaryLiteracyLevel || CulinaryLiteracyLevel.BEGINNER),
      diseases: dto.diseases !== undefined ? dto.diseases : (existingProfile.diseases || []),
      diets: dto.diets !== undefined ? dto.diets : (existingProfile.diets || []),
      dietaryRestrictions: dto.dietaryRestrictions !== undefined ? dto.dietaryRestrictions : (existingProfile.dietaryRestrictions || []),
      textureAversions: dto.textureAversions !== undefined ? dto.textureAversions : (existingProfile.textureAversions || []),
      preferredCookingTime: dto.preferredCookingTime !== undefined ? dto.preferredCookingTime : (existingProfile.preferredCookingTime || '30min'),
      defaultPortions: dto.defaultPortions !== undefined ? dto.defaultPortions : (existingProfile.defaultPortions || 2),
      favoriteIngredients: dto.favoriteIngredients !== undefined ? dto.favoriteIngredients : (existingProfile.favoriteIngredients || []),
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
