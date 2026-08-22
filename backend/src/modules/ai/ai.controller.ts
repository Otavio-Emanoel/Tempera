import type { FastifyRequest, FastifyReply } from 'fastify';
import { aiService } from './ai.service.js';
import {
  generateFromFridgeSchema,
  substituteIngredientSchema,
  nanoTipSchema,
  type GenerateFromFridgeDTO,
  type SubstituteIngredientDTO,
  type NanoTipDTO,
} from './ai.schema.js';
import { authService } from '../auth/auth.service.js';

export async function generateFromFridgeHandler(
  request: FastifyRequest<{ Body: GenerateFromFridgeDTO }>,
  reply: FastifyReply
) {
  const parsed = generateFromFridgeSchema.parse(request.body);
  const profile = request.user?.uid ? await authService.getOrCreateProfile(request.user) : null;
  const result = await aiService.generateRecipeFromFridge(parsed, profile);
  return reply.status(200).send(result);
}

export async function substituteIngredientHandler(
  request: FastifyRequest<{ Body: SubstituteIngredientDTO }>,
  reply: FastifyReply
) {
  const parsed = substituteIngredientSchema.parse(request.body);
  const profile = request.user?.uid ? await authService.getOrCreateProfile(request.user) : null;
  const result = await aiService.substituteIngredient(parsed, profile);
  return reply.status(200).send(result);
}

export async function getNanoTipHandler(
  request: FastifyRequest<{ Body: NanoTipDTO }>,
  reply: FastifyReply
) {
  const parsed = nanoTipSchema.parse(request.body);
  const profile = request.user?.uid ? await authService.getOrCreateProfile(request.user) : null;
  const result = await aiService.getNanoTip(parsed, profile);
  return reply.status(200).send(result);
}
