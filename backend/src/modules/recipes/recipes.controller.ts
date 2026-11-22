import type { FastifyRequest, FastifyReply } from 'fastify';
import { recipesService } from './recipes.service.js';
import { forYouService } from './for-you.service.js';
import { authService } from '../auth/auth.service.js';
import { gamificationService } from '../gamification/gamification.service.js';
import {
  createRecipeSchema,
  updateRecipeSchema,
  listRecipesQuerySchema,
  nextStepQuerySchema,
  forYouQuerySchema,
  matchRecipesByIngredientsSchema,
} from './recipes.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function createRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    const error = AppError.unauthorized('Requer autenticação prévia.', ErrorCode.AUTH_UNAUTHORIZED);
    return reply.status(401).send(error.toJSON());
  }

  const bodyValidation = createRecipeSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados da receita inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const isAdmin = Boolean(request.user?.admin === true || request.user?.role === 'ADMIN');
  const userProfile = await authService.getOrCreateProfile(request.user);

  const recipe = await recipesService.create(
    bodyValidation.data,
    request.user.uid,
    isAdmin,
    userProfile.displayName
  );

  let gamification: Awaited<ReturnType<typeof gamificationService.awardRecipeCreationPoints>> | undefined;
  try {
    gamification = await gamificationService.awardRecipeCreationPoints(request.user.uid, recipe);
  } catch {
    // Pontuação é complementar: nunca bloqueia criação da receita
  }

  return reply.status(201).send({
    ...recipe,
    ...(gamification ? { gamification } : {}),
  });
}

export async function listMyRecipesHandler(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    const error = AppError.unauthorized('Requer autenticação prévia.', ErrorCode.AUTH_UNAUTHORIZED);
    return reply.status(401).send(error.toJSON());
  }

  const items = await recipesService.listByCreator(request.user.uid);
  return reply.status(200).send({ items });
}

export async function matchRecipesByIngredientsHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = matchRecipesByIngredientsSchema.safeParse(request.body ?? {});

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Informe ao menos um ingrediente válido para buscar receitas.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const userProfile = request.user ? await authService.getOrCreateProfile(request.user) : null;
  const result = await recipesService.matchByIngredients(
    bodyValidation.data.ingredients,
    userProfile,
    bodyValidation.data.limit
  );
  return reply.status(200).send(result);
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

  const userProfile = request.user ? await authService.getOrCreateProfile(request.user) : null;
  const result = await recipesService.list(queryValidation.data, userProfile);
  return reply.status(200).send(result);
}

export async function getForYouHandler(request: FastifyRequest, reply: FastifyReply) {
  const queryValidation = forYouQuerySchema.safeParse(request.query);

  if (!queryValidation.success) {
    const error = AppError.badRequest(
      'Parâmetros da consulta ForYou inválidos.',
      ErrorCode.VALIDATION_ERROR,
      queryValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const userProfile = request.user ? await authService.getOrCreateProfile(request.user) : null;
  const result = await forYouService.getForYouFeed(queryValidation.data, userProfile);
  return reply.status(200).send(result);
}

export async function getRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const recipe = await recipesService.getById(id, request.user?.uid);

  if (!recipe) {
    const error = AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    return reply.status(404).send(error.toJSON());
  }

  return reply.status(200).send(recipe);
}

export async function updateRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    const error = AppError.unauthorized('Requer autenticação prévia.', ErrorCode.AUTH_UNAUTHORIZED);
    return reply.status(401).send(error.toJSON());
  }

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

  const isAdmin = Boolean(request.user?.admin === true || request.user?.role === 'ADMIN');
  const recipe = await recipesService.update(id, bodyValidation.data, request.user.uid, isAdmin);
  return reply.status(200).send(recipe);
}

export async function deleteRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    const error = AppError.unauthorized('Requer autenticação prévia.', ErrorCode.AUTH_UNAUTHORIZED);
    return reply.status(401).send(error.toJSON());
  }

  const { id } = request.params as { id: string };
  const isAdmin = Boolean(request.user?.admin === true || request.user?.role === 'ADMIN');
  await recipesService.delete(id, request.user.uid, isAdmin);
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
