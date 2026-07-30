import fastify from 'fastify';
import { registerCors } from './plugins/cors.js';
import { registerSwagger } from './plugins/swagger.js';
import { registerAuthPlugin } from './plugins/auth.js';
import { registerHelmet } from './plugins/helmet.js';
import { registerRateLimit } from './plugins/rate-limit.js';
import { appRoutes } from './routes/index.js';
import { initializeFirebase } from './config/firebase.js';

export async function buildApp() {
  const app = fastify({
    logger: true,
  });

  // Inicializar Conexões (Firebase Admin & Firestore)
  initializeFirebase();

  // Registrar Plugins de Segurança
  await registerHelmet(app);
  await registerRateLimit(app);
  await registerCors(app);

  // Registrar Plugins de Documentação e Autenticação
  await registerSwagger(app);
  await app.register(registerAuthPlugin);

  // Registrar Rotas com prefixo global '/api'
  await app.register(appRoutes, { prefix: '/api' });

  return app;
}

