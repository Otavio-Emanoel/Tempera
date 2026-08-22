import type { FastifyRequest, FastifyReply } from 'fastify';
import { favoritesService } from './favorites.service.js';

export async function toggleFavoriteHandler(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
  const { id } = request.params;
  const result = await favoritesService.toggleFavorite(request.user.uid, id);
  return reply.status(200).send(result);
}

export async function listFavoritesHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await favoritesService.listFavorites(request.user.uid);
  return reply.status(200).send(result);
}

export async function getFavoriteStatusHandler(request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) {
  const { id } = request.params;
  const isFavorite = await favoritesService.isFavorite(request.user.uid, id);
  return reply.status(200).send({ recipeId: id, isFavorite });
}
