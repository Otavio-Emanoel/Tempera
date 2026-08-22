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
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class MediaService {
  /**
   * Realiza o upload seguro de uma imagem ou vídeo para o Firebase Cloud Storage.
   */
  async uploadFile(
    fileBuffer: Buffer,
    originalFilename: string,
    mimeType: string,
    folder: MediaFolder = 'recipes',
    uid: string
  ): Promise<UploadMediaResponse> {
    // 1. Validar tipo MIME permitido
    if (!ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase())) {
      throw AppError.badRequest(
        `Tipo de arquivo não permitido (${mimeType}). Formatos suportados: JPG, PNG, WEBP, MP4, WEBM, MOV.`,
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 2. Validar tamanho máximo de acordo com o tipo
    const sizeBytes = fileBuffer.length;
    if (ALLOWED_IMAGE_MIME_TYPES.includes(mimeType) && sizeBytes > MAX_IMAGE_SIZE_BYTES) {
      throw AppError.badRequest(
        `Imagem muito grande (${(sizeBytes / 1024 / 1024).toFixed(1)}MB). O limite é de 10MB.`,
        ErrorCode.VALIDATION_ERROR
      );
    }
    if (ALLOWED_VIDEO_MIME_TYPES.includes(mimeType) && sizeBytes > MAX_VIDEO_SIZE_BYTES) {
      throw AppError.badRequest(
        `Vídeo muito grande (${(sizeBytes / 1024 / 1024).toFixed(1)}MB). O limite é de 50MB.`,
        ErrorCode.VALIDATION_ERROR
      );
    }

    // 3. Montar caminho único seguro
    const ext = extname(originalFilename) || this.getExtensionFromMime(mimeType);
    const uniqueFilename = `${Date.now()}-${randomUUID()}${ext}`;
    const storagePath = `tempera/${folder}/${uniqueFilename}`;

    // 4. Salvar no Bucket do Firebase Storage
    const bucket = getFirebaseStorage().bucket();
    const file = bucket.file(storagePath);

    await file.save(fileBuffer, {
      metadata: {
        contentType: mimeType,
        metadata: {
          originalFilename,
          uploadedBy: uid,
          uploadedAt: new Date().toISOString(),
        },
      },
      resumable: false,
    });

    // 5. Tornar acessível publicamente para consumo no mobile
    try {
      await file.makePublic();
    } catch {
      // No emulador local, makePublic pode ser no-op
    }

    const publicUrl = file.publicUrl ? file.publicUrl() : `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

    return {
      url: publicUrl,
      filename: uniqueFilename,
      contentType: mimeType,
      sizeBytes,
      folder,
      isPublic: true,
      uploadedAt: new Date().toISOString(),
    };
  }

  private getExtensionFromMime(mimeType: string): string {
    switch (mimeType.toLowerCase()) {
      case 'image/jpeg':
        return '.jpg';
      case 'image/png':
        return '.png';
      case 'image/webp':
        return '.webp';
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
}

export const mediaService = new MediaService();
