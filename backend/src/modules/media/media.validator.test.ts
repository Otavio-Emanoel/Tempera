import { describe, it, expect } from 'vitest';
import { validateMagicBytes, inferMimeTypeFromMagicBytes } from './media.validator.js';

describe('Media Security Validator (validateMagicBytes)', () => {
  it('deve rejeitar buffers nulos ou com menos de 12 bytes', () => {
    expect(validateMagicBytes(null as any, 'image/jpeg')).toBe(false);
    expect(validateMagicBytes(Buffer.from([]), 'image/jpeg')).toBe(false);
    expect(validateMagicBytes(Buffer.from([0xff, 0xd8]), 'image/jpeg')).toBe(false);
  });

  it('deve validar magic bytes válidos para JPEG/JPG (FF D8 FF)', () => {
    const validJpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    expect(validateMagicBytes(validJpeg, 'image/jpeg')).toBe(true);
    expect(validateMagicBytes(validJpeg, 'image/jpg')).toBe(true);

    const invalidJpeg = Buffer.from([
      0x00, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    expect(validateMagicBytes(invalidJpeg, 'image/jpeg')).toBe(false);
  });

  it('deve validar magic bytes válidos para PNG (89 50 4E 47 0D 0A 1A 0A)', () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(validateMagicBytes(validPng, 'image/png')).toBe(true);

    const invalidPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x48, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(validateMagicBytes(invalidPng, 'image/png')).toBe(false);
  });

  it('deve validar magic bytes válidos para WebP (RIFF....WEBP)', () => {
    // RIFF (0x52, 0x49, 0x46, 0x46) + 4 bytes tamanho + WEBP (0x57, 0x45, 0x42, 0x50)
    const validWebp = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(validateMagicBytes(validWebp, 'image/webp')).toBe(true);

    const invalidWebp = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x58,
    ]);
    expect(validateMagicBytes(invalidWebp, 'image/webp')).toBe(false);
  });

  it('deve validar magic bytes para vídeos MP4 e QuickTime (ftyp ou moov)', () => {
    // ftyp at offset 4
    const validFtypMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32,
    ]);
    expect(validateMagicBytes(validFtypMp4, 'video/mp4')).toBe(true);
    expect(validateMagicBytes(validFtypMp4, 'video/quicktime')).toBe(true);

    // moov at offset 4
    const validMoovMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x6d, 0x6f, 0x6f, 0x76, 0x00, 0x00, 0x00, 0x00,
    ]);
    expect(validateMagicBytes(validMoovMp4, 'video/mp4')).toBe(true);
  });

  it('deve validar magic bytes para vídeo WebM (1A 45 DF A3)', () => {
    const validWebm = Buffer.from([
      0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1f,
    ]);
    expect(validateMagicBytes(validWebm, 'video/webm')).toBe(true);

    const invalidWebm = Buffer.from([
      0x1a, 0x45, 0xdf, 0xa4, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1f,
    ]);
    expect(validateMagicBytes(invalidWebm, 'video/webm')).toBe(false);
  });

  it('deve validar magic bytes para fotos de iPhone (HEIC e HEIF)', () => {
    // ftyp at offset 4 with major brand 'heic' (0x68, 0x65, 0x69, 0x63)
    const validHeic = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0x00, 0x00, 0x00, 0x00,
    ]);
    expect(validateMagicBytes(validHeic, 'image/heic')).toBe(true);
    expect(validateMagicBytes(validHeic, 'image/heic-sequence')).toBe(true);

    // ftyp with 'mif1' brand (common HEIF standard)
    const validHeif = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31, 0x00, 0x00, 0x00, 0x00,
    ]);
    expect(validateMagicBytes(validHeif, 'image/heif')).toBe(true);

    // ftyp with 'mp42' brand (vídeo MP4 tentando se passar por HEIC)
    const fakeHeicMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32, 0x00, 0x00, 0x00, 0x00,
    ]);
    expect(validateMagicBytes(fakeHeicMp4, 'image/heic')).toBe(false);

    // buffer sem ftyp
    const invalidHeic = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x00, 0x00, 0x00, 0x00, 0x68, 0x65, 0x69, 0x63, 0x00, 0x00, 0x00, 0x00,
    ]);
    expect(validateMagicBytes(invalidHeic, 'image/heic')).toBe(false);
  });

  it('deve rejeitar tipos MIME não suportados ou scripts maliciosos disfarçados', () => {
    const phpScript = Buffer.from('<?php echo "pwned"; ?>');
    expect(validateMagicBytes(phpScript, 'image/jpeg')).toBe(false);
    expect(validateMagicBytes(phpScript, 'image/png')).toBe(false);
    expect(validateMagicBytes(phpScript, 'image/heic')).toBe(false);
    expect(validateMagicBytes(phpScript, 'application/x-php')).toBe(false);
  });

  describe('inferMimeTypeFromMagicBytes', () => {
    it('deve inferir corretamente os tipos MIME a partir de buffers reais', () => {
      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
      const webpBuffer = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
      const heicBuffer = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]);
      const heifBuffer = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31]);
      const mp4Buffer = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
      const webmBuffer = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1f]);

      expect(inferMimeTypeFromMagicBytes(jpegBuffer)).toBe('image/jpeg');
      expect(inferMimeTypeFromMagicBytes(pngBuffer)).toBe('image/png');
      expect(inferMimeTypeFromMagicBytes(webpBuffer)).toBe('image/webp');
      expect(inferMimeTypeFromMagicBytes(heicBuffer)).toBe('image/heic');
      expect(inferMimeTypeFromMagicBytes(heifBuffer)).toBe('image/heic');
      expect(inferMimeTypeFromMagicBytes(mp4Buffer)).toBe('video/mp4');
      expect(inferMimeTypeFromMagicBytes(webmBuffer)).toBe('video/webm');
    });

    it('deve retornar null para buffers menores que 12 bytes ou texto puro', () => {
      expect(inferMimeTypeFromMagicBytes(Buffer.from('short'))).toBeNull();
      expect(inferMimeTypeFromMagicBytes(Buffer.from('Hello world this is plain text'))).toBeNull();
    });
  });
});
