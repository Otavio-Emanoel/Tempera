import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MediaService } from './media.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';

vi.mock('../../config/firebase.js', () => ({
  getFirebaseStorage: vi.fn(),
}));

describe('MediaService', () => {
  let mediaService: MediaService;

  const mockFile = {
    save: vi.fn().mockResolvedValue(undefined),
    makePublic: vi.fn().mockResolvedValue(undefined),
    publicUrl: vi.fn().mockReturnValue('https://storage.googleapis.com/tempera-b2025.appspot.com/tempera/recipes/test.jpg'),
  };

  const mockBucket = {
    name: 'tempera-b2025.appspot.com',
    file: vi.fn().mockReturnValue(mockFile),
  };

  const mockStorage = {
    bucket: vi.fn().mockReturnValue(mockBucket),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mediaService = new MediaService();
    vi.mocked(firebaseConfig.getFirebaseStorage).mockReturnValue(mockStorage as any);
  });

  describe('uploadFile', () => {
    it('deve realizar upload de uma imagem válida e retornar os metadados com URL', async () => {
      const buffer = Buffer.from('fake-image-bytes');
      const result = await mediaService.uploadFile(
        buffer,
        'minha-receita.png',
        'image/png',
        'recipes',
        'user-123'
      );

      expect(result.contentType).toBe('image/png');
      expect(result.folder).toBe('recipes');
      expect(result.url).toContain('https://storage.googleapis.com');
      expect(mockFile.save).toHaveBeenCalled();
      expect(mockFile.makePublic).toHaveBeenCalled();
    });

    it('deve realizar upload de um vídeo válido para a pasta steps', async () => {
      const buffer = Buffer.from('fake-video-bytes');
      const result = await mediaService.uploadFile(
        buffer,
        'passo-corte.mp4',
        'video/mp4',
        'steps',
        'user-123'
      );

      expect(result.contentType).toBe('video/mp4');
      expect(result.folder).toBe('steps');
    });

    it('deve rejeitar tipos MIME não permitidos', async () => {
      const buffer = Buffer.from('fake-pdf');
      await expect(
        mediaService.uploadFile(buffer, 'document.pdf', 'application/pdf', 'recipes', 'user-123')
      ).rejects.toThrow(AppError);
    });

    it('deve rejeitar imagens maiores que 10MB', async () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB
      await expect(
        mediaService.uploadFile(largeBuffer, 'huge.jpg', 'image/jpeg', 'recipes', 'user-123')
      ).rejects.toThrow(AppError);
    });
  });
});
