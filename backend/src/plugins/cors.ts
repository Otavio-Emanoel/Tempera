import type { FastifyInstance } from 'fastify';
// @ts-ignore
import fastifyCors from '@fastify/cors';
import { env } from '../config/env.js';

export async function registerCors(app: FastifyInstance) {
  await app.register(fastifyCors, {
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
}
