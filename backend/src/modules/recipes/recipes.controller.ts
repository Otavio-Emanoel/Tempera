import type { FastifyRequest, FastifyReply } from 'fastify';
import { recipesService } from './recipes.service.js';
import { authService } from '../auth/auth.service.js';
import {
  createRecipeSchema,
  updateRecipeSchema,
  listRecipesQuerySchema,
  nextStepQuerySchema,
} from './recipes.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function createRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = createRecipeSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados da receita inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const recipe = await recipesService.create(bodyValidation.data, request.user.uid);
  return reply.status(201).send(recipe);
}

export async function listRecipesHandler(request: FastifyRequest, reply: FastifyReply) {
  const queryValidation = listRecipesQuerySchema.safeParse(request.query);

  if (!queryValidation.success) {
    const error = AppError.badRequest(
      'Parâmetros de busca inválidos.',
      ErrorCode.VALIDATION_ERROR,
      queryValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const userProfile = await authService.getOrCreateProfile(request.user);
  const result = await recipesService.list(queryValidation.data, userProfile);
  return reply.status(200).send(result);
}

export async function getRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const recipe = await recipesService.getById(id);

  if (!recipe) {
    const error = AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    return reply.status(404).send(error.toJSON());
  }

  return reply.status(200).send(recipe);
}

export async function updateRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const bodyValidation = updateRecipeSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de atualização inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const recipe = await recipesService.update(id, bodyValidation.data);
  return reply.status(200).send(recipe);
}

export async function deleteRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  await recipesService.delete(id);
  return reply.status(204).send();
}

export async function getNextStepHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const queryValidation = nextStepQuerySchema.safeParse(request.query);

  if (!queryValidation.success) {
    const error = AppError.badRequest(
      'Parâmetro currentStep inválido.',
      ErrorCode.VALIDATION_ERROR,
      queryValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await recipesService.getNextStep(id, queryValidation.data.currentStep);
  return reply.status(200).send(result);
}
