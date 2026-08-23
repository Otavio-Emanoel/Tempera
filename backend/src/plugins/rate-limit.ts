import type { FastifyInstance, FastifyRequest } from 'fastify';
// @ts-ignore
import fastifyRateLimit from '@fastify/rate-limit';
import { ErrorCode, ErrorNumericCode } from '../errors/errorCodes.js';

import { metricsCollector } from '../modules/metrics/metrics.collector.js';

export async function registerRateLimit(app: FastifyInstance) {
  await app.register(fastifyRateLimit, {
    global: true,
    max: 100, // Limite global padrão: 100 requisições por minuto
    timeWindow: '1 minute',
    hook: 'preHandler', // Executa após a autenticação para capturar request.user quando disponível
    keyGenerator: (request: FastifyRequest) => {
      // Blindagem Dupla: Se estiver autenticado, limita pela CONTA (UID); caso anônimo, limita pelo DISPOSITIVO (IP)
      if (request.user?.uid) {
        return `account:${request.user.uid}`;
      }
      return `device:${request.ip}`;
    },
    errorResponseBuilder: () => {
      metricsCollector.recordSecurityEvent('rate_limit_exceeded');
      return {
        statusCode: 429,
        code: ErrorCode.RATE_LIMIT_EXCEEDED,
        numericCode: ErrorNumericCode[ErrorCode.RATE_LIMIT_EXCEEDED],
        error: 'Too Many Requests',
        message: 'Você atingiu o limite de requisições por minuto. Por favor, aguarde antes de tentar novamente.',
        timestamp: new Date().toISOString(),
      };
    },
  });
}
