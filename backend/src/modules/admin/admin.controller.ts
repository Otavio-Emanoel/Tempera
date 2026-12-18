import type { FastifyRequest, FastifyReply } from 'fastify';
import { adminService } from './admin.service.js';
import { updateUserRoleSchema } from './admin.schema.js';
import { metricsCollector } from '../metrics/metrics.collector.js';
import { hostMetricsService } from '../metrics/hostMetrics.service.js';
import { env } from '../../config/env.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

function resolveAllowedOrigin(requestOrigin?: string): string | null {
  if (!requestOrigin) return null;
  if (env.CORS_ORIGIN === '*') {
    return env.NODE_ENV === 'development' ? requestOrigin : null;
  }
  const allowed = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  return allowed.includes(requestOrigin) ? requestOrigin : null;
}

async function buildTelemetrySnapshot() {
  const [summary, server] = await Promise.all([
    Promise.resolve(metricsCollector.getAdminMetricsSummary()),
    hostMetricsService.getHostMetrics(),
  ]);
  return { ...summary, server };
}

export async function listUsersHandler(request: FastifyRequest, reply: FastifyReply) {
  const users = await adminService.listUsers();
  return reply.status(200).send({
    total: users.length,
    users,
  });
}

export async function updateUserRoleHandler(request: FastifyRequest<{ Params: { uid: string } }>, reply: FastifyReply) {
  const { uid } = request.params;
  const bodyValidation = updateUserRoleSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de alteração de role inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const updatedUser = await adminService.setUserRole(uid, bodyValidation.data);
  return reply.status(200).send(updatedUser);
}

export async function getSystemMetricsHandler(_request: FastifyRequest, reply: FastifyReply) {
  const snapshot = await buildTelemetrySnapshot();
  return reply.status(200).send(snapshot);
}

export async function streamSystemMetricsHandler(request: FastifyRequest, reply: FastifyReply) {
  reply.hijack();
  request.raw.setTimeout(0);

  const headers: Record<string, string> = {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  };

  const allowedOrigin = resolveAllowedOrigin(request.headers.origin);
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Access-Control-Allow-Credentials'] = 'true';
    headers.Vary = 'Origin';
  }

  reply.raw.writeHead(200, headers);
  reply.raw.write(': connected\n\n');

  let closed = false;
  let sending = false;

  const pushSnapshot = async () => {
    if (closed || sending || reply.raw.destroyed) return;
    sending = true;
    try {
      const snapshot = await buildTelemetrySnapshot();
      if (!closed && !reply.raw.destroyed) {
        reply.raw.write(`event: metrics\ndata: ${JSON.stringify(snapshot)}\n\n`);
      }
    } catch {
      // Ignora erro pontual de coleta para não derrubar o stream SSE
    } finally {
      sending = false;
    }
  };

  const intervalId = setInterval(() => {
    void pushSnapshot();
  }, 2000);

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(intervalId);
    if (!reply.raw.destroyed) {
      reply.raw.end();
    }
  };

  request.raw.on('close', cleanup);
  reply.raw.on('close', cleanup);

  await pushSnapshot();
}
