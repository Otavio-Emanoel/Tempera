import { describe, it, expect } from 'vitest';
import fastify from 'fastify';
import { registerRateLimit } from './rate-limit.js';

describe('Rate Limit Plugin (Blindagem Dupla: Conta + Dispositivo)', () => {
  it('deve limitar requisições excessivas e retornar erro 429 com taxonomia semântica', async () => {
    const app = fastify();
    await registerRateLimit(app);

    app.get('/test-limit', async () => ({ status: 'ok' }));

    // Fazer requisições normais
    const res1 = await app.inject({ method: 'GET', url: '/test-limit' });
    expect(res1.statusCode).toBe(200);

    // Sobrescrever rota com limite baixo para teste unitário
    const appWithStrictLimit = fastify();
    await registerRateLimit(appWithStrictLimit);
    appWithStrictLimit.get(
      '/strict',
      {
        config: {
          rateLimit: {
            max: 2,
            timeWindow: '1 minute',
          },
        },
      },
      async () => ({ status: 'ok' })
    );

    const r1 = await appWithStrictLimit.inject({ method: 'GET', url: '/strict' });
    expect(r1.statusCode).toBe(200);

    const r2 = await appWithStrictLimit.inject({ method: 'GET', url: '/strict' });
    expect(r2.statusCode).toBe(200);

    // 3ª requisição deve estourar o limite (429)
    const r3 = await appWithStrictLimit.inject({ method: 'GET', url: '/strict' });
    expect(r3.statusCode).toBe(429);
    const body = r3.json();
    expect(body.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(body.numericCode).toBe(42901);
  });

  it('deve usar o UID da conta quando autenticado e o IP do dispositivo quando anônimo', async () => {
    const app = fastify();
    // Simular middleware que anexa request.user
    app.decorateRequest('user', null);
    app.addHook('preHandler', async (req) => {
      if (req.headers.authorization === 'Bearer token-maria') {
        req.user = { uid: 'maria-123' } as any;
      }
    });

    await registerRateLimit(app);

    app.get(
      '/dual-rate',
      {
        config: {
          rateLimit: {
            max: 2,
            timeWindow: '1 minute',
          },
        },
      },
      async () => ({ status: 'ok' })
    );

    // Usuário autenticado Maria faz 2 requisições
    await app.inject({
      method: 'GET',
      url: '/dual-rate',
      headers: { authorization: 'Bearer token-maria' },
    });
    await app.inject({
      method: 'GET',
      url: '/dual-rate',
      headers: { authorization: 'Bearer token-maria' },
    });

    // 3ª requisição de Maria é bloqueada pela conta
    const rBlockedMaria = await app.inject({
      method: 'GET',
      url: '/dual-rate',
      headers: { authorization: 'Bearer token-maria' },
    });
    expect(rBlockedMaria.statusCode).toBe(429);

    // Outro usuário João (com outro token) ainda consegue acessar
    const rOkJoao = await app.inject({
      method: 'GET',
      url: '/dual-rate',
      headers: { authorization: 'Bearer token-joao' },
    });
    expect(rOkJoao.statusCode).toBe(200);
  });
});
