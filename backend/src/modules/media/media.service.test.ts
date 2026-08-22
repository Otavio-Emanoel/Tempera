import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MediaService } from './media.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import * as moderationModule from './media.moderation.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

vi.mock('../../config/firebase.js', () => ({
  getFirebaseStorage: vi.fn(),
}));

vi.mock('./media.moderation.js', () => ({
  sanitizeAndOptimizeImage: vi.fn(),
  checkContentModeration: vi.fn(),
}));

describe('MediaService', () => {
  let mediaService: MediaService;

  const mockFile = {
    save: vi.fn().mockResolvedValue(undefined),
    makePublic: vi.fn().mockResolvedValue(undefined),
    publicUrl: vi.fn().mockReturnValue('https://storage.googleapis.com/tempera-b2025.appspot.com/tempera/recipes/test.webp'),
  };

  const mockBucket = {
    name: 'tempera-b2025.appspot.com',
    file: vi.fn().mockReturnValue(mockFile),
  };

  const mockStorage = {
    bucket: vi.fn().mockReturnValue(mockBucket),
  };

  // Buffer com Magic Bytes válidos de PNG: 89 50 4E 47 0D 0A 1A 0A 00 00 00 0D
  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);

  // Buffer com Magic Bytes válidos de MP4 (ftyp): 00 00 00 18 66 74 79 70 69 73 6F 6D
  const validMp4Buffer = Buffer.from([
    0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
  ]);

  beforeEach(() => {
    vi.clearAllMocks();
    mediaService = new MediaService();
    vi.mocked(firebaseConfig.getFirebaseStorage).mockReturnValue(mockStorage as any);

    vi.mocked(moderationModule.checkContentModeration).mockResolvedValue({ isSafe: true });
    vi.mocked(moderationModule.sanitizeAndOptimizeImage).mockResolvedValue({
      buffer: Buffer.from('optimized-webp-bytes'),
      contentType: 'image/webp',
      extension: '.webp',
      sizeBytes: 100,
    });
  });

  describe('uploadFile', () => {
    it('deve validar Magic Bytes, sanitizar com Sharp e salvar imagem como WebP', async () => {
      const result = await mediaService.uploadFile(
        validPngBuffer,
        'minha-receita.png',
        'image/png',
        'recipes',
        'user-123'
      );

      expect(result.contentType).toBe('image/webp');
      expect(result.folder).toBe('recipes');
      expect(result.url).toContain('https://storage.googleapis.com');
      expect(moderationModule.checkContentModeration).toHaveBeenCalled();
      expect(moderationModule.sanitizeAndOptimizeImage).toHaveBeenCalled();
      expect(mockFile.save).toHaveBeenCalled();
    });

    it('deve realizar upload de um vídeo MP4 com assinatura ftyp válida', async () => {
      const result = await mediaService.uploadFile(
        validMp4Buffer,
        'passo-corte.mp4',
        'video/mp4',
        'steps',
        'user-123'
      );

      expect(result.contentType).toBe('video/mp4');
      expect(result.folder).toBe('steps');
    });

    it('deve rejeitar arquivo falsificado com Magic Bytes inválidos', async () => {
      const fakeBuffer = Buffer.from('<?php echo "malware"; ?> 12345678');
      await expect(
        mediaService.uploadFile(fakeBuffer, 'malware.png', 'image/png', 'recipes', 'user-123')
      ).rejects.toThrow('Magic Bytes');
    });

    it('deve rejeitar imagem caso a moderação de conteúdo identifique conteúdo impróprio', async () => {
      vi.mocked(moderationModule.checkContentModeration).mockResolvedValue({
        isSafe: false,
        reason: 'Conteúdo adulto detectado.',
      });

      await expect(
        mediaService.uploadFile(validPngBuffer, 'foto.png', 'image/png', 'recipes', 'user-123')
      ).rejects.toThrow(AppError);
    });

    it('deve rejeitar imagens maiores que 10MB', async () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB
      // Preenche os primeiros bytes com cabeçalho PNG válido
      validPngBuffer.copy(largeBuffer, 0, 0, 12);

      await expect(
        mediaService.uploadFile(largeBuffer, 'huge.png', 'image/png', 'recipes', 'user-123')
      ).rejects.toThrow(AppError);
    });
  });
});
