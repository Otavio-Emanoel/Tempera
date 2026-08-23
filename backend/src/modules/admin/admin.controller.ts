import type { FastifyRequest, FastifyReply } from 'fastify';
import { adminService } from './admin.service.js';
import { updateUserRoleSchema } from './admin.schema.js';
import { metricsCollector } from '../metrics/metrics.collector.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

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

export async function getSystemMetricsHandler(request: FastifyRequest, reply: FastifyReply) {
  const summary = metricsCollector.getAdminMetricsSummary();
  return reply.status(200).send(summary);
}
