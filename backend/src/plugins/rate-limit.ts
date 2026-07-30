import type { FastifyInstance } from 'fastify';
// @ts-ignore
import fastifyRateLimit from '@fastify/rate-limit';

export async function registerRateLimit(app: FastifyInstance) {
  await app.register(fastifyRateLimit, {
    max: 100, // Máximo de 100 requisições por janela de tempo
    timeWindow: '1 minute', // Janela de 1 minuto por IP
    errorResponseBuilder: () => ({
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'Você atingiu o limite de requisições por minuto. Por favor, aguarde antes de tentar novamente.',
    }),
  });
}
