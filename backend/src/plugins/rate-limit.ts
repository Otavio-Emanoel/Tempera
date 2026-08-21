import type { FastifyInstance } from 'fastify';
// @ts-ignore
import fastifyRateLimit from '@fastify/rate-limit';
import { ErrorCode, ErrorNumericCode } from '../errors/errorCodes.js';

export async function registerRateLimit(app: FastifyInstance) {
  await app.register(fastifyRateLimit, {
    global: true,
    max: 100, // Limite global padrão: 100 requisições por minuto por IP
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({
      statusCode: 429,
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
      numericCode: ErrorNumericCode[ErrorCode.RATE_LIMIT_EXCEEDED],
      error: 'Too Many Requests',
      message: 'Você atingiu o limite de requisições por minuto. Por favor, aguarde antes de tentar novamente.',
      timestamp: new Date().toISOString(),
    }),
  });
}
