import type { FastifyInstance } from 'fastify';
import multipart from '@fastify/multipart';
import { MAX_VIDEO_SIZE_BYTES } from '../modules/media/media.schema.js';

export async function registerMultipart(app: FastifyInstance) {
  await app.register(multipart, {
    limits: {
      fileSize: MAX_VIDEO_SIZE_BYTES, // Limite máximo de 50MB por arquivo
      files: 1, // 1 arquivo por requisição de upload
    },
  });
}
