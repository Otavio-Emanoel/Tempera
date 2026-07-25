import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import { getFirebaseAuth } from '../config/firebase.js';
import type { DecodedIdToken } from 'firebase-admin/auth';

// Estendendo a interface do FastifyRequest para incluir os dados do usuário autenticado
declare module 'fastify' {
  interface FastifyRequest {
    user: DecodedIdToken;
  }
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

async function authPlugin(app: FastifyInstance) {
  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Token de autenticação não fornecido ou formato inválido. Use: Bearer <token>',
        });
      }

      const token = authHeader.split('Bearer ')[1].trim();

      if (!token) {
        return reply.status(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Token de autenticação vazio.',
        });
      }

      const auth = getFirebaseAuth();
      const decodedToken = await auth.verifyIdToken(token);

      // Anexa o usuário autenticado na requisição Fastify
      request.user = decodedToken;
    } catch (error) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Token de autenticação inválido ou expirado.',
      });
    }
  });
}

export const registerAuthPlugin = fp(authPlugin, {
  name: 'auth-plugin',
});
