import { getDb, getFirebaseAuth } from '../../config/firebase.js';
import { UserRole, type UserProfile } from '../auth/auth.schema.js';
import type { UpdateUserRoleDTO } from './admin.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class AdminService {
  private collectionName = 'users';

  /**
   * Lista todos os usuários cadastrados no sistema com paginação.
   */
  async listUsers(limit: number = 50): Promise<UserProfile[]> {
    const db = getDb();
    const snapshot = await db.collection(this.collectionName).limit(limit).get();

    return snapshot.docs.map((doc) => doc.data() as UserProfile);
  }

  /**
   * Altera a role (permissão) de um usuário no Firestore e define a Custom Claim no Firebase Auth.
   */
  async setUserRole(targetUid: string, dto: UpdateUserRoleDTO): Promise<UserProfile> {
    const auth = getFirebaseAuth();
    const db = getDb();

    // 1. Verificar se a conta existe no Firebase Auth
    try {
      await auth.getUser(targetUid);
    } catch {
      throw AppError.notFound('Usuário não encontrado no Firebase Auth.', ErrorCode.AUTH_USER_NOT_FOUND);
    }

    const isAdmin = dto.role === UserRole.ADMIN;

    // 2. Definir Custom Claims de segurança no Firebase Auth JWT Token
    await auth.setCustomUserClaims(targetUid, {
      admin: isAdmin,
      role: dto.role,
    });

    // 3. Atualizar o documento no Firestore
    const userRef = db.collection(this.collectionName).doc(targetUid);
    const doc = await userRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Perfil de usuário não encontrado no Firestore.', ErrorCode.USER_PROFILE_NOT_FOUND);
    }

    const now = new Date().toISOString();
    const existingProfile = doc.data() as UserProfile;

    const updatedProfile: UserProfile = {
      ...existingProfile,
      role: dto.role,
      updatedAt: now,
    };

    await userRef.set(updatedProfile, { merge: true });

    return updatedProfile;
  }
}

export const adminService = new AdminService();
