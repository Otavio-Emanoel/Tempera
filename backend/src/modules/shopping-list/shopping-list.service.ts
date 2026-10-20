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
import type { Recipe } from '../recipes/recipes.schema.js';

export class ShoppingListService {
  private getUserShoppingCollection(uid: string) {
    return getDb().collection('users').doc(uid).collection('shopping_list');
  }

  /**
   * Obtém a lista de compras do usuário com métricas e itens agrupados por categoria.
   */
  async getList(uid: string): Promise<ShoppingListSummary> {
    const snapshot = await this.getUserShoppingCollection(uid).orderBy('createdAt', 'desc').get();
    const items = snapshot.docs.map((doc) => doc.data() as ShoppingListItem);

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
   * Adiciona um item avulso na lista de compras do usuário.
   */
  async addItem(uid: string, dto: CreateShoppingItemDTO): Promise<ShoppingListItem> {
    const id = randomUUID();
    const now = new Date().toISOString();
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

    await this.getUserShoppingCollection(uid).doc(id).set(item);
    return item;
  }

  /**
   * Adiciona os ingredientes de uma receita inteira na lista de compras.
   */
  async addRecipeIngredients(uid: string, dto: AddRecipeToShoppingListDTO): Promise<ShoppingListItem[]> {
    const recipeDoc = await getDb().collection('recipes').doc(dto.recipeId).get();

    if (!recipeDoc.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const recipe = recipeDoc.data() as Recipe;
    const now = new Date().toISOString();
    const collection = this.getUserShoppingCollection(uid);

    // Filtrar ingredientes selecionados (ou usar todos se não especificado)
    const allIngredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    let targetIngredients = allIngredients;
    if (dto.selectedIngredients?.length) {
      const selectedSet = new Set(dto.selectedIngredients.map((i) => i.toLowerCase().trim()));
      targetIngredients = allIngredients.filter((ing) =>
        Boolean(ing?.name && selectedSet.has(ing.name.toLowerCase().trim()))
      );
    }

    const addedItems: ShoppingListItem[] = [];
    const batch = getDb().batch();

    for (const ing of targetIngredients) {
      const id = randomUUID();
      const category = autoCategorizeIngredient(ing.name);

      const item: ShoppingListItem = {
        id,
        name: ing.name,
        quantity: ing.quantity,
        category,
        checked: false,
        sourceRecipeId: recipe.id,
        sourceRecipeTitle: recipe.title,
        createdAt: now,
        updatedAt: now,
      };

      batch.set(collection.doc(id), item);
      addedItems.push(item);
    }

    await batch.commit();
    return addedItems;
  }

  /**
   * Atualiza um item da lista de compras.
   */
  async updateItem(uid: string, itemId: string, dto: UpdateShoppingItemDTO): Promise<ShoppingListItem> {
    const docRef = this.getUserShoppingCollection(uid).doc(itemId);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Item da lista de compras não encontrado.', ErrorCode.SHOPPING_ITEM_NOT_FOUND);
    }

    const existing = doc.data() as ShoppingListItem;
    const now = new Date().toISOString();

    const updated: ShoppingListItem = {
      ...existing,
      name: dto.name !== undefined ? dto.name : existing.name,
      quantity: dto.quantity !== undefined ? dto.quantity : existing.quantity,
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
