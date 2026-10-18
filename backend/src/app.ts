import fastify, { type FastifyError, type FastifyReply, type FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { registerCors } from './plugins/cors.js';
import { registerSwagger } from './plugins/swagger.js';
import { registerAuthPlugin } from './plugins/auth.js';
import { registerHelmet } from './plugins/helmet.js';
import { registerRateLimit } from './plugins/rate-limit.js';
import { registerSecurityShield } from './plugins/security-shield.js';
import { registerMetrics } from './plugins/metrics.js';
import { registerCompress } from './plugins/compress.js';
import { registerMultipart } from './plugins/multipart.js';
import { appRoutes } from './routes/index.js';
import { initializeFirebase } from './config/firebase.js';
import { AppError } from './errors/AppError.js';
import { ErrorCode } from './errors/errorCodes.js';

export async function buildApp() {
  const app = fastify({
    logger: true,
    // Permite identificar com precisão o IP real do dispositivo atrás de Docker / Reverse Proxies
    trustProxy: true,
    // Blindagem contra DoS, Slowloris e JSON Bombs com margem de segurança para operações de IA local
    bodyLimit: 512 * 1024, // 512 KB limite global para payloads JSON
    connectionTimeout: 75000, // 75s para fechar sockets inativos (margem para geração de IA)
    keepAliveTimeout: 10000, // 10s timeout de keep-alive
    requestTimeout: 75000, // 75s tempo máximo para resolução de requisições
  });

  // Inicializar Conexões (Firebase Admin, Firestore e Storage)
  initializeFirebase();

  // Registrar Plugins de Autenticação, Métricas e Documentação primeiro
  await registerSwagger(app);
  await app.register(registerMetrics);
  await app.register(registerAuthPlugin);

  // Registrar Plugins de Performance e Segurança (com Rate Limit, Security Shield e Anti-Pollution)
  await registerCompress(app);
  await registerMultipart(app);
  await registerHelmet(app);
  await app.register(registerSecurityShield);
  await registerRateLimit(app);
  await registerCors(app);

  // Trata requisições com Content-Type application/json mas corpo vazio sem disparar erro FST_ERR_CTP_EMPTY_JSON_BODY
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body: string, defaultDone) => {
    if (!body || body.trim() === '') {
      defaultDone(null, {});
      return;
    }
    try {
      defaultDone(null, JSON.parse(body));
    } catch (err: any) {
      err.statusCode = 400;
      defaultDone(err, undefined);
    }
  });

  // Handler Global de Erros Estruturados (Error Taxonomy & i18n)
  app.setErrorHandler((error: FastifyError | AppError | Error, request: FastifyRequest, reply: FastifyReply) => {
    // 1. Instâncias da classe AppError
    if (error instanceof AppError) {
      request.log.warn({ err: error, body: request.body }, `[AppError ${error.statusCode}] ${error.message}`);
      return reply.status(error.statusCode).send(error.toJSON());
    }

    // 2. Erros de validação do Zod
    if (error instanceof ZodError) {
      request.log.warn({ err: error.format(), body: request.body }, `[ZodValidationError 400] Dados de entrada inválidos`);
      const appError = AppError.badRequest(
        'Dados de entrada inválidos.',
        ErrorCode.VALIDATION_ERROR,
        error.format()
      );
      return reply.status(400).send(appError.toJSON());
    }

    // 3. Erros do Fastify (ex: 429 Rate Limit, Validação de Schema ou 404 Route Not Found)
    if ('statusCode' in error && typeof error.statusCode === 'number') {
      let code = ErrorCode.BAD_REQUEST;
      if (error.statusCode === 429) {
        code = ErrorCode.RATE_LIMIT_EXCEEDED;
      } else if (error.validation || (error as { code?: string }).code === 'FST_ERR_VALIDATION') {
        code = ErrorCode.VALIDATION_ERROR;
      }
      const appError = new AppError(error.statusCode, code, error.message);
      return reply.status(error.statusCode).send(appError.toJSON());
    }

    // 4. Erros internos não tratados (Loga o stack trace internamente e retorna resposta segura ao cliente)
    request.log.error(error);
    const internalError = AppError.internal('Ocorreu um erro interno no servidor.');
    return reply.status(500).send(internalError.toJSON());
  });

  // Handler para Rotas Não Encontradas (404)
  app.setNotFoundHandler((request: FastifyRequest, reply: FastifyReply) => {
    const notFoundError = AppError.notFound(
      `Rota ${request.method} ${request.url} não encontrada.`,
      ErrorCode.NOT_FOUND
    );
    return reply.status(404).send(notFoundError.toJSON());
  });

  // Registrar Rotas com prefixo global '/api'
  await app.register(appRoutes, { prefix: '/api' });

  return app;
}
