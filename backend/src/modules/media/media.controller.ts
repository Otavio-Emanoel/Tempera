import type { FastifyRequest, FastifyReply } from 'fastify';
import { mediaService } from './media.service.js';
import { uploadMediaFolderSchema, type MediaFolder } from './media.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function uploadMediaHandler(request: FastifyRequest, reply: FastifyReply) {
  // Obter o arquivo multipart
  const data = await request.file();

  if (!data) {
    throw AppError.badRequest('Nenhum arquivo de mídia enviado.', ErrorCode.VALIDATION_ERROR);
  }

  // Obter a pasta desejada dos campos do formulário (ex: 'recipes', 'steps', 'avatars')
  const folderField = (data.fields.folder as any)?.value || 'recipes';
  const folderParsed = uploadMediaFolderSchema.safeParse(folderField);
  const folder: MediaFolder = folderParsed.success ? folderParsed.data : 'recipes';

  const buffer = await data.toBuffer();
  const originalFilename = data.filename || 'media-file';
  const mimeType = data.mimetype;

  const result = await mediaService.uploadFile(
    buffer,
    originalFilename,
    mimeType,
    folder,
    request.user.uid
  );

  return reply.status(201).send(result);
}
