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
import { paymentService } from '../payments/payment.service.js';

export async function generateFromFridgeHandler(
  request: FastifyRequest<{ Body: GenerateFromFridgeDTO }>,
  reply: FastifyReply
) {
  const parsed = generateFromFridgeSchema.parse(request.body);

  // 1. Validar e debitar cota diária de IA do usuário (ou permitir ilimitado para Premium)
  const quotaResult = await paymentService.checkAndConsumeAiQuota(request.user.uid);

  // 2. Obter perfil inclusivo
  const profile = request.user?.uid ? await authService.getOrCreateProfile(request.user) : null;

  // 3. Gerar receita com IA
  const recipe = await aiService.generateRecipeFromFridge(parsed, profile);

  return reply.status(200).send({
    ...recipe,
    quota: quotaResult,
  });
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
