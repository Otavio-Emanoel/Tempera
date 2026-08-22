import type { FastifyRequest, FastifyReply } from 'fastify';
import { categoriesService } from './categories.service.js';

export async function listCategoriesHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await categoriesService.listCategories();
  return reply.status(200).send(result);
}
