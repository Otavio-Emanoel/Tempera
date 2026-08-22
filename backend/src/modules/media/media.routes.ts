import type { FastifyInstance } from 'fastify';
import { uploadMediaHandler } from './media.controller.js';

export async function mediaRoutes(app: FastifyInstance) {
  // Rota autenticada para upload de imagens e vídeos
  app.addHook('onRequest', app.authenticate);

  app.post('/upload', {
    config: {
      rateLimit: {
        max: 10,
        timeWindow: '1 minute',
      },
    },
    schema: {
      tags: ['Media'],
      summary: 'Realiza o upload de uma imagem ou vídeo para o Firebase Cloud Storage',
      security: [{ bearerAuth: [] }],
      consumes: ['multipart/form-data'],
      response: {
        201: {
          description: 'Mídia salva com sucesso',
          type: 'object',
          properties: {
            url: { type: 'string', description: 'URL pública de acesso ao arquivo' },
            filename: { type: 'string' },
            contentType: { type: 'string' },
            sizeBytes: { type: 'number' },
            folder: { type: 'string' },
            isPublic: { type: 'boolean' },
            uploadedAt: { type: 'string' },
          },
        },
      },
    },
  }, uploadMediaHandler);
}
