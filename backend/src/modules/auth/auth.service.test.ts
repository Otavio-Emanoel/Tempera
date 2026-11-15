import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from './auth.service.js';
import { UserRole, CulinaryLiteracyLevel } from './auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';
import type { DecodedIdToken } from 'firebase-admin/auth';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
  getFirebaseAuth: vi.fn(),
}));

vi.mock('../../config/env.js', () => ({
  env: {
    FIREBASE_WEB_API_KEY: 'test-web-api-key',
  },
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
        lgpdConsent: {
          termsAccepted: true,
          privacyAccepted: true,
          sensitiveHealthDataConsent: true,
          aiPersonalizationConsent: true,
          termsVersion: '1.0.0',
        },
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
          subscription: expect.objectContaining({
            tier: 'FREE',
            active: true,
          }),
          lgpdConsent: expect.objectContaining({
            termsAccepted: true,
            privacyAccepted: true,
            sensitiveHealthDataConsent: true,
            aiPersonalizationConsent: true,
            termsVersion: '1.0.0',
          }),
        })
      );
      expect(result.customToken).toBe('custom-jwt-token-xyz');
      expect(result.user.uid).toBe('user-uid-123');
      expect(result.user.subscription?.tier).toBe('FREE');
      expect(result.user.lgpdConsent?.termsVersion).toBe('1.0.0');
    });

    it('deve lançar AppError com AUTH_EMAIL_ALREADY_IN_USE se o e-mail já existir', async () => {
      const firebaseError = Object.assign(new Error('The email address is already in use'), {
        code: 'auth/email-already-exists',
      });
      mockFirebaseAuth.createUser.mockRejectedValue(firebaseError);

      await expect(
        authService.register({
          email: 'duplicate@tempera.com.br',
          password: 'Password123',
          culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('login', () => {
    it('deve validar a senha com a API do Firebase e retornar tokens se correto', async () => {
      // Mock global fetch para simular Identity Toolkit API
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          idToken: 'firebase-id-token',
          refreshToken: 'firebase-refresh-token',
          localId: 'user-uid-123',
        }),
      });

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => ({
          uid: 'user-uid-123',
          email: 'test@tempera.com.br',
          role: UserRole.USER,
        }),
      });
      mockFirebaseAuth.createCustomToken.mockResolvedValue('custom-jwt-token');

      const result = await authService.login({
        email: 'test@tempera.com.br',
        password: 'CorrectPassword123',
      });

      expect(global.fetch).toHaveBeenCalled();
      expect(result.idToken).toBe('firebase-id-token');
      expect(result.customToken).toBe('custom-jwt-token');
      expect(result.user.uid).toBe('user-uid-123');
    });

    it('deve lançar erro AUTH_INVALID_CREDENTIALS se a senha estiver incorreta', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: { message: 'INVALID_LOGIN_CREDENTIALS' },
        }),
      });

      await expect(
        authService.login({
          email: 'test@tempera.com.br',
          password: 'WrongPassword',
        })
      ).rejects.toThrow(AppError);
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
      } as DecodedIdToken);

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
      } as DecodedIdToken);

      expect(profile.uid).toBe('user-uid-123');
      expect(profile.role).toBe(UserRole.USER);
      expect(profile.subscription?.tier).toBe('FREE');
      expect(profile.lgpdConsent?.termsAccepted).toBe(true);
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
      expect(updated.accessibilitySettings?.voiceControlEnabled).toBe(true);
      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'Updated Name',
          dietaryRestrictions: ['gluten', 'lactose'],
        }),
        { merge: true }
      );
    });

    it('deve lançar AppError se o perfil não existir no Firestore', async () => {
      mockDocRef.get.mockResolvedValue({ exists: false });

      await expect(
        authService.updateProfile('non-existent-uid', { displayName: 'New' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('LGPD rights (consent, exportUserData, deleteAccount)', () => {
    it('deve revogar consentimento de dados sensíveis e limpar doenças, dietas, restrições e aversões', async () => {
      const existingProfile = {
        uid: 'user-uid-123',
        email: 'test@tempera.com.br',
        displayName: 'Chef LGPD',
        role: UserRole.USER,
        culinaryLiteracyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
        diseases: ['diabetes', 'hipertensao'],
        diets: ['low-carb'],
        dietaryRestrictions: ['gluten', 'lactose'],
        textureAversions: ['pastoso'],
        createdAt: '2026-01-01T00:00:00.000Z',
        lgpdConsent: {
          termsAccepted: true,
          privacyAccepted: true,
          sensitiveHealthDataConsent: true,
          aiPersonalizationConsent: true,
          termsVersion: '1.0.0',
          acceptedAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          revokedAt: null,
        },
      };

      mockDocRef.get.mockResolvedValue({
        exists: true,
        data: () => existingProfile,
      });
      mockDocRef.set.mockResolvedValue(undefined);

      const res = await authService.updateConsent('user-uid-123', {
        sensitiveHealthDataConsent: false,
      });

      expect(res.lgpdConsent.sensitiveHealthDataConsent).toBe(false);
      expect(res.lgpdConsent.revokedAt).toBeTruthy();
      expect(res.profile.diseases).toEqual([]);
      expect(res.profile.diets).toEqual([]);
      expect(res.profile.dietaryRestrictions).toEqual([]);
      expect(res.profile.textureAversions).toEqual([]);
      expect(mockDocRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          diseases: [],
          diets: [],
          dietaryRestrictions: [],
          textureAversions: [],
        }),
        { merge: true }
      );
    });

    it('deve exportar perfil, consentimento e coleções do titular em JSON estruturado (Art. 18, V)', async () => {
      const subDoc = { id: 'item-1', data: () => ({ recipeId: 'rec-1' }) };
      const userDocRef = {
        get: vi.fn().mockResolvedValue({
          exists: true,
          data: () => ({
            uid: 'user-uid-123',
            email: 'test@tempera.com.br',
            displayName: 'Chef Export',
            photoURL: null,
            lgpdConsent: { termsAccepted: true, termsVersion: '1.0.0' },
          }),
        }),
        collection: vi.fn().mockReturnValue({
          get: vi.fn().mockResolvedValue({ docs: [subDoc] }),
        }),
      };

      const whereQuery = {
        where: vi.fn().mockReturnValue({
          get: vi.fn().mockResolvedValue({ docs: [] }),
        }),
      };

      vi.mocked(firebaseConfig.getDb).mockReturnValue({
        collection: vi.fn((name: string) =>
          name === 'users' ? { doc: vi.fn().mockReturnValue(userDocRef) } : whereQuery
        ),
        collectionGroup: vi.fn().mockReturnValue(whereQuery),
      } as any);

      const exported = await authService.exportUserData('user-uid-123');

      expect(exported.metadata.legalBasis).toContain('LGPD');
      expect(exported.profile.uid).toBe('user-uid-123');
      expect(exported.collections.favorites).toHaveLength(1);
      expect(exported.collections.history).toHaveLength(1);
    });

    it('deve excluir conta, subcoleções, receitas autorais e anonimizar pagamentos (Art. 18, VI)', async () => {
      const deleteSubDoc = vi.fn().mockResolvedValue(undefined);
      const deleteReviewDoc = vi.fn().mockResolvedValue(undefined);
      const deleteRecipeDoc = vi.fn().mockResolvedValue(undefined);
      const deleteUserDoc = vi.fn().mockResolvedValue(undefined);
      const setAnonymizedPayment = vi.fn().mockResolvedValue(undefined);
      const deleteAuthUser = vi.fn().mockResolvedValue(undefined);

      const userDocRef = {
        get: vi.fn().mockResolvedValue({
          exists: true,
          data: () => ({
            uid: 'user-uid-123',
            photoURL: null,
          }),
        }),
        delete: deleteUserDoc,
        collection: vi.fn().mockReturnValue({
          get: vi.fn().mockResolvedValue({
            docs: [{ id: 'sub-1', ref: { delete: deleteSubDoc } }],
          }),
        }),
      };

      const authoredRecipeDoc = {
        id: 'rec-user-1',
        ref: {
          delete: deleteRecipeDoc,
          collection: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({
              docs: [{ ref: { delete: deleteReviewDoc } }],
            }),
          }),
        },
      };

      const paymentDoc = {
        id: 'pay-1',
        ref: { set: setAnonymizedPayment },
      };

      vi.mocked(firebaseConfig.getDb).mockReturnValue({
        collection: vi.fn((name: string) => {
          if (name === 'users') return { doc: vi.fn().mockReturnValue(userDocRef) };
          if (name === 'recipes') {
            return {
              where: vi.fn().mockReturnValue({
                get: vi.fn().mockResolvedValue({ docs: [authoredRecipeDoc] }),
              }),
            };
          }
          if (name === 'payments') {
            return {
              where: vi.fn().mockReturnValue({
                get: vi.fn().mockResolvedValue({ docs: [paymentDoc] }),
              }),
            };
          }
          return { where: vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: [] }) }) };
        }),
        collectionGroup: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({ docs: [] }),
          }),
        }),
      } as any);

      vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue({
        ...mockFirebaseAuth,
        deleteUser: deleteAuthUser,
      } as any);

      const res = await authService.deleteAccount('user-uid-123');

      expect(res.deletedRecipesCount).toBe(1);
      expect(res.anonymizedPaymentsCount).toBe(1);
      expect(deleteSubDoc).toHaveBeenCalledTimes(5);
      expect(deleteReviewDoc).toHaveBeenCalledTimes(1);
      expect(deleteRecipeDoc).toHaveBeenCalledTimes(1);
      expect(setAnonymizedPayment).toHaveBeenCalledWith(
        expect.objectContaining({ uid: 'ANONYMIZED_LGPD' }),
        { merge: true }
      );
      expect(deleteUserDoc).toHaveBeenCalledTimes(1);
      expect(deleteAuthUser).toHaveBeenCalledWith('user-uid-123');
    });
  });

  describe('googleAuth', () => {
    it('deve autenticar via signInWithIdp, criar perfil no Firestore com lgpdConsent e retornar tokens', async () => {
      const prevFetch = globalThis.fetch;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          idToken: 'google-firebase-id-token',
          refreshToken: 'google-firebase-refresh-token',
          localId: 'google-uid-123',
          email: 'google@tempera.dev',
          displayName: 'Chef Google',
          photoUrl: 'https://example.com/avatar.png',
        }),
      } as Response);

      mockDocRef.get.mockResolvedValue({ exists: false });
      mockDocRef.set.mockResolvedValue(undefined);
      mockFirebaseAuth.createCustomToken.mockResolvedValue('custom-token-google');

      try {
        const res = await authService.googleAuth({
          idToken: 'fake-google-id-token-123456',
          lgpdConsent: {
            termsAccepted: true,
            privacyAccepted: true,
            sensitiveHealthDataConsent: true,
            aiPersonalizationConsent: true,
            termsVersion: '1.0.0',
          },
        });

        expect(res.idToken).toBe('google-firebase-id-token');
        expect(res.refreshToken).toBe('google-firebase-refresh-token');
        expect(res.customToken).toBe('custom-token-google');
        expect(res.user.email).toBe('google@tempera.dev');
        expect(res.user.lgpdConsent?.termsAccepted).toBe(true);
        expect(mockDocRef.set).toHaveBeenCalled();
      } finally {
        globalThis.fetch = prevFetch;
      }
    });

    it('deve rejeitar requisição sem token em produção (sem emulador)', async () => {
      const prevEmu = process.env.FIREBASE_AUTH_EMULATOR_HOST;
      delete process.env.FIREBASE_AUTH_EMULATOR_HOST;

      try {
        await expect(authService.googleAuth({})).rejects.toThrow(AppError);
      } finally {
        if (prevEmu !== undefined) process.env.FIREBASE_AUTH_EMULATOR_HOST = prevEmu;
      }
    });
  });
});
