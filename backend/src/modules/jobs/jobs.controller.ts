import type { FastifyRequest, FastifyReply } from 'fastify';
import { jobsService } from './jobs.service.js';
import { createJobSchema } from './jobs.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function createJobHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = createJobSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de criação de tarefa inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const job = jobsService.enqueueJob(bodyValidation.data, request.user.uid);
  return reply.status(202).send(job);
}

export async function getJobStatusHandler(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
  const { id } = request.params;
  const job = jobsService.getJobStatus(id, request.user);
  return reply.status(200).send(job);
}

export async function listJobsHandler(request: FastifyRequest, reply: FastifyReply) {
  const jobs = jobsService.listRecentJobs(request.user);
  return reply.status(200).send({
    total: jobs.length,
    jobs,
  });
}
