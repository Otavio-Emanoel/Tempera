import type { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from './auth.service.js';
import { updateProfileSchema, registerSchema, loginSchema } from './auth.schema.js';

export async function registerHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const bodyValidation = registerSchema.safeParse(request.body);

    if (!bodyValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados de cadastro inválidos.',
        details: bodyValidation.error.format(),
      });
    }

    const result = await authService.register(bodyValidation.data);
    return reply.status(201).send(result);
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao realizar cadastro.';
    return reply.status(400).send({
      statusCode: 400,
      error: 'Bad Request',
      message: errorMessage,
    });
  }
}

export async function loginHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const bodyValidation = loginSchema.safeParse(request.body);

    if (!bodyValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'E-mail ou senha inválidos.',
        details: bodyValidation.error.format(),
      });
    }

    const result = await authService.login(bodyValidation.data);
    return reply.status(200).send(result);
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao realizar login.';
    return reply.status(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: errorMessage,
    });
  }
}

export async function getMeHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const profile = await authService.getOrCreateProfile(request.user);
    return reply.status(200).send(profile);
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Falha ao buscar perfil do usuário.',
    });
  }
}

export async function updateMeHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const bodyValidation = updateProfileSchema.safeParse(request.body);

    if (!bodyValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados de atualização inválidos.',
        details: bodyValidation.error.format(),
      });
    }

    const updatedProfile = await authService.updateProfile(request.user.uid, bodyValidation.data);
    return reply.status(200).send(updatedProfile);
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Falha ao atualizar perfil do usuário.',
    });
  }
}

