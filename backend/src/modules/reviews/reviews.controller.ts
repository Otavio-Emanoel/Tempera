import type { FastifyRequest, FastifyReply } from 'fastify';
import { reviewsService } from './reviews.service.js';
import { authService } from '../auth/auth.service.js';
import { createReviewSchema, listReviewsQuerySchema, updateReviewSchema } from './reviews.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function createOrUpdateReviewHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const bodyValidation = createReviewSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados da avaliação inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const userProfile = await authService.getOrCreateProfile(request.user);
  const review = await reviewsService.createOrUpdateReview(id, userProfile, bodyValidation.data);

  return reply.status(201).send(review);
}

export async function getReviewsSummaryHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const queryValidation = listReviewsQuerySchema.safeParse(request.query);

  if (!queryValidation.success) {
    const error = AppError.badRequest(
      'Parâmetros de consulta inválidos.',
      ErrorCode.VALIDATION_ERROR,
      queryValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const summary = await reviewsService.getReviewsSummary(id, queryValidation.data);
  return reply.status(200).send(summary);
}

export async function getMyReviewHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const review = await reviewsService.getUserReview(id, request.user.uid);

  if (!review) {
    const error = AppError.notFound('Você ainda não avaliou esta receita.', ErrorCode.NOT_FOUND);
    return reply.status(404).send(error.toJSON());
  }

  return reply.status(200).send(review);
}

export async function deleteReviewHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const isAdmin = Boolean(request.user?.admin === true || request.user?.role === 'ADMIN');
  const targetUid = (request.query as { userId?: string })?.userId || request.user.uid;

  await reviewsService.deleteReview(id, targetUid, request.user.uid, isAdmin);
  return reply.status(204).send();
}

export async function updateReviewHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id, targetUserId } = request.params as { id: string; targetUserId: string };
  const bodyValidation = updateReviewSchema.safeParse(request.body ?? {});

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de atualização da avaliação inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const isAdmin = Boolean(request.user?.admin === true || request.user?.role === 'ADMIN');
  const updated = await reviewsService.updateReview(
    id,
    targetUserId,
    request.user.uid,
    isAdmin,
    bodyValidation.data
  );

  return reply.status(200).send(updated);
}
