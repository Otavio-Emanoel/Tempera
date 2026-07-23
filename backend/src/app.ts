import fastify from 'fastify';
import { registerCors } from './plugins/cors.js';
import { appRoutes } from './routes/index.js';

export function buildApp() {
  const app = fastify({
    logger: true,
  });

  // Registrar Plugins
  registerCors(app);

  // Registrar Rotas com prefixo global '/api'
  app.register(appRoutes, { prefix: '/api' });

  return app;
}
