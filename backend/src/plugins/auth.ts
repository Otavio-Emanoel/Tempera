import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import { getFirebaseAuth } from '../config/firebase.js';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { AppError } from '../errors/AppError.js';
import { ErrorCode } from '../errors/errorCodes.js';

// Estendendo a interface do FastifyRequest para incluir os dados do usuário autenticado
declare module 'fastify' {
  interface FastifyRequest {
    user: DecodedIdToken;
  }
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    optionalAuthenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

async function authPlugin(app: FastifyInstance) {
  // Middleware de Autenticação genérico (estrito: lança 401 se ausente ou inválido)
  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        const error = new AppError(
          401,
          ErrorCode.AUTH_TOKEN_MISSING,
          'Token de autenticação não fornecido ou formato inválido. Use: Bearer <token>'
        );
        return reply.status(401).send(error.toJSON());
      }

      const token = authHeader.split('Bearer ')[1]?.trim();

      if (!token) {
        const error = new AppError(
          401,
          ErrorCode.AUTH_TOKEN_MISSING,
          'Token de autenticação vazio.'
        );
        return reply.status(401).send(error.toJSON());
      }

      const auth = getFirebaseAuth();
      const decodedToken = await auth.verifyIdToken(token);

      // Anexa o usuário autenticado na requisição Fastify
      request.user = decodedToken;
    } catch (err: unknown) {
      const isExpired = err instanceof Error && err.message.toLowerCase().includes('expired');
      const errorCode = isExpired ? ErrorCode.AUTH_TOKEN_EXPIRED : ErrorCode.AUTH_TOKEN_INVALID;
      const error = new AppError(
        401,
        errorCode,
        isExpired ? 'Token de autenticação expirado.' : 'Token de autenticação inválido ou expirado.'
      );
      return reply.status(401).send(error.toJSON());
    }
  });

  // Middleware de Autenticação opcional (para visitantes / rotas públicas com personalização)
  app.decorate('optionalAuthenticate', async (request: FastifyRequest) => {
    try {
      const authHeader = request.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return;
      }

      const token = authHeader.split('Bearer ')[1]?.trim();
      if (!token) {
        return;
      }

      const auth = getFirebaseAuth();
      const decodedToken = await auth.verifyIdToken(token);
      request.user = decodedToken;
    } catch {
      // Em autenticação opcional, token inválido ou expirado é ignorado,
      // tratando a requisição como anônima / visitante sem bloquear o usuário.
      delete (request as { user?: DecodedIdToken }).user;
    }
  });

  // Middleware exclusivo para Autorização de Administradores (RBAC)
  app.decorate('requireAdmin', async (request: FastifyRequest, reply: FastifyReply) => {
    // Garante que o usuário foi autenticado previamente
    if (!request.user) {
      const error = new AppError(
        401,
        ErrorCode.AUTH_UNAUTHORIZED,
        'Requer autenticação prévia.'
      );
      return reply.status(401).send(error.toJSON());
    }

    // Valida se o usuário possui a Custom Claim 'admin: true' ou 'role === ADMIN' no token
    const isAdmin = request.user.admin === true || request.user.role === 'ADMIN';

    if (!isAdmin) {
      const error = new AppError(
        403,
        ErrorCode.AUTH_FORBIDDEN_ADMIN,
        'Acesso negado. Apenas administradores têm permissão para executar esta ação.'
      );
      return reply.status(403).send(error.toJSON());
    }
  });
}

export const registerAuthPlugin = fp(authPlugin, {
  name: 'auth-plugin',
});
