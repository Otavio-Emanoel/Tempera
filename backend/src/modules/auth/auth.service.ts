import { getDb, getFirebaseAuth } from '../../config/firebase.js';
import type { UserProfile, UpdateProfileDTO } from './auth.schema.js';
import type { DecodedIdToken } from 'firebase-admin/auth';

export class AuthService {
  private collectionName = 'users';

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
