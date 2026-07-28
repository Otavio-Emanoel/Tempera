import type { FastifyInstance } from 'fastify';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';

export async function registerSwagger(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      openapi: '3.0.0',
      info: {
        title: 'Tempera API',
        description: 'Documentação da API do projeto TCC Tempera – Etec de Peruíbe',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'http://localhost:3333',
          description: 'Desenvolvimento',
        },
      ],
      tags: [
        { name: 'Health', description: 'Verificação de status da API' },
        { name: 'Auth', description: 'Autenticação e perfil do usuário' },
        { name: 'Admin', description: 'Gerenciamento de sistema e permissões' },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Envie o ID Token obtido no Firebase Auth no formato: Bearer <token>',
          },
        },
      },
    },
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: true,
    transformSpecificationClone: true,
  });
}
