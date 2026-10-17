import type { FastifyInstance } from 'fastify';
import { uploadMediaHandler, getMediaHandler } from './media.controller.js';

export async function mediaRoutes(app: FastifyInstance) {
  // 1. Rota pública para visualização e download de arquivos de mídia (fotos de perfil, receitas, passos)
  app.get('/*', {
    schema: {
      tags: ['Media'],
      summary: 'Recupera e transmite publicamente arquivo de mídia salvo no Storage',
    },
  }, getMediaHandler);

  // 2. Rotas protegidas por autenticação
  app.register(async (protectedApp) => {
    protectedApp.addHook('onRequest', app.authenticate);

    protectedApp.post('/upload', {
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
  });
}

