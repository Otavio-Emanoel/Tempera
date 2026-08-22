import type { FastifyRequest, FastifyReply } from 'fastify';
import { historyService } from './history.service.js';
import { recordCookingHistorySchema, listHistoryQuerySchema } from './history.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function recordCookingHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = recordCookingHistorySchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de registro inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await historyService.recordCooking(request.user.uid, bodyValidation.data);
  return reply.status(201).send(result);
}

export async function listHistoryHandler(request: FastifyRequest, reply: FastifyReply) {
  const queryValidation = listHistoryQuerySchema.safeParse(request.query);

  if (!queryValidation.success) {
    const error = AppError.badRequest(
      'Parâmetros de listagem inválidos.',
      ErrorCode.VALIDATION_ERROR,
      queryValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await historyService.listHistory(request.user.uid, queryValidation.data);
  return reply.status(200).send(result);
}

export async function getHistoryStatsHandler(request: FastifyRequest, reply: FastifyReply) {
  const stats = await historyService.getHistoryStats(request.user.uid);
  return reply.status(200).send(stats);
}

export async function deleteHistoryHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  await historyService.deleteHistoryItem(request.user.uid, id);
  return reply.status(204).send();
}
