import fastify from 'fastify';
import { registerCors } from './plugins/cors.js';
import { registerSwagger } from './plugins/swagger.js';
import { appRoutes } from './routes/index.js';
import { initializeFirebase } from './config/firebase.js';

export async function buildApp() {
  const app = fastify({
    logger: true,
  });

  // Inicializar Conexões (Firebase Admin & Firestore)
  initializeFirebase();

  // Registrar Plugins
  await registerCors(app);
  await registerSwagger(app);

  // Registrar Rotas com prefixo global '/api'
  await app.register(appRoutes, { prefix: '/api' });

  return app;
}

