import type { FastifyInstance } from 'fastify';
// @ts-ignore
import fastifyCors from '@fastify/cors';
import { env } from '../config/env.js';

export async function registerCors(app: FastifyInstance) {
  let originConfig: boolean | string | string[];

  if (env.CORS_ORIGIN === '*') {
    // Em desenvolvimento permite todas as origens; em produção é recomendado especificar domínios
    originConfig = env.NODE_ENV === 'development' ? true : false;
  } else if (env.CORS_ORIGIN.includes(',')) {
    originConfig = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  } else {
    originConfig = env.CORS_ORIGIN;
  }

  await app.register(fastifyCors, {
    origin: originConfig,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });
}
