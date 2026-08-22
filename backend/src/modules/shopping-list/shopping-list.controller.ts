import type { FastifyRequest, FastifyReply } from 'fastify';
import { shoppingListService } from './shopping-list.service.js';
import {
  createShoppingItemSchema,
  addRecipeToShoppingListSchema,
  updateShoppingItemSchema,
} from './shopping-list.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export async function getShoppingListHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await shoppingListService.getList(request.user.uid);
  return reply.status(200).send(result);
}

export async function addShoppingItemHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = createShoppingItemSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados do item inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const item = await shoppingListService.addItem(request.user.uid, bodyValidation.data);
  return reply.status(201).send(item);
}

export async function addRecipeToShoppingListHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = addRecipeToShoppingListSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Parâmetros para adicionar receita inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const items = await shoppingListService.addRecipeIngredients(request.user.uid, bodyValidation.data);
  return reply.status(201).send({ addedCount: items.length, items });
}

export async function updateShoppingItemHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const bodyValidation = updateShoppingItemSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de atualização inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const updated = await shoppingListService.updateItem(request.user.uid, id, bodyValidation.data);
  return reply.status(200).send(updated);
}

export async function deleteShoppingItemHandler(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  await shoppingListService.deleteItem(request.user.uid, id);
  return reply.status(204).send();
}

export async function clearCheckedItemsHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await shoppingListService.clearChecked(request.user.uid);
  return reply.status(200).send(result);
}

export async function clearAllItemsHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await shoppingListService.clearAll(request.user.uid);
  return reply.status(200).send(result);
}
