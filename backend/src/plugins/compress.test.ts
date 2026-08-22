import { describe, it, expect, beforeEach } from 'vitest';
import fastify, { type FastifyInstance } from 'fastify';
import { registerCompress } from './compress.js';

describe('Compress Plugin (Brotli & Gzip)', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = fastify();
    await registerCompress(app);

    // Rota de teste com payload grande (> 512 bytes)
    app.get('/test-compress', async () => {
      return {
        message: 'Tempera - Culinária Inclusiva e Acessível',
        data: 'A'.repeat(1024), // 1KB de dados
      };
    });

    // Rota de teste com payload pequeno (< 512 bytes)
    app.get('/test-small', async () => {
      return { ok: true };
    });

    await app.ready();
  });

  it('deve comprimir resposta usando Brotli quando o cliente enviar Accept-Encoding: br', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-compress',
      headers: {
        'accept-encoding': 'br',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-encoding']).toBe('br');
  });

  it('deve comprimir resposta usando Gzip quando o cliente enviar Accept-Encoding: gzip', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-compress',
      headers: {
        'accept-encoding': 'gzip',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-encoding']).toBe('gzip');
  });

  it('não deve definir content-encoding se a resposta for menor que o threshold', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-small',
      headers: {
        'accept-encoding': 'br, gzip',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-encoding']).toBeUndefined();
  });
});
