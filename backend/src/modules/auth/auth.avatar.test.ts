import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from './auth.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import * as moderationModule from '../media/media.moderation.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
  getFirebaseAuth: vi.fn(),
  getFirebaseStorage: vi.fn(),
}));

vi.mock('../media/media.moderation.js', () => ({
  optimizeAvatarImage: vi.fn(),
  sanitizeAndOptimizeImage: vi.fn(),
  checkContentModeration: vi.fn(),
}));

describe('AuthService — Foto de Perfil (Avatar)', () => {
  let authService: AuthService;

  const mockFile = {
    save: vi.fn().mockResolvedValue(undefined),
    makePublic: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
    publicUrl: vi.fn().mockReturnValue('https://storage.googleapis.com/tempera-bucket/tempera/avatars/u1-123.webp'),
  };

  const mockBucket = {
    name: 'tempera-bucket',
    file: vi.fn().mockReturnValue(mockFile),
  };

  const mockStorage = {
    bucket: vi.fn().mockReturnValue(mockBucket),
  };

  const mockUserDoc = {
    exists: true,
    data: vi.fn().mockReturnValue({
      uid: 'u1',
      email: 'teste@tempera.app',
      displayName: 'Chef Teste',
      photoURL: 'https://storage.googleapis.com/tempera-bucket/tempera/avatars/u1-old.webp',
    }),
  };

  const mockUserRef = {
    get: vi.fn().mockResolvedValue(mockUserDoc),
    set: vi.fn().mockResolvedValue(undefined),
  };

  const mockDb = {
    collection: vi.fn().mockReturnValue({
      doc: vi.fn().mockReturnValue(mockUserRef),
    }),
  };

  const mockAuth = {
    updateUser: vi.fn().mockResolvedValue(undefined),
  };

  // Buffer com Magic Bytes válidos de PNG: 89 50 4E 47 0D 0A 1A 0A 00 00 00 0D
  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);

  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService();
    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
    vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue(mockAuth as any);
    vi.mocked(firebaseConfig.getFirebaseStorage).mockReturnValue(mockStorage as any);

    vi.mocked(moderationModule.checkContentModeration).mockResolvedValue({ isSafe: true });
    vi.mocked(moderationModule.optimizeAvatarImage).mockResolvedValue({
      buffer: Buffer.from('optimized-avatar-bytes'),
      contentType: 'image/webp',
      extension: '.webp',
      sizeBytes: 150,
    });
  });

  describe('uploadAvatar', () => {
    it('deve validar Magic Bytes, sanitizar com Sharp para 512x512 WebP, deletar foto antiga e atualizar Firestore', async () => {
      const result = await authService.uploadAvatar(
        'u1',
        validPngBuffer,
        'image/png',
        'perfil.png'
      );

      expect(moderationModule.checkContentModeration).toHaveBeenCalledWith(validPngBuffer);
      expect(moderationModule.optimizeAvatarImage).toHaveBeenCalledWith(validPngBuffer);

      // Deve ter tentado deletar foto antiga
      expect(mockBucket.file).toHaveBeenCalledWith('tempera/avatars/u1-old.webp');
      expect(mockFile.delete).toHaveBeenCalled();

      // Salva a nova foto
      expect(mockFile.save).toHaveBeenCalled();
      expect(result.photoURL).toContain('tempera/avatars/');
      expect(mockUserRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          photoURL: expect.stringContaining('tempera/avatars/'),
        }),
        { merge: true }
      );
      expect(mockAuth.updateUser).toHaveBeenCalledWith('u1', {
        photoURL: expect.stringContaining('tempera/avatars/'),
      });
    });

    it('deve rejeitar arquivos que não sejam imagens permitidas', async () => {
      await expect(
        authService.uploadAvatar('u1', Buffer.from('script malicioso'), 'application/javascript', 'hack.js')
      ).rejects.toThrow(AppError);
    });

    it('deve rejeitar imagem com Magic Bytes inválidos', async () => {
      const fakePngBuffer = Buffer.from('PNG falso que na verdade é texto executável');
      await expect(
        authService.uploadAvatar('u1', fakePngBuffer, 'image/png', 'fake.png')
      ).rejects.toThrow('Magic Bytes');
    });

    it('deve rejeitar imagens maiores que 5MB', async () => {
      const oversizedBuffer = Buffer.alloc(6 * 1024 * 1024); // 6MB
      oversizedBuffer[0] = 0x89;
      oversizedBuffer[1] = 0x50;
      oversizedBuffer[2] = 0x4e;
      oversizedBuffer[3] = 0x47;
      oversizedBuffer[4] = 0x0d;
      oversizedBuffer[5] = 0x0a;
      oversizedBuffer[6] = 0x1a;
      oversizedBuffer[7] = 0x0a;

      await expect(
        authService.uploadAvatar('u1', oversizedBuffer, 'image/png', 'enorme.png')
      ).rejects.toThrow('muito grande');
    });

    it('deve rejeitar imagens reprovadas pela moderação de conteúdo', async () => {
      vi.mocked(moderationModule.checkContentModeration).mockResolvedValueOnce({
        isSafe: false,
        reason: 'NSFW bloqueado',
      });

      await expect(
        authService.uploadAvatar('u1', validPngBuffer, 'image/png', 'perfil.png')
      ).rejects.toThrow('conteúdo impróprio');
    });
  });

  describe('removeAvatar', () => {
    it('deve remover foto antiga do bucket e definir photoURL como null no Firestore', async () => {
      const result = await authService.removeAvatar('u1');

      expect(mockBucket.file).toHaveBeenCalledWith('tempera/avatars/u1-old.webp');
      expect(mockFile.delete).toHaveBeenCalled();
      expect(mockUserRef.set).toHaveBeenCalledWith(
        expect.objectContaining({
          photoURL: null,
        }),
        { merge: true }
      );
      expect(mockAuth.updateUser).toHaveBeenCalledWith('u1', { photoURL: null });
      expect(result.message).toContain('removida com sucesso');
    });
  });
});
