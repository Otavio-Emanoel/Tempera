import { describe, it, expect, vi, beforeEach } from 'vitest';
import fastify, { type FastifyInstance } from 'fastify';
import { registerAuthPlugin } from './auth.js';
import * as firebaseConfig from '../config/firebase.js';
import { ErrorCode } from '../errors/errorCodes.js';

vi.mock('../config/firebase.js', () => ({
  getFirebaseAuth: vi.fn(),
  getDb: vi.fn(),
}));

describe('Auth Plugin & RBAC Middlewares', () => {
  let app: FastifyInstance;

  const mockFirebaseAuth = {
    verifyIdToken: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue(mockFirebaseAuth as any);

    app = fastify();
    await app.register(registerAuthPlugin);

    // Rota protegida com autenticação simples
    app.get('/test-auth', {
      preHandler: app.authenticate,
    }, async (request) => {
      return { user: request.user };
    });

    // Rota protegida com RBAC de Administrador
    app.get('/test-admin', {
      preHandler: [app.authenticate, app.requireAdmin],
    }, async (request) => {
      return { status: 'admin-authorized', user: request.user };
    });

    // Rota com autenticação opcional (pública com personalização)
    app.get('/test-optional-auth', {
      preHandler: app.optionalAuthenticate,
    }, async (request) => {
      return { user: request.user ?? null };
    });

    await app.ready();
  });

  describe('authenticate decorator', () => {
    it('deve retornar 401 e code AUTH_TOKEN_MISSING se o header Authorization não for enviado', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/test-auth',
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual(
        expect.objectContaining({
          statusCode: 401,
          code: ErrorCode.AUTH_TOKEN_MISSING,
          error: 'Unauthorized',
        })
      );
    });

    it('deve autenticar com sucesso quando um token JWT válido for fornecido', async () => {
      const decodedMock = { uid: 'user-123', email: 'user@tempera.com.br' };
      mockFirebaseAuth.verifyIdToken.mockResolvedValue(decodedMock);

      const response = await app.inject({
        method: 'GET',
        url: '/test-auth',
        headers: {
          authorization: 'Bearer valid-firebase-token-xyz',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().user).toEqual(decodedMock);
    });

    it('deve autenticar via cookie HttpOnly tempera_access_token quando header Authorization estiver ausente', async () => {
      const decodedMock = { uid: 'user-cookie-123', email: 'cookie@tempera.com.br' };
      mockFirebaseAuth.verifyIdToken.mockResolvedValue(decodedMock);

      const response = await app.inject({
        method: 'GET',
        url: '/test-auth',
        headers: {
          cookie: 'tempera_access_token=cookie-firebase-jwt-abc',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().user).toEqual(decodedMock);
      expect(mockFirebaseAuth.verifyIdToken).toHaveBeenCalledWith('cookie-firebase-jwt-abc');
    });

    it('deve retornar 401 e code AUTH_TOKEN_INVALID se o token for inválido', async () => {
      mockFirebaseAuth.verifyIdToken.mockRejectedValue(new Error('Token signature invalid'));

      const response = await app.inject({
        method: 'GET',
        url: '/test-auth',
        headers: {
          authorization: 'Bearer invalid-token',
        },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual(
        expect.objectContaining({
          statusCode: 401,
          code: ErrorCode.AUTH_TOKEN_INVALID,
          error: 'Unauthorized',
        })
      );
    });
  });

  describe('requireAdmin decorator (RBAC)', () => {
    it('deve retornar 403 e code AUTH_FORBIDDEN_ADMIN se o usuário autenticado não for ADMIN', async () => {
      const normalUserToken = { uid: 'user-123', email: 'user@tempera.com.br', role: 'USER', admin: false };
      mockFirebaseAuth.verifyIdToken.mockResolvedValue(normalUserToken);

      const response = await app.inject({
        method: 'GET',
        url: '/test-admin',
        headers: {
          authorization: 'Bearer user-token',
        },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual(
        expect.objectContaining({
          statusCode: 403,
          code: ErrorCode.AUTH_FORBIDDEN_ADMIN,
          error: 'Forbidden',
        })
      );
    });

    it('deve permitir acesso com sucesso quando o usuário possuir claim admin ou role ADMIN', async () => {
      const adminUserToken = { uid: 'admin-123', email: 'admin@tempera.com.br', role: 'ADMIN', admin: true };
      mockFirebaseAuth.verifyIdToken.mockResolvedValue(adminUserToken);

      const response = await app.inject({
        method: 'GET',
        url: '/test-admin',
        headers: {
          authorization: 'Bearer admin-token',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(
        expect.objectContaining({
          status: 'admin-authorized',
        })
      );
    });
  });

  describe('optionalAuthenticate decorator', () => {
    it('deve permitir requisição anônima sem header Authorization', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/test-optional-auth',
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().user).toBeNull();
    });

    it('deve anexar usuário se um token válido for fornecido', async () => {
      const decodedMock = { uid: 'user-guest-or-logged', email: 'guest@tempera.com.br' };
      mockFirebaseAuth.verifyIdToken.mockResolvedValue(decodedMock);

      const response = await app.inject({
        method: 'GET',
        url: '/test-optional-auth',
        headers: {
          authorization: 'Bearer valid-token-123',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().user).toEqual(decodedMock);
    });

    it('deve autenticar via cookie HttpOnly tempera_access_token quando header Authorization estiver ausente', async () => {
      const decodedMock = { uid: 'user-cookie-123', email: 'cookie@tempera.com.br' };
      mockFirebaseAuth.verifyIdToken.mockResolvedValue(decodedMock);

      const response = await app.inject({
        method: 'GET',
        url: '/test-auth',
        headers: {
          cookie: 'tempera_access_token=cookie-firebase-jwt-abc',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().user).toEqual(decodedMock);
      expect(mockFirebaseAuth.verifyIdToken).toHaveBeenCalledWith('cookie-firebase-jwt-abc');
    });

    it('deve ignorar token inválido sem quebrar a requisição (tratando como anônimo)', async () => {
      mockFirebaseAuth.verifyIdToken.mockRejectedValue(new Error('Token signature invalid'));

      const response = await app.inject({
        method: 'GET',
        url: '/test-optional-auth',
        headers: {
          authorization: 'Bearer invalid-token',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().user).toBeNull();
    });
  });
});
