import type { FastifyRequest, FastifyReply } from 'fastify';
import { gamificationService } from './gamification.service.js';
import type { CompleteRecipeDTO } from './gamification.schema.js';

export async function completeRecipeHandler(
  request: FastifyRequest<{ Params: { id: string }; Body: CompleteRecipeDTO }>,
  reply: FastifyReply
) {
  const { id } = request.params;
  const result = await gamificationService.completeRecipe(request.user.uid, id, request.body);
  return reply.status(200).send(result);
}

export async function listAchievementsHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await gamificationService.listAchievements(request.user.uid);
  return reply.status(200).send(result);
}
