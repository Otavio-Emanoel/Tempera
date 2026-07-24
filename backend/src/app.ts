import fastify from 'fastify';
import { registerCors } from './plugins/cors.js';
import { registerSwagger } from './plugins/swagger.js';
import { appRoutes } from './routes/index.js';

export async function buildApp() {
  const app = fastify({
    logger: true,
  });

  // Registrar Plugins
  await registerCors(app);
  await registerSwagger(app);

  // Registrar Rotas com prefixo global '/api'
  await app.register(appRoutes, { prefix: '/api' });

  return app;
}

