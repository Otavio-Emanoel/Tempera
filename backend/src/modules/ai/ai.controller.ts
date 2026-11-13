import type { FastifyRequest, FastifyReply } from 'fastify';
import { aiService } from './ai.service.js';
import {
  generateFromFridgeSchema,
  substituteIngredientSchema,
  nanoTipSchema,
  refineAiRecipeSchema,
  type GenerateFromFridgeDTO,
  type SubstituteIngredientDTO,
  type NanoTipDTO,
  type RefineAiRecipeDTO,
} from './ai.schema.js';
import { authService } from '../auth/auth.service.js';
import { paymentService } from '../payments/payment.service.js';

function formatQuotaPayload(quota: Awaited<ReturnType<typeof paymentService.checkAndConsumeAiQuota>>) {
  return {
    ...quota,
    remaining: typeof quota.remainingToday === 'number' ? quota.remainingToday : 9999,
    isUnlimited: quota.isPremium,
  };
}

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

  // 4. Salvar automaticamente a receita no histórico do usuário
  const savedRecipe = await aiService.saveAiRecipe(request.user.uid, recipe, {
    promptIngredients: parsed.ingredients,
    mealType: parsed.mealType,
  });

  return reply.status(200).send({
    ...savedRecipe,
    quota: formatQuotaPayload(quotaResult),
  });
}

export async function listAiHistoryHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const items = await aiService.listAiRecipes(request.user.uid);
  return reply.status(200).send({ items });
}

export async function getAiRecipeHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const recipe = await aiService.getAiRecipeById(request.user.uid, request.params.id);
  return reply.status(200).send(recipe);
}

export async function refineAiRecipeHandler(
  request: FastifyRequest<{ Params: { id: string }; Body: RefineAiRecipeDTO }>,
  reply: FastifyReply
) {
  const parsed = refineAiRecipeSchema.parse(request.body);

  // Validar e debitar cota diária de IA do usuário
  const quotaResult = await paymentService.checkAndConsumeAiQuota(request.user.uid);

  const profile = request.user?.uid ? await authService.getOrCreateProfile(request.user) : null;
  const updatedRecipe = await aiService.refineAiRecipe(request.user.uid, request.params.id, parsed, profile);

  return reply.status(200).send({
    ...updatedRecipe,
    quota: formatQuotaPayload(quotaResult),
  });
}

export async function deleteAiRecipeHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const result = await aiService.deleteAiRecipe(request.user.uid, request.params.id);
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
