import { describe, it, expect } from 'vitest';
import fastify from 'fastify';
import {
  registerSecurityShield,
  inspectObjectSecurity,
  validateTimestampWindow,
} from './security-shield.js';

describe('SecurityShield Plugin (Anti-Prototype Pollution, Recursion Limiter & Anti-Replay)', () => {
  describe('inspectObjectSecurity', () => {
    it('deve aprovar objetos válidos e rasos', () => {
      const safe = { title: 'Bolo', ingredients: ['farinha', 'ovos'], nested: { a: 1 } };
      expect(inspectObjectSecurity(safe).safe).toBe(true);
    });

    it('deve bloquear tentativa de Prototype Pollution com __proto__', () => {
      const malicious = JSON.parse('{"title": "Bolo", "__proto__": {"admin": true}}');
      const result = inspectObjectSecurity(malicious);
      expect(result.safe).toBe(false);
      expect(result.reason).toContain('Prototype Pollution');
    });

    it('deve bloquear tentativa de Prototype Pollution com constructor', () => {
      const malicious = JSON.parse('{"title": "Bolo", "constructor": {"name": "test"}}');
      const result = inspectObjectSecurity(malicious);
      expect(result.safe).toBe(false);
      expect(result.reason).toContain('constructor');
    });

    it('deve bloquear objetos com mais de 6 níveis de aninhamento', () => {
      const deepObject = { l1: { l2: { l3: { l4: { l5: { l6: { l7: 'boom' } } } } } } };
      const result = inspectObjectSecurity(deepObject);
      expect(result.safe).toBe(false);
      expect(result.reason).toContain('Profundidade do JSON excedeu');
    });
  });

  describe('validateTimestampWindow', () => {
    it('deve aprovar timestamp recente (dentro de 2 minutos)', () => {
      const now = Date.now();
      expect(validateTimestampWindow(now.toString()).valid).toBe(true);
      expect(validateTimestampWindow(new Date().toISOString()).valid).toBe(true);
    });

    it('deve rejeitar timestamp antigo (mais de 2 minutos)', () => {
      const oldTime = Date.now() - 300_000; // 5 minutos atrás
      const result = validateTimestampWindow(oldTime.toString());
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('fora da janela temporal');
    });

    it('deve rejeitar formato de timestamp inválido', () => {
      const result = validateTimestampWindow('not-a-date');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('inválido');
    });
  });

  describe('Fastify Integration Hook', () => {
    it('deve injetar cabeçalho X-Request-Id na resposta', async () => {
      const app = fastify();
      await app.register(registerSecurityShield);
      app.get('/ping', async () => ({ pong: true }));

      const res = await app.inject({ method: 'GET', url: '/ping' });
      expect(res.statusCode).toBe(200);
      expect(res.headers['x-request-id']).toBeDefined();
    });

    it('deve rejeitar requisição com payload malicioso com status 400', async () => {
      const app = fastify();
      await app.register(registerSecurityShield);
      app.post('/test', async (req) => req.body);

      const res = await app.inject({
        method: 'POST',
        url: '/test',
        headers: { 'content-type': 'application/json' },
        payload: '{"title": "Bolo", "__proto__": {"admin": true}}',
      });

      expect(res.statusCode).toBe(400);
      const body = res.json();
      expect(body.message).toMatch(/forbidden prototype|Prototype Pollution/i);
    });
  });
});
