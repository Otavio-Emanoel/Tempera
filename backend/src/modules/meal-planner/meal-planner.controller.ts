import type { FastifyRequest, FastifyReply } from 'fastify';
import { mealPlannerService } from './meal-planner.service.js';
import { authService } from '../auth/auth.service.js';
import { setMealSlotSchema, removeMealSlotSchema } from './meal-planner.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function getWeeklyPlanHandler(request: FastifyRequest, reply: FastifyReply) {
  const plan = await mealPlannerService.getWeeklyPlan(request.user.uid);
  return reply.status(200).send(plan);
}

export async function setMealSlotHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = setMealSlotSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de agendamento de refeição inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const updatedPlan = await mealPlannerService.setSlot(request.user.uid, bodyValidation.data);
  return reply.status(200).send(updatedPlan);
}

export async function removeMealSlotHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = removeMealSlotSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Parâmetros para desmarcar refeição inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const updatedPlan = await mealPlannerService.removeSlot(request.user.uid, bodyValidation.data);
  return reply.status(200).send(updatedPlan);
}

export async function generateAiPlanHandler(request: FastifyRequest, reply: FastifyReply) {
  const userProfile = await authService.getOrCreateProfile(request.user);
  const plan = await mealPlannerService.generateAiPlan(request.user.uid, userProfile);
  return reply.status(200).send(plan);
}

export async function exportToShoppingListHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await mealPlannerService.exportToShoppingList(request.user.uid);
  return reply.status(200).send(result);
}
