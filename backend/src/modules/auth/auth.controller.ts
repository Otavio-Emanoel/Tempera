import type { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from './auth.service.js';
import { updateProfileSchema, registerSchema, loginSchema } from './auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function registerHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = registerSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de cadastro inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await authService.register(bodyValidation.data);
  return reply.status(201).send(result);
}

export async function loginHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = loginSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'E-mail ou senha inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await authService.login(bodyValidation.data);
  return reply.status(200).send(result);
}

export async function getMeHandler(request: FastifyRequest, reply: FastifyReply) {
  const profile = await authService.getOrCreateProfile(request.user);
  return reply.status(200).send(profile);
}

export async function updateMeHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = updateProfileSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de atualização inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const updatedProfile = await authService.updateProfile(request.user.uid, bodyValidation.data);
  return reply.status(200).send(updatedProfile);
}
