import type { FastifyRequest, FastifyReply } from 'fastify';
import { recipesService } from './recipes.service.js';
import { authService } from '../auth/auth.service.js';
import {
  createRecipeSchema,
  updateRecipeSchema,
  listRecipesQuerySchema,
  nextStepQuerySchema,
} from './recipes.schema.js';

export async function createRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const bodyValidation = createRecipeSchema.safeParse(request.body);

    if (!bodyValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados da receita inválidos.',
        details: bodyValidation.error.format(),
      });
    }

    const recipe = await recipesService.create(bodyValidation.data, request.user.uid);
    return reply.status(201).send(recipe);
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao criar receita.';
    return reply.status(400).send({
      statusCode: 400,
      error: 'Bad Request',
      message: errorMessage,
    });
  }
}

export async function listRecipesHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const queryValidation = listRecipesQuerySchema.safeParse(request.query);

    if (!queryValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Parâmetros de busca inválidos.',
        details: queryValidation.error.format(),
      });
    }

    const userProfile = await authService.getOrCreateProfile(request.user);
    const result = await recipesService.list(queryValidation.data, userProfile);
    return reply.status(200).send(result);
  } catch (error: unknown) {
    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Falha ao listar receitas.',
    });
  }
}

export async function getRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as { id: string };
    const recipe = await recipesService.getById(id);

    if (!recipe) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: 'Receita não encontrada.',
      });
    }

    return reply.status(200).send(recipe);
  } catch (error: unknown) {
    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Falha ao buscar receita.',
    });
  }
}

export async function updateRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as { id: string };
    const bodyValidation = updateRecipeSchema.safeParse(request.body);

    if (!bodyValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados de atualização inválidos.',
        details: bodyValidation.error.format(),
      });
    }

    const recipe = await recipesService.update(id, bodyValidation.data);
    return reply.status(200).send(recipe);
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao atualizar receita.';
    const statusCode = errorMessage.includes('não encontrada') ? 404 : 400;
    return reply.status(statusCode).send({
      statusCode,
      error: statusCode === 404 ? 'Not Found' : 'Bad Request',
      message: errorMessage,
    });
  }
}

export async function deleteRecipeHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as { id: string };
    await recipesService.delete(id);
    return reply.status(204).send();
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao remover receita.';
    const statusCode = errorMessage.includes('não encontrada') ? 404 : 400;
    return reply.status(statusCode).send({
      statusCode,
      error: statusCode === 404 ? 'Not Found' : 'Bad Request',
      message: errorMessage,
    });
  }
}

export async function getNextStepHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = request.params as { id: string };
    const queryValidation = nextStepQuerySchema.safeParse(request.query);

    if (!queryValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Parâmetro currentStep inválido.',
        details: queryValidation.error.format(),
      });
    }

    const result = await recipesService.getNextStep(id, queryValidation.data.currentStep);
    return reply.status(200).send(result);
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao buscar próximo passo.';
    const statusCode = errorMessage.includes('não encontrada') ? 404 : 400;
    return reply.status(statusCode).send({
      statusCode,
      error: statusCode === 404 ? 'Not Found' : 'Bad Request',
      message: errorMessage,
    });
  }
}
