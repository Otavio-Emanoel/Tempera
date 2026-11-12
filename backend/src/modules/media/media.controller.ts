import { extname } from 'node:path';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { mediaService } from './media.service.js';
import { ALLOWED_MIME_TYPES, uploadMediaFolderSchema, type MediaFolder } from './media.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

const EXTENSION_MIME_FALLBACKS: Record<string, string> = {
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.qt': 'video/quicktime',
  '.webm': 'video/webm',
};

/**
 * Normaliza MIME types genéricos enviados por clientes mobile/web (ex: application/octet-stream)
 * usando a extensão do arquivo original como fallback antes da validação de Magic Bytes.
 */
export function normalizeMediaMimeType(rawMime: string, filename: string): string {
  const mimeType = (rawMime || '').split(';')[0].trim().toLowerCase();
  if (mimeType && mimeType !== 'application/octet-stream' && mimeType !== 'text/plain') {
    return mimeType;
  }

  const ext = extname(filename || '').toLowerCase();
  return EXTENSION_MIME_FALLBACKS[ext] || mimeType;
}

/**
 * Faz o parse de um header HTTP Range ("bytes=start-end", "bytes=start-" ou "bytes=-suffix").
 */
export function parseByteRange(
  rangeHeader: string,
  totalSize: number
): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match || totalSize <= 0) return null;

  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return null;

  let start: number;
  let end: number;

  if (!rawStart) {
    // Formato "bytes=-N" (últimos N bytes)
    const suffixLength = Number(rawEnd);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(0, totalSize - suffixLength);
    end = totalSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Math.min(Number(rawEnd), totalSize - 1) : totalSize - 1;
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= totalSize) {
    return null;
  }

  return { start, end };
}

function getBaseUrl(request: FastifyRequest): string {
  const protocol =
    (request.headers['x-forwarded-proto'] as string) ||
    ((request.socket as any).encrypted ? 'https' : 'http');
  const host =
    (request.headers['x-forwarded-host'] as string) ||
    request.headers.host ||
    'localhost:3333';
  return `${protocol}://${host}`;
}

export async function uploadMediaHandler(request: FastifyRequest, reply: FastifyReply) {
  // Obter o arquivo multipart
  const data = await request.file();

  if (!data) {
    throw AppError.badRequest('Nenhum arquivo de mídia enviado.', ErrorCode.VALIDATION_ERROR);
  }

  const originalFilename = data.filename || 'media-file';
  const mimeType = normalizeMediaMimeType(data.mimetype || '', originalFilename);

  // Validar previamente o tipo MIME antes de alocar buffer de até 50MB na memória heap
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    data.file.resume();
    throw AppError.badRequest(
      `Tipo de arquivo não permitido (${data.mimetype}). Formatos suportados: JPG, PNG, WEBP, HEIC, MP4, WEBM, MOV.`,
      ErrorCode.VALIDATION_ERROR
    );
  }

  // Aceita pasta tanto via field multipart quanto por query string (?folder=steps)
  const queryFolder = (request.query as { folder?: string } | undefined)?.folder;
  const fieldFolder = (data.fields?.folder as { value?: string } | undefined)?.value;
  const folderParsed = uploadMediaFolderSchema.safeParse(fieldFolder || queryFolder || 'recipes');
  const folder: MediaFolder = folderParsed.success ? folderParsed.data : 'recipes';

  const buffer = await data.toBuffer();

  const result = await mediaService.uploadFile(
    buffer,
    originalFilename,
    mimeType,
    folder,
    request.user.uid
  );

  const baseUrl = getBaseUrl(request);
  result.url = `${baseUrl}/api/media/tempera/${folder}/${result.filename}`;

  return reply.status(201).send(result);
}

export async function getMediaHandler(request: FastifyRequest, reply: FastifyReply) {
  const wildcardPath = (request.params as { '*': string })['*'];
  if (!wildcardPath) {
    throw AppError.notFound('Caminho de mídia não especificado.', ErrorCode.NOT_FOUND);
  }

  // Prevenção contra Directory Traversal e decodificação correta de URLs
  const sanitizedPath = decodeURIComponent(wildcardPath).replace(/\.\./g, '');
  const rangeHeader = request.headers?.range;

  reply.header('Cache-Control', 'public, max-age=31536000, immutable');
  reply.header('Cross-Origin-Resource-Policy', 'cross-origin');
  reply.header('Access-Control-Allow-Origin', '*');
  reply.header('Accept-Ranges', 'bytes');

  if (typeof rangeHeader === 'string' && rangeHeader.trim().length > 0) {
    const meta = await mediaService.getFileMetadata(sanitizedPath);
    const totalSize = meta.size ?? 0;

    if (totalSize > 0) {
      const parsed = parseByteRange(rangeHeader, totalSize);
      if (!parsed) {
        reply.header('Content-Range', `bytes */${totalSize}`);
        return reply.status(416).send();
      }

      const chunkSize = parsed.end - parsed.start + 1;
      const { stream, contentType } = await mediaService.getFileStream(sanitizedPath, parsed);

      reply.header('Content-Type', contentType);
      reply.header('Content-Range', `bytes ${parsed.start}-${parsed.end}/${totalSize}`);
      reply.header('Content-Length', chunkSize);
      return reply.status(206).send(stream);
    }
  }

  const { stream, contentType, size } = await mediaService.getFileStream(sanitizedPath);
  reply.header('Content-Type', contentType);
  if (size) reply.header('Content-Length', size);

  return reply.send(stream);
}
