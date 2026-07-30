import type { FastifyInstance } from 'fastify';
// @ts-ignore
import fastifyHelmet from '@fastify/helmet';

export async function registerHelmet(app: FastifyInstance) {
  await app.register(fastifyHelmet, {
    // Configura o CSP mantendo suporte para a interface do Swagger UI em /docs
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        imgSrc: ["'self'", 'data:', 'validator.swagger.io', 'https:'],
      },
    },
    // Oculta completamente o header X-Powered-By
    hidePoweredBy: true,
  });
}
