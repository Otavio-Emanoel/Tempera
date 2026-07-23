import type { FastifyInstance } from 'fastify';
import { healthRoutes } from './health.routes.js';

export async function appRoutes(app: FastifyInstance) {
  await app.register(healthRoutes);
}
