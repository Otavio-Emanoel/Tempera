import type { FastifyRequest, FastifyReply } from 'fastify';
import { gamificationService } from './gamification.service.js';
import { completeRecipeSchema, type CompleteRecipeDTO } from './gamification.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function completeRecipeHandler(
  request: FastifyRequest<{ Params: { id: string }; Body: CompleteRecipeDTO }>,
  reply: FastifyReply
) {
  const validation = completeRecipeSchema.safeParse(request.body ?? {});
  if (!validation.success) {
    const error = AppError.badRequest(
      'Dados de conclusão inválidos.',
      ErrorCode.VALIDATION_ERROR,
      validation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const { id } = request.params;
  const result = await gamificationService.completeRecipe(request.user.uid, id, validation.data);
  return reply.status(200).send(result);
}

export async function listAchievementsHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await gamificationService.listAchievements(request.user.uid);
  return reply.status(200).send(result);
}
