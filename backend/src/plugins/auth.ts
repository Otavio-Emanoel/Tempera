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
    requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

async function authPlugin(app: FastifyInstance) {
  // Middleware de Autenticação genérico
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

  // Middleware exclusivo para Autorização de Administradores (RBAC)
  app.decorate('requireAdmin', async (request: FastifyRequest, reply: FastifyReply) => {
    // Garante que o usuário foi autenticado previamente
    if (!request.user) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Requer autenticação prévia.',
      });
    }

    // Valida se o usuário possui a Custom Claim 'admin: true' ou 'role === ADMIN' no token
    const isAdmin = request.user.admin === true || request.user.role === 'ADMIN';

    if (!isAdmin) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: 'Acesso negado. Apenas administradores têm permissão para executar esta ação.',
      });
    }
  });
}

export const registerAuthPlugin = fp(authPlugin, {
  name: 'auth-plugin',
});

