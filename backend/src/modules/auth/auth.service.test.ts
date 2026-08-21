import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from './auth.service.js';
import { UserRole, CulinaryLiteracyLevel } from './auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
  getFirebaseAuth: vi.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;

  const mockUserRecord = {
    uid: 'user-uid-123',
    email: 'test@tempera.com.br',
    displayName: 'Test User',
    photoURL: null,
  };

  const mockFirebaseAuth = {
    createUser: vi.fn(),
    getUserByEmail: vi.fn(),
    getUser: vi.fn(),
    createCustomToken: vi.fn(),
  };

  const mockDocRef = {
    get: vi.fn(),
    set: vi.fn(),
  };

  const mockCollection = {
    doc: vi.fn().mockReturnValue(mockDocRef),
  };

  const mockFirestore = {
    collection: vi.fn().mockReturnValue(mockCollection),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService();
    vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue(mockFirebaseAuth as any);
    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockFirestore as any);
  });

  describe('register', () => {
    it('deve cadastrar o usuário no Firebase Auth, persistir no Firestore e retornar o customToken', async () => {
      mockFirebaseAuth.createUser.mockResolvedValue(mockUserRecord);
      mockFirebaseAuth.createCustomToken.mockResolvedValue('custom-jwt-token-xyz');
      mockDocRef.set.mockResolvedValue(undefined);

      const result = await authService.register({
        email: 'test@tempera.com.br',
        password: 'Password123',
        displayName: 'Test User',
        culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
      });

      expect(mockFirebaseAuth.createUser).toHaveBeenCalledWith({
        email: 'test@tempera.com.br',
        password: 'Password123',
        displayName: 'Test User',
      });
      expect(mockFirestore.collection).toHaveBeenCalledWith('users');
      expect(mockCollection.doc).toHaveBeenCalledWith('user-uid-123');
      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          uid: 'user-uid-123',
          email: 'test@tempera.com.br',
          displayName: 'Test User',
          role: UserRole.USER,
        })
      );
      expect(result.customToken).toBe('custom-jwt-token-xyz');
      expect(result.user.uid).toBe('user-uid-123');
    });
  });

  describe('getOrCreateProfile', () => {
    it('deve retornar o perfil existente quando o documento já existe no Firestore', async () => {
      const existingProfile = {
        uid: 'user-uid-123',
        email: 'test@tempera.com.br',
        displayName: 'Existing Chef',
        role: UserRole.USER,
        culinaryLiteracyLevel: CulinaryLiteracyLevel.ADVANCED,
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => existingProfile,
      });

      const profile = await authService.getOrCreateProfile({
        uid: 'user-uid-123',
        email: 'test@tempera.com.br',
      } as any);

      expect(profile).toEqual(existingProfile);
      expect(mockDocRef.set).not.toHaveBeenCalled();
    });

    it('deve criar um perfil padrão no Firestore quando o documento não existe', async () => {
      mockDocRef.get.mockResolvedValue({
        exists: false,
      });
      mockFirebaseAuth.getUser.mockResolvedValue(mockUserRecord);
      mockDocRef.set.mockResolvedValue(undefined);

      const profile = await authService.getOrCreateProfile({
        uid: 'user-uid-123',
        email: 'test@tempera.com.br',
      } as any);

      expect(profile.uid).toBe('user-uid-123');
      expect(profile.role).toBe(UserRole.USER);
      expect(mockDocRef.set).toHaveBeenCalled();
    });
  });

  describe('updateProfile', () => {
    it('deve atualizar os campos permitidos no Firestore e retornar o perfil atualizado', async () => {
      const existingProfile = {
        uid: 'user-uid-123',
        email: 'test@tempera.com.br',
        displayName: 'Old Name',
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
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => existingProfile,
      });
      mockDocRef.set.mockResolvedValue(undefined);

      const updated = await authService.updateProfile('user-uid-123', {
        displayName: 'Updated Name',
        dietaryRestrictions: ['gluten', 'lactose'],
        accessibilitySettings: {
          voiceControlEnabled: true,
        },
      });

      expect(updated.displayName).toBe('Updated Name');
      expect(updated.dietaryRestrictions).toEqual(['gluten', 'lactose']);
      expect(updated.accessibilitySettings.voiceControlEnabled).toBe(true);
      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'Updated Name',
          dietaryRestrictions: ['gluten', 'lactose'],
        }),
        { merge: true }
      );
    });

    it('deve lançar erro se o perfil não existir no Firestore', async () => {
      mockDocRef.get.mockResolvedValue({ exists: false });

      await expect(
        authService.updateProfile('non-existent-uid', { displayName: 'New' })
      ).rejects.toThrow('Perfil de usuário não encontrado.');
    });
  });
});
