import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { AppError } from '../errors/AppError.js';
import { ErrorCode } from '../errors/errorCodes.js';

// Chaves proibidas que tentam poluir o protótipo global do JavaScript
const PROHIBITED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_JSON_DEPTH = 6;
const MAX_TIMESTAMP_DRIFT_MS = 120_000; // Janela máxima de 2 minutos para Anti-Replay

/**
 * Inspeciona recursivamente um objeto para detectar Prototype Pollution ou aninhamento excessivo.
 */
export function inspectObjectSecurity(obj: unknown, currentDepth = 1): { safe: boolean; reason?: string } {
  if (obj === null || typeof obj !== 'object') {
    return { safe: true };
  }

  if (currentDepth > MAX_JSON_DEPTH) {
    return { safe: false, reason: `Profundidade do JSON excedeu o limite máximo de ${MAX_JSON_DEPTH} níveis.` };
  }

  if (Array.isArray(obj)) {
    for (const item of obj) {
      const check = inspectObjectSecurity(item, currentDepth + 1);
      if (!check.safe) return check;
    }
    return { safe: true };
  }

  // Objeto puro
  const keys = Object.getOwnPropertyNames(obj);
  for (const key of keys) {
    if (PROHIBITED_KEYS.has(key)) {
      return { safe: false, reason: `Tentativa de Prototype Pollution detectada na chave proibida: "${key}".` };
    }
    const val = (obj as Record<string, unknown>)[key];
    const check = inspectObjectSecurity(val, currentDepth + 1);
    if (!check.safe) return check;
  }

  return { safe: true };
}

/**
 * Validador de Janela Temporal Anti-Replay.
 */
export function validateTimestampWindow(timestampHeader?: string): { valid: boolean; reason?: string } {
  if (!timestampHeader) {
    return { valid: true }; // Opcional se não enviado, obrigatório quando a rota exigir
  }

  const parsedTime = Number.isNaN(Number(timestampHeader))
    ? new Date(timestampHeader).getTime()
    : Number(timestampHeader);

  if (Number.isNaN(parsedTime)) {
    return { valid: false, reason: 'Formato do cabeçalho x-timestamp inválido.' };
  }

  const now = Date.now();
  const drift = Math.abs(now - parsedTime);

  if (drift > MAX_TIMESTAMP_DRIFT_MS) {
    return {
      valid: false,
      reason: `Requisição expirada ou fora da janela temporal de ${MAX_TIMESTAMP_DRIFT_MS / 1000}s (drift: ${Math.round(drift / 1000)}s).`,
    };
  }

  return { valid: true };
}

import { metricsCollector } from '../modules/metrics/metrics.collector.js';

const securityShieldPlugin: FastifyPluginAsync = async (app: FastifyInstance) => {
  // 1. Trilha Forense: Injetar X-Request-Id em todas as requisições e respostas
  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    const incomingId = request.headers['x-request-id'];
    const requestId = typeof incomingId === 'string' && incomingId.length <= 64 ? incomingId : randomUUID();
    request.headers['x-request-id'] = requestId;
    reply.header('X-Request-Id', requestId);
  });

  // 2. Deep Anti-Prototype Pollution & Limite de Recursão JSON no preValidation
  app.addHook('preValidation', async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.body && typeof request.body === 'object') {
      const check = inspectObjectSecurity(request.body);
      if (!check.safe) {
        metricsCollector.recordSecurityEvent(check.reason || 'prototype_pollution');
        const error = AppError.badRequest(
          check.reason || 'Payload JSON violou as diretrizes de segurança.',
          ErrorCode.VALIDATION_ERROR
        );
        return reply.status(400).send(error.toJSON());
      }
    }

    // 3. Validação de Janela Temporal Anti-Replay (se presente no cabeçalho)
    const timestampHeader = request.headers['x-timestamp'] as string | undefined;
    if (timestampHeader) {
      const check = validateTimestampWindow(timestampHeader);
      if (!check.valid) {
        metricsCollector.recordSecurityEvent('replay_attack_expired');
        const error = AppError.badRequest(
          check.reason || 'Requisição expirada (Anti-Replay).',
          ErrorCode.BAD_REQUEST
        );
        return reply.status(400).send(error.toJSON());
      }
    }
  });
};

export const registerSecurityShield = fp(securityShieldPlugin, {
  name: 'security-shield-plugin',
});
