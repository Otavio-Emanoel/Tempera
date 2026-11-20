import type { FastifyInstance } from 'fastify';
import { healthRoutes } from '../modules/health/health.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { adminRoutes } from '../modules/admin/admin.routes.js';
import { recipesRoutes } from '../modules/recipes/recipes.routes.js';
import { categoriesRoutes } from '../modules/categories/categories.routes.js';
import { favoritesRoutes } from '../modules/favorites/favorites.routes.js';
import { gamificationRoutes } from '../modules/gamification/gamification.routes.js';
import { aiRoutes } from '../modules/ai/ai.routes.js';
import { mediaRoutes } from '../modules/media/media.routes.js';
import { paymentRoutes } from '../modules/payments/payment.routes.js';
import { shoppingListRoutes } from '../modules/shopping-list/shopping-list.routes.js';
import { reviewsRoutes } from '../modules/reviews/reviews.routes.js';
import { historyRoutes } from '../modules/history/history.routes.js';
import { mealPlannerRoutes } from '../modules/meal-planner/meal-planner.routes.js';
import { jobsRoutes } from '../modules/jobs/jobs.routes.js';

export async function appRoutes(app: FastifyInstance) {
  await app.register(healthRoutes);
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(adminRoutes, { prefix: '/admin' });
  await app.register(favoritesRoutes, { prefix: '/recipes/favorites' });
  await app.register(recipesRoutes, { prefix: '/recipes' });
  await app.register(reviewsRoutes, { prefix: '/recipes' });
  await app.register(categoriesRoutes, { prefix: '/categories' });
  await app.register(gamificationRoutes, { prefix: '/gamification' });
  await app.register(historyRoutes, { prefix: '/history' });
  await app.register(mealPlannerRoutes, { prefix: '/meal-planner' });
  await app.register(jobsRoutes, { prefix: '/jobs' });
  await app.register(aiRoutes, { prefix: '/ai' });
  await app.register(mediaRoutes, { prefix: '/media' });
  await app.register(paymentRoutes, { prefix: '/payments' });
  await app.register(shoppingListRoutes, { prefix: '/shopping-list' });
}
