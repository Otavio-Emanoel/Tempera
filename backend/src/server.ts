import { buildApp } from './app.js';
import { env } from './config/env.js';

async function start() {
  try {
    const app = await buildApp();
    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });
    console.log(`🚀 Servidor rodando em http://${env.HOST}:${env.PORT}`);
    console.log(`📚 Documentação Swagger disponível em http://${env.HOST}:${env.PORT}/docs`);
  } catch (err) {
    console.error('❌ Erro ao iniciar o servidor:', err);
    process.exit(1);
  }
}

start();

