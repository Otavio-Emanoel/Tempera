import type { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from './auth.service.js';
import { updateProfileSchema } from './auth.schema.js';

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
