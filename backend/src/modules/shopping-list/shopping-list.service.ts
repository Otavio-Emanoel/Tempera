import { randomUUID } from 'node:crypto';
import { getDb } from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';
import {
  ShoppingCategory,
  type CreateShoppingItemDTO,
  type AddRecipeToShoppingListDTO,
  type UpdateShoppingItemDTO,
  type ShoppingListItem,
  type ShoppingListSummary,
} from './shopping-list.schema.js';
import { autoCategorizeIngredient } from './shopping-list.categorizer.js';
import { recipesService } from '../recipes/recipes.service.js';
import { normalizeShoppingItemKey, sumOrCombineQuantities } from './shopping-list.utils.js';

export class ShoppingListService {
  private getUserShoppingCollection(uid: string) {
    return getDb().collection('users').doc(uid).collection('shopping_list');
  }

  /**
   * Obtém a lista de compras do usuário com métricas e itens agrupados por categoria.
   */
  async getList(uid: string): Promise<ShoppingListSummary> {
    let items: ShoppingListItem[] = [];
    try {
      const snapshot = await this.getUserShoppingCollection(uid).orderBy('createdAt', 'desc').get();
      items = snapshot.docs.map((doc) => doc.data() as ShoppingListItem);
    } catch {
      const snapshot = await this.getUserShoppingCollection(uid).get();
      items = snapshot.docs
        .map((doc) => doc.data() as ShoppingListItem)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }

    const totalItems = items.length;
    const checkedItems = items.filter((i) => i.checked).length;
    const pendingItems = totalItems - checkedItems;

    // Inicializar agrupamento por categoria
    const groupedByCategory: Record<ShoppingCategory, ShoppingListItem[]> = {
      [ShoppingCategory.PRODUCE]: [],
      [ShoppingCategory.BUTCHERY]: [],
      [ShoppingCategory.DAIRY]: [],
      [ShoppingCategory.PANTRY]: [],
      [ShoppingCategory.SPICES]: [],
      [ShoppingCategory.BAKERY]: [],
      [ShoppingCategory.OTHER]: [],
    };

    items.forEach((item) => {
      const category = item.category || ShoppingCategory.OTHER;
      if (!groupedByCategory[category]) {
        groupedByCategory[category] = [];
      }
      groupedByCategory[category].push(item);
    });

    return {
      totalItems,
      checkedItems,
      pendingItems,
      items,
      groupedByCategory,
    };
  }

  /**
   * Adiciona um item avulso na lista de compras do usuário, somando quantidades caso um item equivalente já exista.
   */
  async addItem(uid: string, dto: CreateShoppingItemDTO): Promise<ShoppingListItem> {
    const collection = this.getUserShoppingCollection(uid);
    const now = new Date().toISOString();
    const targetKey = normalizeShoppingItemKey(dto.name);

    if (targetKey) {
      const existingSnap = await collection.get();
      let existing: ShoppingListItem | null = null;
      for (const doc of existingSnap.docs) {
        const data = doc.data() as ShoppingListItem;
        if (normalizeShoppingItemKey(data.name) === targetKey) {
          existing = data;
          break;
        }
      }

      if (existing) {
        const mergedQuantity = existing.checked
          ? dto.quantity
          : sumOrCombineQuantities(existing.quantity, dto.quantity);
        const updated: ShoppingListItem = {
          ...existing,
          quantity: mergedQuantity,
          category: dto.category || existing.category || autoCategorizeIngredient(existing.name),
          checked: false,
          updatedAt: now,
        };

        await collection.doc(existing.id).set(updated, { merge: true });
        return updated;
      }
    }

    const id = randomUUID();
    const category = dto.category || autoCategorizeIngredient(dto.name);

    const item: ShoppingListItem = {
      id,
      name: dto.name,
      quantity: dto.quantity,
      category,
      checked: false,
      sourceRecipeId: null,
      sourceRecipeTitle: null,
      createdAt: now,
      updatedAt: now,
    };

    await collection.doc(id).set(item);
    return item;
  }

  /**
   * Adiciona os ingredientes de uma receita inteira na lista de compras (inclusive receitas geradas por IA),
   * mesclando e somando quantidades de ingredientes equivalentes já existentes na lista.
   */
  async addRecipeIngredients(uid: string, dto: AddRecipeToShoppingListDTO): Promise<ShoppingListItem[]> {
    const fetchedRecipe = await recipesService.getById(dto.recipeId, uid);
    const customIngredients = Array.isArray(dto.ingredients) ? dto.ingredients : [];

    if (!fetchedRecipe && customIngredients.length === 0) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const recipeId = fetchedRecipe?.id || dto.recipeId;
    const recipeTitle = fetchedRecipe?.title || dto.recipeTitle || 'Receita Tempera';
    const baseIngredients =
      customIngredients.length > 0
        ? customIngredients
        : Array.isArray(fetchedRecipe?.ingredients)
          ? fetchedRecipe!.ingredients
          : [];

    const now = new Date().toISOString();
    const collection = this.getUserShoppingCollection(uid);

    // Filtrar ingredientes selecionados (ou usar todos se não especificado)
    let targetIngredients = baseIngredients;
    if (dto.selectedIngredients?.length) {
      const selectedSet = new Set(dto.selectedIngredients.map((i) => normalizeShoppingItemKey(i)));
      targetIngredients = baseIngredients.filter((ing) =>
        Boolean(ing?.name && selectedSet.has(normalizeShoppingItemKey(ing.name)))
      );
    }

    // Mesclar ingredientes repetidos dentro da própria receita antes de salvar
    const consolidatedIngredients = new Map<string, { name: string; quantity: string }>();
    for (const ing of targetIngredients) {
      if (!ing?.name) continue;
      const key = normalizeShoppingItemKey(ing.name) || ing.name.toLowerCase().trim();
      const prev = consolidatedIngredients.get(key);
      if (prev) {
        prev.quantity = sumOrCombineQuantities(prev.quantity, ing.quantity);
      } else {
        consolidatedIngredients.set(key, { name: ing.name, quantity: ing.quantity });
      }
    }

    // Mapear itens já existentes na lista do usuário para evitar duplicatas
    const existingSnap = await collection.get();
    const existingByKey = new Map<string, ShoppingListItem>();
    for (const doc of existingSnap.docs) {
      const data = doc.data() as ShoppingListItem;
      const key = normalizeShoppingItemKey(data.name);
      if (key && !existingByKey.has(key)) {
        existingByKey.set(key, data);
      }
    }

    const addedItems: ShoppingListItem[] = [];
    const batch = getDb().batch();

    for (const [key, ing] of consolidatedIngredients.entries()) {
      const existing = existingByKey.get(key);
      if (existing) {
        const mergedQuantity = existing.checked
          ? ing.quantity
          : sumOrCombineQuantities(existing.quantity, ing.quantity);
        const updated: ShoppingListItem = {
          ...existing,
          quantity: mergedQuantity,
          checked: false,
          sourceRecipeId: recipeId,
          sourceRecipeTitle: recipeTitle,
          updatedAt: now,
        };
        batch.set(collection.doc(existing.id), updated, { merge: true });
        existingByKey.set(key, updated);
        addedItems.push(updated);
      } else {
        const id = randomUUID();
        const category = autoCategorizeIngredient(ing.name);

        const item: ShoppingListItem = {
          id,
          name: ing.name,
          quantity: ing.quantity,
          category,
          checked: false,
          sourceRecipeId: recipeId,
          sourceRecipeTitle: recipeTitle,
          createdAt: now,
          updatedAt: now,
        };

        batch.set(collection.doc(id), item);
        existingByKey.set(key, item);
        addedItems.push(item);
      }
    }

    await batch.commit();
    return addedItems;
  }

  /**
   * Atualiza nome, quantidade, categoria ou status de um item da lista.
   * Caso o novo nome coincida com outro item equivalente já existente, mescla e soma as quantidades.
   */
  async updateItem(uid: string, itemId: string, dto: UpdateShoppingItemDTO): Promise<ShoppingListItem> {
    const collection = this.getUserShoppingCollection(uid);
    const docRef = collection.doc(itemId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Item da lista de compras não encontrado.', ErrorCode.SHOPPING_ITEM_NOT_FOUND);
    }

    const existing = doc.data() as ShoppingListItem;
    const now = new Date().toISOString();
    const nextName = dto.name !== undefined ? dto.name : existing.name;
    const nextQuantity = dto.quantity !== undefined ? dto.quantity : existing.quantity;
    const targetKey = dto.name !== undefined ? normalizeShoppingItemKey(nextName) : '';

    if (targetKey && targetKey !== normalizeShoppingItemKey(existing.name)) {
      const snap = await collection.get();
      let duplicateItem: ShoppingListItem | null = null;
      for (const otherDoc of snap.docs) {
        const data = otherDoc.data() as ShoppingListItem;
        if (data.id !== existing.id && normalizeShoppingItemKey(data.name) === targetKey) {
          duplicateItem = data;
          break;
        }
      }

      if (duplicateItem) {
        const mergedQuantity = duplicateItem.checked
          ? nextQuantity
          : sumOrCombineQuantities(duplicateItem.quantity, nextQuantity);
        const merged: ShoppingListItem = {
          ...duplicateItem,
          quantity: mergedQuantity,
          category: dto.category !== undefined ? dto.category : duplicateItem.category,
          checked: dto.checked !== undefined ? dto.checked : false,
          updatedAt: now,
        };

        await collection.doc(duplicateItem.id).set(merged, { merge: true });
        await docRef.delete();
        return merged;
      }
    }

    const updated: ShoppingListItem = {
      ...existing,
      name: nextName,
      quantity: nextQuantity,
      category: dto.category !== undefined ? dto.category : existing.category,
      checked: dto.checked !== undefined ? dto.checked : existing.checked,
      updatedAt: now,
    };

    await docRef.set(updated, { merge: true });
    return updated;
  }

  /**
   * Remove um item da lista de compras.
   */
  async deleteItem(uid: string, itemId: string): Promise<void> {
    const docRef = this.getUserShoppingCollection(uid).doc(itemId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Item da lista de compras não encontrado.', ErrorCode.SHOPPING_ITEM_NOT_FOUND);
    }

    await docRef.delete();
  }

  /**
   * Limpa todos os itens já marcados como comprados (checked: true).
   */
  async clearChecked(uid: string): Promise<{ deletedCount: number }> {
    const collection = this.getUserShoppingCollection(uid);
    const snapshot = await collection.where('checked', '==', true).get();

    if (snapshot.empty) {
      return { deletedCount: 0 };
    }

    const docs = snapshot.docs;
    const CHUNK_SIZE = 500;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const chunk = docs.slice(i, i + CHUNK_SIZE);
      const batch = getDb().batch();
      chunk.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    }

    return { deletedCount: snapshot.size };
  }

  /**
   * Limpa a lista de compras inteira do usuário.
   */
  async clearAll(uid: string): Promise<{ deletedCount: number }> {
    const collection = this.getUserShoppingCollection(uid);
    const snapshot = await collection.get();

    if (snapshot.empty) {
      return { deletedCount: 0 };
    }

    const docs = snapshot.docs;
    const CHUNK_SIZE = 500;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const chunk = docs.slice(i, i + CHUNK_SIZE);
      const batch = getDb().batch();
      chunk.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    }

    return { deletedCount: snapshot.size };
  }
}

export const shoppingListService = new ShoppingListService();
