import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminService } from './admin.service.js';
import { UserRole } from '../auth/auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
  getFirebaseAuth: vi.fn(),
}));

describe('AdminService', () => {
  let adminService: AdminService;

  const mockFirebaseAuth = {
    getUser: vi.fn(),
    setCustomUserClaims: vi.fn(),
  };

  const mockDocRef = {
    get: vi.fn(),
    set: vi.fn(),
  };

  const mockCollection = {
    doc: vi.fn().mockReturnValue(mockDocRef),
    limit: vi.fn().mockReturnThis(),
    get: vi.fn(),
  };

  const mockFirestore = {
    collection: vi.fn().mockReturnValue(mockCollection),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    adminService = new AdminService();
    vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue(mockFirebaseAuth as any);
    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockFirestore as any);
  });

  describe('listUsers', () => {
    it('deve listar usuários cadastrados no Firestore', async () => {
      const mockUsers = [
        { uid: 'u1', email: 'u1@tempera.com.br', role: UserRole.USER },
        { uid: 'u2', email: 'u2@tempera.com.br', role: UserRole.ADMIN },
      ];

      mockCollection.get.mockResolvedValue({
        docs: mockUsers.map((u) => ({ data: () => u })),
      });

      const users = await adminService.listUsers(10);

      expect(mockFirestore.collection).toHaveBeenCalledWith('users');
      expect(mockCollection.limit).toHaveBeenCalledWith(10);
      expect(users).toHaveLength(2);
      expect(users[0].email).toBe('u1@tempera.com.br');
    });
  });

  describe('setUserRole', () => {
    it('deve atualizar custom claims no Firebase Auth e atualizar role no Firestore', async () => {
      const targetUid = 'target-uid-456';
      mockFirebaseAuth.getUser.mockResolvedValue({ uid: targetUid });
      mockFirebaseAuth.setCustomUserClaims.mockResolvedValue(undefined);

      const existingProfile = {
        uid: targetUid,
        email: 'user@tempera.com.br',
        role: UserRole.USER,
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => existingProfile,
      });
      mockDocRef.set.mockResolvedValue(undefined);

      const updated = await adminService.setUserRole(targetUid, { role: UserRole.ADMIN });

      expect(mockFirebaseAuth.setCustomUserClaims).toHaveBeenCalledWith(targetUid, {
        admin: true,
        role: UserRole.ADMIN,
      });
      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          role: UserRole.ADMIN,
        }),
        { merge: true }
      );
      expect(updated.role).toBe(UserRole.ADMIN);
    });

    it('deve lançar erro se o usuário não for encontrado no Firebase Auth', async () => {
      mockFirebaseAuth.getUser.mockRejectedValue(new Error('User not found'));

      await expect(
        adminService.setUserRole('invalid-uid', { role: UserRole.ADMIN })
      ).rejects.toThrow('Usuário não encontrado no Firebase Auth.');
    });
  });
});
