import type { FastifyInstance } from 'fastify';
import { healthRoutes } from '../modules/health/health.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { adminRoutes } from '../modules/admin/admin.routes.js';
import { recipesRoutes } from '../modules/recipes/recipes.routes.js';

export async function appRoutes(app: FastifyInstance) {
  await app.register(healthRoutes);
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(adminRoutes, { prefix: '/admin' });
  await app.register(recipesRoutes, { prefix: '/recipes' });
}


