import type { FastifyRequest, FastifyReply } from 'fastify';
import { mediaService } from './media.service.js';
import { ALLOWED_MIME_TYPES, uploadMediaFolderSchema, type MediaFolder } from './media.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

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

  let mimeType = (data.mimetype || '').toLowerCase();
  const originalFilename = data.filename || 'media-file';

  // Normalização caso o cliente envie application/octet-stream ou text/plain para fotos de iPhone (.heic / .heif) ou imagens
  if (mimeType === 'application/octet-stream' || mimeType === 'text/plain' || !mimeType) {
    if (originalFilename.toLowerCase().endsWith('.heic')) {
      mimeType = 'image/heic';
    } else if (originalFilename.toLowerCase().endsWith('.heif')) {
      mimeType = 'image/heif';
    } else if (originalFilename.toLowerCase().endsWith('.jpg') || originalFilename.toLowerCase().endsWith('.jpeg')) {
      mimeType = 'image/jpeg';
    } else if (originalFilename.toLowerCase().endsWith('.png')) {
      mimeType = 'image/png';
    } else if (originalFilename.toLowerCase().endsWith('.webp')) {
      mimeType = 'image/webp';
    }
  }

  // Validar previamente o tipo MIME antes de alocar buffer de até 50MB na memória heap
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    data.file.resume();
    throw AppError.badRequest(
      `Tipo de arquivo não permitido (${data.mimetype}). Formatos suportados: JPG, PNG, WEBP, HEIC, MP4, WEBM, MOV.`,
      ErrorCode.VALIDATION_ERROR
    );
  }

  // Obter a pasta desejada dos campos do formulário (ex: 'recipes', 'steps', 'avatars')
  const folderField = (data.fields.folder as any)?.value || 'recipes';
  const folderParsed = uploadMediaFolderSchema.safeParse(folderField);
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
  const { stream, contentType, size } = await mediaService.getFileStream(sanitizedPath);

  reply.header('Content-Type', contentType);
  if (size) reply.header('Content-Length', size);
  reply.header('Cache-Control', 'public, max-age=31536000, immutable');
  reply.header('Cross-Origin-Resource-Policy', 'cross-origin');
  reply.header('Access-Control-Allow-Origin', '*');

  return reply.send(stream);
}

