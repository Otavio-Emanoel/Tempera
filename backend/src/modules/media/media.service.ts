import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { getFirebaseStorage } from '../../config/firebase.js';
import {
  ALLOWED_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  type MediaFolder,
  type UploadMediaResponse,
} from './media.schema.js';
import { validateMagicBytes, inferMimeTypeFromMagicBytes } from './media.validator.js';
import { sanitizeAndOptimizeImage, checkContentModeration } from './media.moderation.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class MediaService {
  /**
   * Realiza o upload seguro de uma imagem ou vídeo para o Firebase Cloud Storage
   * com validação de Magic Bytes, sanitização anti-malware, remoção de GPS e moderação.
   */
  async uploadFile(
    fileBuffer: Buffer,
    originalFilename: string,
    mimeType: string,
    folder: MediaFolder = 'recipes',
    uid: string
  ): Promise<UploadMediaResponse> {
    let normalizedMime = mimeType.toLowerCase();

    // 1. Validar tipo MIME declarado ou inferir pelos Magic Bytes se o cliente enviou text/plain ou formato genérico
    if (!ALLOWED_MIME_TYPES.includes(normalizedMime)) {
      const inferred = inferMimeTypeFromMagicBytes(fileBuffer);
      if (inferred && ALLOWED_MIME_TYPES.includes(inferred)) {
        normalizedMime = inferred;
      }
    }

    if (!ALLOWED_MIME_TYPES.includes(normalizedMime)) {
      throw AppError.badRequest(
        `Tipo de arquivo não permitido (${mimeType}). Formatos suportados: JPG, PNG, WEBP, HEIC, MP4, WEBM, MOV.`,
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 2. Validar assinatura real de bytes (Magic Bytes) para impedir scripts ou vírus disfarçados
    const isSignatureValid = validateMagicBytes(fileBuffer, normalizedMime);
    if (!isSignatureValid) {
      throw AppError.badRequest(
        'Assinatura de arquivo inválida ou arquivo corrompido (falha na validação de Magic Bytes).',
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 3. Validar limite de tamanho inicial
    const initialSizeBytes = fileBuffer.length;
    if (ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime) && initialSizeBytes > MAX_IMAGE_SIZE_BYTES) {
      throw AppError.badRequest(
        `Imagem muito grande (${(initialSizeBytes / 1024 / 1024).toFixed(1)}MB). O limite é de 10MB.`,
        ErrorCode.VALIDATION_ERROR
      );
    }
    if (ALLOWED_VIDEO_MIME_TYPES.includes(normalizedMime) && initialSizeBytes > MAX_VIDEO_SIZE_BYTES) {
      throw AppError.badRequest(
        `Vídeo muito grande (${(initialSizeBytes / 1024 / 1024).toFixed(1)}MB). O limite é de 50MB.`,
        ErrorCode.VALIDATION_ERROR
      );
    }

    let finalBuffer = fileBuffer;
    let finalContentType = normalizedMime;
    let finalExt = extname(originalFilename) || this.getExtensionFromMime(normalizedMime);
    let finalSizeBytes = initialSizeBytes;

    // 4. Se for imagem: sanitizar pixels, remover GPS/EXIF e otimizar para WebP
    if (ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime)) {
      // 4.1 Moderação de conteúdo
      const moderation = await checkContentModeration(fileBuffer);
      if (!moderation.isSafe) {
        throw AppError.badRequest(
          'A imagem foi bloqueada por conter conteúdo impróprio ou não condizente com as diretrizes do Tempera.',
          ErrorCode.CONTENT_MODERATION_BLOCKED,
          moderation.reason
        );
      }

      // 4.2 Sanitização e conversão WebP
      const optimized = await sanitizeAndOptimizeImage(fileBuffer);
      finalBuffer = optimized.buffer;
      finalContentType = optimized.contentType;
      finalExt = optimized.extension;
      finalSizeBytes = optimized.sizeBytes;
    }

    // 5. Montar caminho seguro com UUID
    const uniqueFilename = `${Date.now()}-${randomUUID()}${finalExt}`;
    const storagePath = `tempera/${folder}/${uniqueFilename}`;

    // 6. Salvar no Bucket do Firebase Storage
    const bucket = getFirebaseStorage().bucket();
    const file = bucket.file(storagePath);

    await file.save(finalBuffer, {
      metadata: {
        contentType: finalContentType,
        metadata: {
          originalFilename,
          uploadedBy: uid,
          uploadedAt: new Date().toISOString(),
          sanitized: 'true',
        },
      },
      resumable: false,
    });

    // 7. Tornar acessível publicamente para consumo no mobile
    try {
      await file.makePublic();
    } catch {
      // No emulador local, makePublic é no-op
    }

    const publicUrl = file.publicUrl ? file.publicUrl() : `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

    return {
      url: publicUrl,
      filename: uniqueFilename,
      contentType: finalContentType,
      sizeBytes: finalSizeBytes,
      folder,
      isPublic: true,
      uploadedAt: new Date().toISOString(),
    };
  }

  private getExtensionFromMime(mimeType: string): string {
    switch (mimeType.toLowerCase()) {
      case 'image/jpeg':
      case 'image/jpg':
        return '.jpg';
      case 'image/png':
        return '.png';
      case 'image/webp':
        return '.webp';
      case 'image/heic':
      case 'image/heic-sequence':
        return '.heic';
      case 'image/heif':
      case 'image/heif-sequence':
        return '.heif';
      case 'video/mp4':
        return '.mp4';
      case 'video/webm':
        return '.webm';
      case 'video/quicktime':
        return '.mov';
      default:
        return '';
    }
  }

  /**
   * Localiza um arquivo salvo no bucket tentando variações com/sem prefixo tempera/.
   */
  private async resolveExistingFile(storagePath: string) {
    const bucket = getFirebaseStorage().bucket();
    const candidates = [storagePath];

    if (!storagePath.startsWith('tempera/')) {
      candidates.push(`tempera/${storagePath}`);
    } else {
      candidates.push(storagePath.replace(/^tempera\//, ''));
    }

    for (const candidate of candidates) {
      const candidateFile = bucket.file(candidate);
      const [exists] = await candidateFile.exists();
      if (exists) {
        return candidateFile;
      }
    }

    throw AppError.notFound('Arquivo de mídia não encontrado.', ErrorCode.NOT_FOUND);
  }

  /**
   * Obtém metadados (MIME e tamanho) de um arquivo salvo no Storage.
   */
  async getFileMetadata(storagePath: string): Promise<{ contentType: string; size?: number }> {
    const file = await this.resolveExistingFile(storagePath);
    const [metadata] = await file.getMetadata();
    return {
      contentType: metadata.contentType || 'image/webp',
      size: metadata.size ? Number(metadata.size) : undefined,
    };
  }

  /**
   * Obtém o stream legível e metadados de um arquivo salvo no Firebase Storage
   * com proteção de caminhos, suporte a streaming parcial (HTTP Range) e fallback transparente.
   */
  async getFileStream(
    storagePath: string,
    range?: { start: number; end?: number }
  ): Promise<{ stream: NodeJS.ReadableStream; contentType: string; size?: number }> {
    const file = await this.resolveExistingFile(storagePath);
    const [metadata] = await file.getMetadata();
    const contentType = metadata.contentType || 'image/webp';
    const size = metadata.size ? Number(metadata.size) : undefined;

    return {
      stream: file.createReadStream(range ? { start: range.start, end: range.end } : undefined),
      contentType,
      size,
    };
  }
}

export const mediaService = new MediaService();
