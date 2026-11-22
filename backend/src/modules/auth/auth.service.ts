import { getDb, getFirebaseAuth, getFirebaseStorage } from '../../config/firebase.js';
import { env } from '../../config/env.js';
import {
  UserRole,
  CulinaryLiteracyLevel,
  CURRENT_TERMS_VERSION,
  type UserProfile,
  type UpdateProfileDTO,
  type RegisterDTO,
  type LoginDTO,
  type GoogleAuthDTO,
  type LgpdConsentInput,
  type LgpdConsentRecord,
  type UpdateLgpdConsentInput,
} from './auth.schema.js';
import type { UserSubscriptionData } from '../payments/payment.interface.js';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';
import { validateMagicBytes, inferMimeTypeFromMagicBytes } from '../media/media.validator.js';
import { optimizeAvatarImage, checkContentModeration } from '../media/media.moderation.js';
import { ALLOWED_IMAGE_MIME_TYPES } from '../media/media.schema.js';
import { reviewsService } from '../reviews/reviews.service.js';
import { googleOAuthService } from './google-oauth.service.js';

export class AuthService {
  private collectionName = 'users';

  private getIdentityToolkitUrl(action: string): string {
    const emulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const apiKey = env.FIREBASE_WEB_API_KEY || (emulatorHost ? 'emulator-api-key' : '');
    if (emulatorHost) {
      return `http://${emulatorHost}/identitytoolkit.googleapis.com/v1/accounts:${action}?key=${apiKey}`;
    }
    return `https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${apiKey}`;
  }

  private buildDefaultSubscription(now: string): UserSubscriptionData {
    return {
      tier: 'FREE',
      active: true,
      expiresAt: null,
      aiQuota: {
        dailyLimit: 3,
        usedToday: 0,
        lastResetDate: now.slice(0, 10),
        rewardedAdBonusToday: 0,
      },
    };
  }

  private buildDefaultLgpdConsent(now: string, input?: LgpdConsentInput): LgpdConsentRecord {
    return {
      termsAccepted: input?.termsAccepted ?? true,
      privacyAccepted: input?.privacyAccepted ?? true,
      sensitiveHealthDataConsent: input?.sensitiveHealthDataConsent ?? true,
      aiPersonalizationConsent: input?.aiPersonalizationConsent ?? true,
      termsVersion: input?.termsVersion ?? CURRENT_TERMS_VERSION,
      acceptedAt: now,
      updatedAt: now,
      revokedAt: null,
    };
  }

  private buildDefaultProfile(params: {
    uid: string;
    email: string;
    displayName?: string | null;
    photoURL?: string | null;
    birthDate?: string | null;
    role?: UserRole;
    culinaryLiteracyLevel?: CulinaryLiteracyLevel;
    diseases?: string[];
    diets?: string[];
    dietaryRestrictions?: string[];
    textureAversions?: string[];
    preferredCookingTime?: string;
    defaultPortions?: number;
    favoriteIngredients?: string[];
    accessibilitySettings?: RegisterDTO['accessibilitySettings'];
    lgpdConsent?: LgpdConsentInput;
    now: string;
  }): UserProfile {
    const { now } = params;
    return {
      uid: params.uid,
      email: params.email,
      displayName: params.displayName ?? null,
      photoURL: params.photoURL ?? null,
      birthDate: params.birthDate ?? null,
      role: params.role ?? UserRole.USER,
      culinaryLiteracyLevel: params.culinaryLiteracyLevel || CulinaryLiteracyLevel.BEGINNER,
      diseases: params.diseases || [],
      diets: params.diets || [],
      dietaryRestrictions: params.dietaryRestrictions || [],
      textureAversions: params.textureAversions || [],
      preferredCookingTime: params.preferredCookingTime || '30min',
      defaultPortions: params.defaultPortions || 2,
      favoriteIngredients: params.favoriteIngredients || [],
      completedRecipesCount: 0,
      achievements: [],
      accessibilitySettings: {
        voiceControlEnabled: params.accessibilitySettings?.voiceControlEnabled ?? false,
        gestureControlEnabled: params.accessibilitySettings?.gestureControlEnabled ?? false,
        highContrastMode: params.accessibilitySettings?.highContrastMode ?? false,
        largeFont: params.accessibilitySettings?.largeFont ?? false,
      },
      subscription: this.buildDefaultSubscription(now),
      lgpdConsent: this.buildDefaultLgpdConsent(now, params.lgpdConsent),
      createdAt: now,
      updatedAt: now,
    };
  }

  /**
   * Sincroniza nome e foto de autor desnormalizados nas receitas e avaliações públicas.
   */
  private async synchronizeDenormalizedAuthorInfo(
    uid: string,
    displayName: string | null,
    photoURL: string | null
  ): Promise<void> {
    const db = getDb();
    const batch = typeof db.batch === 'function' ? db.batch() : null;
    let opsCount = 0;

    const recipesCol = db.collection('recipes');
    if (typeof recipesCol?.where === 'function') {
      const recipesSnap = await recipesCol.where('createdBy', '==', uid).get();
      recipesSnap.docs.forEach((doc) => {
        const updatePayload = {
          authorName: displayName || 'Membro Tempera',
          updatedAt: new Date().toISOString(),
        };
        if (batch) {
          batch.update(doc.ref, updatePayload);
          opsCount += 1;
        } else {
          doc.ref.set(updatePayload, { merge: true }).catch(() => {});
        }
      });
    }

    if (typeof db.collectionGroup === 'function') {
      const reviewsSnap = await db.collectionGroup('reviews').where('userId', '==', uid).get();
      reviewsSnap.docs.forEach((doc) => {
        const updatePayload = {
          userDisplayName: displayName || 'Membro Tempera',
          userPhotoURL: photoURL || null,
          updatedAt: new Date().toISOString(),
        };
        if (batch) {
          batch.update(doc.ref, updatePayload);
          opsCount += 1;
        } else {
          doc.ref.set(updatePayload, { merge: true }).catch(() => {});
        }
      });
    }

    if (batch && opsCount > 0) {
      await batch.commit();
    }
  }

  /**
   * Realiza o cadastro do usuário no Firebase Auth e cria o perfil no Firestore.
   */
  async register(dto: RegisterDTO): Promise<{ user: UserProfile; customToken: string; idToken?: string; refreshToken?: string }> {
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

    // 2. Montar o perfil do usuário no Firestore com todos os dados inclusivos e registro LGPD
    const profile = this.buildDefaultProfile({
      uid: userRecord.uid,
      email: userRecord.email || dto.email,
      displayName: dto.displayName || null,
      photoURL: null,
      birthDate: dto.birthDate || null,
      role: UserRole.USER,
      culinaryLiteracyLevel: dto.culinaryLiteracyLevel,
      diseases: dto.diseases,
      diets: dto.diets,
      dietaryRestrictions: dto.dietaryRestrictions,
      textureAversions: dto.textureAversions,
      preferredCookingTime: dto.preferredCookingTime,
      defaultPortions: dto.defaultPortions,
      favoriteIngredients: dto.favoriteIngredients,
      accessibilitySettings: dto.accessibilitySettings,
      lgpdConsent: dto.lgpdConsent,
      now,
    });

    // 3. Salvar no Firestore (`users/{uid}`)
    const db = getDb();
    await db.collection(this.collectionName).doc(userRecord.uid).set(profile);

    // 4. Gerar Custom Token para que o cliente possa autenticar imediatamente
    const customToken = await auth.createCustomToken(userRecord.uid);

    // 5. Se houver FIREBASE_WEB_API_KEY ou emulador, obter idToken imediatamente via Identity Toolkit
    let idToken: string | undefined;
    let refreshToken: string | undefined;

    if (env.FIREBASE_WEB_API_KEY || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
      try {
        const resp = await fetch(
          this.getIdentityToolkitUrl('signInWithCustomToken'),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: customToken, returnSecureToken: true }),
          }
        );
        if (resp.ok) {
          const tokenData = (await resp.json()) as { idToken?: string; refreshToken?: string };
          idToken = tokenData.idToken;
          refreshToken = tokenData.refreshToken;
        }
      } catch {
        // Fallback silencioso; customToken já foi gerado
      }
    }

    return {
      user: profile,
      customToken,
      idToken,
      refreshToken,
    };
  }

  /**
   * Realiza o login com email e senha.
   * Valida a senha obrigatoriamente através da Identity Toolkit API do Firebase.
   * Lança erro explícito caso a senha esteja incorreta ou a chave Web API não esteja configurada.
   */
  async login(dto: LoginDTO): Promise<{ user: UserProfile; customToken: string; idToken?: string; refreshToken?: string }> {
    // 1. A chave Web API ou o emulador de autenticação são estritamente obrigatórios para validação de senha
    const emulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    if (!env.FIREBASE_WEB_API_KEY && !emulatorHost) {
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
        this.getIdentityToolkitUrl('signInWithPassword'),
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
      user = this.buildDefaultProfile({
        uid: localId,
        email: dto.email,
        now,
      });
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
   * Realiza autenticação (login ou cadastro automático) com conta Google via Firebase Auth (signInWithIdp).
   * Suporta idToken/accessToken reais do Google e, em modo Emulador Local, autenticação federada simulada.
   */
  async googleAuth(
    dto: GoogleAuthDTO
  ): Promise<{ user: UserProfile; customToken: string; idToken?: string; refreshToken?: string }> {
    const emulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    if (!env.FIREBASE_WEB_API_KEY && !emulatorHost && !dto.firebaseIdToken) {
      throw new AppError(
        503,
        ErrorCode.AUTH_SERVICE_UNCONFIGURED,
        'Serviço de autenticação com Google temporariamente indisponível (FIREBASE_WEB_API_KEY não configurada).'
      );
    }

    let idToken: string;
    let refreshToken: string;
    let localId: string;
    let resolvedEmail: string;
    let resolvedName: string | undefined;
    let resolvedPhoto: string | null;

    if (dto.oauthCompletionToken) {
      const profile = googleOAuthService.consumeCompletionToken(dto.oauthCompletionToken);
      const auth = getFirebaseAuth();

      let firebaseUser;
      try {
        firebaseUser = await auth.getUserByEmail(profile.email);
        const updates: { displayName?: string; photoURL?: string; emailVerified?: boolean } = {};
        if (!firebaseUser.displayName && profile.displayName) updates.displayName = profile.displayName;
        if (!firebaseUser.photoURL && profile.photoURL) updates.photoURL = profile.photoURL;
        if (!firebaseUser.emailVerified) updates.emailVerified = true;
        if (Object.keys(updates).length > 0) {
          firebaseUser = await auth.updateUser(firebaseUser.uid, updates);
        }
      } catch (err: any) {
        if (err?.code === 'auth/user-not-found') {
          firebaseUser = await auth.createUser({
            email: profile.email,
            emailVerified: true,
            displayName: profile.displayName,
            ...(profile.photoURL ? { photoURL: profile.photoURL } : {}),
          });
        } else {
          throw err;
        }
      }

      localId = firebaseUser.uid;
      resolvedEmail = firebaseUser.email || profile.email;
      resolvedName = firebaseUser.displayName || profile.displayName;
      resolvedPhoto = firebaseUser.photoURL || profile.photoURL || null;

      const customToken = await auth.createCustomToken(localId);
      const tokenResp = await fetch(this.getIdentityToolkitUrl('signInWithCustomToken'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: customToken, returnSecureToken: true }),
      });

      const tokenData = (await tokenResp.json()) as {
        idToken?: string;
        refreshToken?: string;
        error?: { message: string };
      };

      if (!tokenResp.ok || !tokenData.idToken) {
        throw AppError.unauthorized(
          'Não foi possível iniciar a sessão local com a conta Google.',
          ErrorCode.AUTH_INVALID_CREDENTIALS
        );
      }

      idToken = tokenData.idToken;
      refreshToken = tokenData.refreshToken || '';
    } else if (dto.firebaseIdToken) {
      try {
        const decoded = await getFirebaseAuth().verifyIdToken(dto.firebaseIdToken);
        idToken = dto.firebaseIdToken;
        refreshToken = dto.refreshToken || '';
        localId = decoded.uid;
        resolvedEmail = decoded.email || dto.email || '';
        resolvedName = decoded.name || dto.displayName;
        resolvedPhoto = decoded.picture || dto.photoURL || null;
      } catch {
        throw AppError.unauthorized(
          'Token Firebase da conta Google inválido ou expirado.',
          ErrorCode.AUTH_INVALID_CREDENTIALS
        );
      }
    } else {
      let postBody: string;
      if (dto.idToken) {
        postBody = `id_token=${encodeURIComponent(dto.idToken)}&providerId=google.com`;
      } else if (dto.accessToken) {
        postBody = `access_token=${encodeURIComponent(dto.accessToken)}&providerId=google.com`;
      } else if (emulatorHost) {
        const emuEmail = dto.email?.trim().toLowerCase() || 'chef.google@tempera.dev';
        const emuName = dto.displayName?.trim() || 'Chef Google';
        const emuSub = `google-${Buffer.from(emuEmail).toString('base64url').slice(0, 16)}`;
        const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
        const payload = Buffer.from(
          JSON.stringify({
            iss: 'https://accounts.google.com',
            aud: 'tempera',
            sub: emuSub,
            email: emuEmail,
            email_verified: true,
            name: emuName,
            ...(dto.photoURL ? { picture: dto.photoURL } : {}),
          })
        ).toString('base64url');
        const emulatorJwt = `${header}.${payload}.`;
        postBody = `id_token=${encodeURIComponent(emulatorJwt)}&providerId=google.com`;
      } else {
        throw AppError.badRequest(
          'Token de autenticação do Google (idToken ou accessToken) é obrigatório.',
          ErrorCode.VALIDATION_ERROR
        );
      }

      try {
        const response = await fetch(this.getIdentityToolkitUrl('signInWithIdp'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            postBody,
            requestUri: 'http://localhost:3000',
            returnIdpCredential: true,
            returnSecureToken: true,
          }),
        });

        const data = (await response.json()) as {
          idToken?: string;
          refreshToken?: string;
          localId?: string;
          email?: string;
          displayName?: string;
          photoUrl?: string;
          error?: { message: string };
        };

        if (!response.ok || data.error || !data.idToken || !data.localId) {
          throw AppError.unauthorized(
            'Não foi possível autenticar com a conta Google.',
            ErrorCode.AUTH_INVALID_CREDENTIALS
          );
        }

        idToken = data.idToken;
        refreshToken = data.refreshToken || '';
        localId = data.localId;
        resolvedEmail = data.email || dto.email || '';
        resolvedName = data.displayName || dto.displayName;
        resolvedPhoto = data.photoUrl || dto.photoURL || null;
      } catch (err) {
        if (err instanceof AppError) throw err;
        throw AppError.unauthorized(
          'Não foi possível autenticar com a conta Google.',
          ErrorCode.AUTH_INVALID_CREDENTIALS
        );
      }
    }

    const db = getDb();
    const doc = await db.collection(this.collectionName).doc(localId).get();

    let user: UserProfile;
    if (doc.exists) {
      user = doc.data() as UserProfile;
      const updates: Partial<UserProfile> = {};
      if (!user.displayName && resolvedName) updates.displayName = resolvedName;
      if (!user.photoURL && resolvedPhoto) updates.photoURL = resolvedPhoto;
      if (!user.lgpdConsent && dto.lgpdConsent) {
        updates.lgpdConsent = this.buildDefaultLgpdConsent(new Date().toISOString(), dto.lgpdConsent);
      }
      if (Object.keys(updates).length > 0) {
        updates.updatedAt = new Date().toISOString();
        await db.collection(this.collectionName).doc(localId).update(updates);
        user = { ...user, ...updates };
      }
    } else {
      const now = new Date().toISOString();
      user = this.buildDefaultProfile({
        uid: localId,
        email: resolvedEmail,
        displayName: resolvedName || 'Chef Tempera',
        photoURL: resolvedPhoto,
        now,
        lgpdConsent: dto.lgpdConsent,
      });
      await db.collection(this.collectionName).doc(localId).set(user);
    }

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
   * Lista usuários existentes no Firebase Auth Emulator para seletor interativo local (Mobile).
   * Disponível exclusivamente quando FIREBASE_AUTH_EMULATOR_HOST está ativo.
   */
  async listEmulatorGoogleAccounts(): Promise<{
    emulatorActive: boolean;
    accounts: Array<{ uid: string; email: string; displayName: string; photoURL: string | null }>;
  }> {
    if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
      throw AppError.notFound('Disponível apenas no Firebase Auth Emulator local.', ErrorCode.NOT_FOUND);
    }

    const listResult = await getFirebaseAuth().listUsers(20);
    const accounts = listResult.users
      .filter((u) => Boolean(u.email))
      .map((u) => ({
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'Chef Google'),
        photoURL: u.photoURL || null,
      }));

    return {
      emulatorActive: true,
      accounts,
    };
  }

  async revokeSessionTokens(uid: string): Promise<void> {
    try {
      await getFirebaseAuth().revokeRefreshTokens(uid);
    } catch {
      // Melhor esforço: se o emulador ou Firebase rejeitar/expirar, cookies ainda são limpos
    }
  }

  /**
   * Renova o token de acesso (idToken) a partir de um refreshToken válido.
   */
  async refreshToken(refreshToken: string): Promise<{ idToken: string; refreshToken: string }> {
    const emulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const apiKey = env.FIREBASE_WEB_API_KEY || (emulatorHost ? 'emulator-api-key' : '');
    const url = emulatorHost
      ? `http://${emulatorHost}/securetoken.googleapis.com/v1/token?key=${apiKey}`
      : `https://securetoken.googleapis.com/v1/token?key=${apiKey}`;

    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
      });

      if (!resp.ok) {
        throw AppError.unauthorized('Sessão expirada. Faça login novamente.', ErrorCode.AUTH_TOKEN_EXPIRED);
      }

      const data = (await resp.json()) as { id_token?: string; refresh_token?: string };
      if (!data.id_token) {
        throw AppError.unauthorized('Sessão expirada. Faça login novamente.', ErrorCode.AUTH_TOKEN_EXPIRED);
      }

      return {
        idToken: data.id_token,
        refreshToken: data.refresh_token || refreshToken,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw AppError.unauthorized('Sessão expirada. Faça login novamente.', ErrorCode.AUTH_TOKEN_EXPIRED);
    }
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

    const defaultProfile = this.buildDefaultProfile({
      uid: decodedToken.uid,
      email: decodedToken.email || '',
      displayName: authUserDisplayName,
      photoURL: authUserPhoto,
      role: decodedToken.admin ? UserRole.ADMIN : UserRole.USER,
      now,
    });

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

    if (dto.displayName !== undefined || dto.photoURL !== undefined) {
      this.synchronizeDenormalizedAuthorInfo(
        uid,
        updatedProfile.displayName,
        updatedProfile.photoURL
      ).catch(() => {});
    }

    return updatedProfile;
  }

  /**
   * Realiza o upload seguro da foto de perfil do usuário (Avatar):
   * 1. Valida tipo MIME permitido (JPG, PNG, WebP).
   * 2. Inspeciona Magic Bytes para barrar scripts maliciosos.
   * 3. Limita o tamanho a no máximo 5MB.
   * 4. Executa moderação de conteúdo.
   * 5. Sanitiza e corta em 512x512 cover em WebP leve (Sharp).
   * 6. Remove foto antiga do Storage para evitar arquivos órfãos.
   * 7. Atualiza photoURL no Firestore e Firebase Auth.
   */
  async uploadAvatar(
    uid: string,
    fileBuffer: Buffer,
    mimeType: string,
    originalFilename: string,
    baseUrl?: string
  ): Promise<{ user: UserProfile; photoURL: string }> {
    let normalizedMime = mimeType.toLowerCase();

    // Se o MIME declarado for text/plain, vazio, octet-stream ou não reconhecido
    // (comum quando o Expo/React Native no iOS faz fetch de arquivo local file://),
    // deduz o MIME real a partir dos Magic Bytes autênticos do arquivo
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime)) {
      const inferredMime = inferMimeTypeFromMagicBytes(fileBuffer);
      if (inferredMime && ALLOWED_IMAGE_MIME_TYPES.includes(inferredMime)) {
        normalizedMime = inferredMime;
      }
    }

    // 1. Valida MIME declarado ou inferido
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime)) {
      throw AppError.badRequest(
        `Formato não suportado (${mimeType}). Envie uma foto em JPG, PNG, WebP ou HEIC (iPhone).`,
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 2. Valida Magic Bytes
    if (!validateMagicBytes(fileBuffer, normalizedMime)) {
      throw AppError.badRequest(
        'Assinatura de arquivo inválida ou corrompida (falha na validação de Magic Bytes).',
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 3. Valida tamanho (máx 5MB)
    const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;
    if (fileBuffer.length > MAX_AVATAR_SIZE_BYTES) {
      throw AppError.badRequest(
        `A foto de perfil é muito grande (${(fileBuffer.length / 1024 / 1024).toFixed(1)}MB). O limite é de 5MB.`,
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 4. Moderação de conteúdo
    const moderation = await checkContentModeration(fileBuffer);
    if (!moderation.isSafe) {
      throw AppError.badRequest(
        'A foto foi bloqueada por conter conteúdo impróprio ou não condizente com as diretrizes do Tempera.',
        ErrorCode.CONTENT_MODERATION_BLOCKED,
        moderation.reason
      );
    }

    // 5. Sanitização, remoção de GPS/EXIF e conversão para WebP 512x512
    const optimized = await optimizeAvatarImage(fileBuffer);

    // 6. Buscar perfil para verificar se já existe foto antiga a ser deletada
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const currentProfile = doc.data() as UserProfile;
    const bucket = getFirebaseStorage().bucket();

    // Remove foto antiga do storage se pertencer ao nosso padrão
    if (currentProfile.photoURL && currentProfile.photoURL.includes('tempera/avatars/')) {
      try {
        const oldPathMatch = currentProfile.photoURL.match(/tempera\/avatars\/[^?#]+/);
        if (oldPathMatch) {
          const oldFile = bucket.file(oldPathMatch[0]);
          await oldFile.delete({ ignoreNotFound: true }).catch(() => {});
        }
      } catch {
        // Ignora erro ao deletar foto antiga
      }
    }

    // 7. Salvar nova foto no Storage com nome sanitizado e UUID
    const storagePath = `tempera/avatars/${uid}-${Date.now()}.webp`;
    const newFile = bucket.file(storagePath);

    await newFile.save(optimized.buffer, {
      metadata: {
        contentType: optimized.contentType,
        metadata: {
          originalFilename,
          uploadedBy: uid,
          uploadedAt: new Date().toISOString(),
          sanitized: 'true',
        },
      },
      resumable: false,
    });

    try {
      await newFile.makePublic();
    } catch {
      // no-op no emulador
    }

    const publicUrl = `/api/media/${storagePath}`;
    const resolvedUrl = this.normalizePhotoURL(publicUrl, baseUrl) || publicUrl;

    // 8. Atualizar Firestore e Firebase Auth
    const now = new Date().toISOString();
    const updatedProfile: UserProfile = {
      ...currentProfile,
      photoURL: resolvedUrl,
      updatedAt: now,
    };

    await userRef.set(updatedProfile, { merge: true });

    try {
      await getFirebaseAuth().updateUser(uid, { photoURL: resolvedUrl });
    } catch {
      // Ignora erro no Auth se emulador ou custom token
    }

    this.synchronizeDenormalizedAuthorInfo(
      uid,
      updatedProfile.displayName,
      updatedProfile.photoURL
    ).catch(() => {});

    return { user: updatedProfile, photoURL: resolvedUrl };
  }

  /**
   * Normaliza a photoURL do usuário para garantir que o cliente (web/mobile)
   * consiga carregar a imagem independentemente de ter sido salva com o host
   * interno do Docker (firebase-emulator:9199) ou URL relativa.
   */
  normalizePhotoURL(photoURL?: string | null, baseUrl?: string): string | null {
    if (!photoURL) return null;

    // Presets do mascote Nano ou data URLs permanecem intocados
    if (photoURL.startsWith('data:image/') || photoURL.startsWith('/avatars/nano/')) {
      return photoURL;
    }

    // Se contiver caminho de storage nosso (tempera/avatars/...)
    // Ex: http://firebase-emulator:9199/.../tempera%2Favatars%2Fxyz.webp
    // ou https://storage.googleapis.com/.../tempera/avatars/xyz.webp
    // ou /api/media/tempera/avatars/xyz.webp
    const avatarMatch = photoURL.match(/(?:tempera(?:\/|%2F))?avatars(?:\/|%2F)([^?#]+)/);
    if (avatarMatch) {
      const filename = avatarMatch[1];
      const mediaPath = `/api/media/tempera/avatars/${filename}`;
      return baseUrl ? `${baseUrl.replace(/\/+$/, '')}${mediaPath}` : mediaPath;
    }

    // Se contiver o host inacessível do emulador docker
    if (photoURL.includes('firebase-emulator:') || photoURL.includes('localhost:9199')) {
      const pathPart = photoURL.split('/o/')[1] || photoURL.split('appspot.com/')[1] || '';
      const decoded = decodeURIComponent(pathPart);
      const cleanPath = decoded.replace(/^\/+/, '');
      const mediaPath = `/api/media/${cleanPath}`;
      return baseUrl ? `${baseUrl.replace(/\/+$/, '')}${mediaPath}` : mediaPath;
    }

    // Se for caminho relativo /api/media/...
    if (photoURL.startsWith('/api/media/')) {
      return baseUrl ? `${baseUrl.replace(/\/+$/, '')}${photoURL}` : photoURL;
    }

    return photoURL;
  }

  /**
   * Normaliza o perfil completo do usuário aplicando URLs públicas acessíveis.
   */
  normalizeUserProfile(profile: UserProfile, baseUrl?: string): UserProfile {
    return {
      ...profile,
      photoURL: this.normalizePhotoURL(profile.photoURL, baseUrl),
    };
  }

  /**
   * Remove a foto de perfil do usuário:
   * 1. Deleta o arquivo do Firebase Storage se existir.
   * 2. Limpa o photoURL no Firestore e Firebase Auth.
   */
  async removeAvatar(uid: string): Promise<{ user: UserProfile; message: string }> {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const currentProfile = doc.data() as UserProfile;

    if (currentProfile.photoURL && currentProfile.photoURL.includes('tempera/avatars/')) {
      try {
        const bucket = getFirebaseStorage().bucket();
        const oldPathMatch = currentProfile.photoURL.match(/tempera\/avatars\/[^?#]+/);
        if (oldPathMatch) {
          const oldFile = bucket.file(oldPathMatch[0]);
          await oldFile.delete({ ignoreNotFound: true }).catch(() => {});
        }
      } catch {
        // Ignora erro ao deletar
      }
    }

    const now = new Date().toISOString();
    const updatedProfile: UserProfile = {
      ...currentProfile,
      photoURL: null,
      updatedAt: now,
    };

    await userRef.set(updatedProfile, { merge: true });

    try {
      await getFirebaseAuth().updateUser(uid, { photoURL: null });
    } catch {
      // Ignora erro no Auth
    }

    this.synchronizeDenormalizedAuthorInfo(
      uid,
      updatedProfile.displayName,
      null
    ).catch(() => {});

    return { user: updatedProfile, message: 'Foto de perfil removida com sucesso.' };
  }

  private async removeStorageAvatarIfOwned(photoURL?: string | null): Promise<void> {
    if (!photoURL || !photoURL.includes('tempera/avatars/')) return;
    try {
      const bucket = getFirebaseStorage().bucket();
      const oldPathMatch = photoURL.match(/tempera\/avatars\/[^?#]+/);
      if (oldPathMatch) {
        const oldFile = bucket.file(oldPathMatch[0]);
        await oldFile.delete({ ignoreNotFound: true }).catch(() => {});
      }
    } catch {
      // Ignora erro ao remover avatar antigo do Storage
    }
  }

  /**
   * Exporta todos os dados pessoais e coleções do titular em formato JSON estruturado
   * (Art. 18, II e V da LGPD - Acesso e Portabilidade de Dados).
   */
  async exportUserData(uid: string, baseUrl?: string) {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const rawProfile = userDoc.data() as UserProfile;
    const profile = this.normalizeUserProfile(rawProfile, baseUrl);

    const readSubcollection = async (name: string): Promise<Record<string, unknown>[]> => {
      if (typeof userRef.collection !== 'function') return [];
      const snap = await userRef.collection(name).get();
      return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    };

    const readWhere = async (collection: string, field: string): Promise<Record<string, unknown>[]> => {
      const col = db.collection(collection);
      if (typeof col?.where !== 'function') return [];
      const snap = await col.where(field, '==', uid).get();
      return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    };

    const readReviews = async (): Promise<Record<string, unknown>[]> => {
      if (typeof db.collectionGroup !== 'function') return [];
      const snap = await db.collectionGroup('reviews').where('userId', '==', uid).get();
      return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    };

    const [
      favorites,
      history,
      shoppingList,
      mealPlanner,
      aiRecipes,
      authoredRecipes,
      payments,
      reviews,
    ] = await Promise.all([
      readSubcollection('favorites'),
      readSubcollection('history'),
      readSubcollection('shopping_list'),
      readSubcollection('meal_planner'),
      readSubcollection('ai_recipes'),
      readWhere('recipes', 'createdBy'),
      readWhere('payments', 'uid'),
      readReviews(),
    ]);

    return {
      metadata: {
        exportedAt: new Date().toISOString(),
        legalBasis: 'Lei nº 13.709/2018 (LGPD) - Art. 18, II e V (Acesso e Portabilidade de Dados)',
        controller: 'Tempera App',
        formatVersion: '1.0.0',
      },
      profile,
      lgpdConsent: profile.lgpdConsent ?? null,
      collections: {
        favorites,
        history,
        shoppingList,
        mealPlanner,
        aiRecipes,
        authoredRecipes,
        reviews,
        payments,
      },
    };
  }

  /**
   * Exclui permanentemente a conta do usuário e realiza eliminação em cascata das coleções
   * pessoais, além da anonimização fiscal de pagamentos (Art. 16, I e Art. 18, VI da LGPD).
   */
  async deleteAccount(uid: string): Promise<{
    deletedAt: string;
    deletedSubcollections: string[];
    deletedRecipesCount: number;
    anonymizedPaymentsCount: number;
  }> {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const currentProfile = userDoc.data() as UserProfile;
    const now = new Date().toISOString();
    const subcollections = ['favorites', 'history', 'shopping_list', 'meal_planner', 'ai_recipes'];

    // 1. Excluir subcoleções privadas de users/{uid}
    if (typeof userRef.collection === 'function') {
      await Promise.all(
        subcollections.map(async (subName) => {
          const snap = await userRef.collection(subName).get();
          await Promise.all(snap.docs.map((doc) => doc.ref.delete()));
        })
      );
    }

    // 2. Excluir receitas criadas pelo usuário (incluindo subcoleção reviews)
    let deletedRecipesCount = 0;
    const deletedRecipeIds = new Set<string>();
    const recipesCol = db.collection('recipes');
    if (typeof recipesCol?.where === 'function') {
      const recipesSnap = await recipesCol.where('createdBy', '==', uid).get();
      for (const recipeDoc of recipesSnap.docs) {
        deletedRecipeIds.add(recipeDoc.id);
        if (typeof recipeDoc.ref?.collection === 'function') {
          const reviewsSnap = await recipeDoc.ref.collection('reviews').get();
          await Promise.all(reviewsSnap.docs.map((revDoc) => revDoc.ref.delete()));
        }
        await recipeDoc.ref.delete();
        deletedRecipesCount += 1;
      }
    }

    // 3. Remover avaliações feitas em receitas de terceiros e recalcular médias
    const affectedRecipeIds = new Set<string>();
    if (typeof db.collectionGroup === 'function') {
      const userReviewsSnap = await db.collectionGroup('reviews').where('userId', '==', uid).get();
      for (const revDoc of userReviewsSnap.docs) {
        const revData = revDoc.data() as { recipeId?: string };
        const parentRecipeId = revData?.recipeId || revDoc.ref?.parent?.parent?.id;
        await revDoc.ref.delete();
        if (parentRecipeId && !deletedRecipeIds.has(parentRecipeId)) {
          affectedRecipeIds.add(parentRecipeId);
        }
      }
      await Promise.all(
        Array.from(affectedRecipeIds).map((recipeId) =>
          reviewsService.recalculateRecipeRating(recipeId).catch(() => {})
        )
      );
    }

    // 4. Anonimizar registros financeiros/fiscais na coleção payments (Art. 16, I LGPD)
    let anonymizedPaymentsCount = 0;
    const paymentsCol = db.collection('payments');
    if (typeof paymentsCol?.where === 'function') {
      const paymentsSnap = await paymentsCol.where('uid', '==', uid).get();
      await Promise.all(
        paymentsSnap.docs.map(async (payDoc) => {
          await payDoc.ref.set(
            {
              uid: 'ANONYMIZED_LGPD',
              anonymizedAt: now,
            },
            { merge: true }
          );
          anonymizedPaymentsCount += 1;
        })
      );
    }

    // 5. Remover avatar do Storage, perfil no Firestore e conta no Firebase Auth
    await this.removeStorageAvatarIfOwned(currentProfile.photoURL);
    await userRef.delete();

    try {
      const auth = getFirebaseAuth();
      if (typeof auth.deleteUser === 'function') {
        await auth.deleteUser(uid);
      }
    } catch {
      // Ignora caso conta já não exista no Firebase Auth ou em ambiente mock/emulador
    }

    return {
      deletedAt: now,
      deletedSubcollections: subcollections,
      deletedRecipesCount,
      anonymizedPaymentsCount,
    };
  }

  /**
   * Consulta o registro atual de consentimento LGPD do titular.
   * Inicializa o registro padrão caso a conta seja anterior à vigência LGPD.
   */
  async getConsent(uid: string): Promise<LgpdConsentRecord> {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const profile = userDoc.data() as UserProfile;
    if (profile.lgpdConsent) {
      return profile.lgpdConsent;
    }

    const now = profile.createdAt || new Date().toISOString();
    const defaultConsent = this.buildDefaultLgpdConsent(now);
    await userRef.set({ lgpdConsent: defaultConsent, updatedAt: new Date().toISOString() }, { merge: true });
    return defaultConsent;
  }

  /**
   * Atualiza ou revoga consentimentos LGPD do usuário.
   * Ao revogar `sensitiveHealthDataConsent`, limpa imediatamente os dados sensíveis
   * de saúde e sensoriais (Art. 11 e Art. 18, IX da Lei nº 13.709/2018).
   */
  async updateConsent(
    uid: string,
    input: UpdateLgpdConsentInput
  ): Promise<{ lgpdConsent: LgpdConsentRecord; profile: UserProfile }> {
    const db = getDb();
    const userRef = db.collection(this.collectionName).doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const existingProfile = userDoc.data() as UserProfile;
    const now = new Date().toISOString();
    const baseConsent = existingProfile.lgpdConsent ?? this.buildDefaultLgpdConsent(existingProfile.createdAt || now);

    const nextSensitive =
      input.sensitiveHealthDataConsent !== undefined
        ? input.sensitiveHealthDataConsent
        : baseConsent.sensitiveHealthDataConsent;
    const nextAi =
      input.aiPersonalizationConsent !== undefined
        ? input.aiPersonalizationConsent
        : baseConsent.aiPersonalizationConsent;

    const anyRevoked = !nextSensitive || !nextAi;
    const nextConsent: LgpdConsentRecord = {
      ...baseConsent,
      sensitiveHealthDataConsent: nextSensitive,
      aiPersonalizationConsent: nextAi,
      termsVersion: input.termsVersion ?? baseConsent.termsVersion ?? CURRENT_TERMS_VERSION,
      updatedAt: now,
      revokedAt: anyRevoked ? (baseConsent.revokedAt || now) : null,
    };

    const healthRevoked = input.sensitiveHealthDataConsent === false;
    const updatedProfile: UserProfile = {
      ...existingProfile,
      diseases: healthRevoked ? [] : (existingProfile.diseases || []),
      diets: healthRevoked ? [] : (existingProfile.diets || []),
      dietaryRestrictions: healthRevoked ? [] : (existingProfile.dietaryRestrictions || []),
      textureAversions: healthRevoked ? [] : (existingProfile.textureAversions || []),
      lgpdConsent: nextConsent,
      updatedAt: now,
    };

    await userRef.set(updatedProfile, { merge: true });

    return {
      lgpdConsent: nextConsent,
      profile: updatedProfile,
    };
  }
}

export const authService = new AuthService();
