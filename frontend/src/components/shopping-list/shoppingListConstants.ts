import type { ShoppingCategory, ShoppingItem, ShoppingListSummary } from '../../types/api';
import {
  autoCategorizeIngredient,
  normalizeIngredientKey,
  sumOrCombineQuantities,
} from '../../utils/itemCatalog';

export interface MergeNotice {
  message: string;
  previousItem?: ShoppingItem;
  currentId: string;
}

export const CATEGORY_MAP: Record<ShoppingCategory, { label: string; color: string }> = {
  produce: { label: 'Hortifrúti (Frutas & Legumes)', color: 'bg-[#DCFCE7]' },
  butchery: { label: 'Carnes & Proteínas', color: 'bg-[#FEE2E2]' },
  dairy: { label: 'Laticínios & Derivados', color: 'bg-[#FEF3C7]' },
  pantry: { label: 'Mercearia & Grãos', color: 'bg-[#E0F2FE]' },
  spices: { label: 'Temperos & Ervas', color: 'bg-[#FFEDD5]' },
  bakery: { label: 'Padaria & Farinhas', color: 'bg-[#FCE7F3]' },
  other: { label: 'Outros Itens', color: 'bg-[#F3F4F6]' },
};

export const MOCK_SHOPPING_ITEMS: ShoppingItem[] = [
  { id: '1', name: 'Mandioquinha fresca', quantity: '500g', category: 'produce', checked: false },
  { id: '2', name: 'Tomate cereja orgânico', quantity: '1 bandeja', category: 'produce', checked: true },
  { id: '3', name: 'Peito de frango em cubos', quantity: '600g', category: 'butchery', checked: false },
  { id: '4', name: 'Leite de amêndoas sem lactose', quantity: '1 litro', category: 'dairy', checked: false },
  { id: '5', name: 'Azeite de oliva extravirgem', quantity: '1 vidro', category: 'pantry', checked: true },
  { id: '6', name: 'Gengibre fresco', quantity: '1 raiz', category: 'spices', checked: false },
];

/** Agrupa os itens de compras por corredor e calcula os totais do resumo. */
export function buildSummaryFromItems(items: ShoppingItem[]): ShoppingListSummary {
  const grouped: Record<ShoppingCategory, ShoppingItem[]> = {
    produce: [],
    butchery: [],
    dairy: [],
    pantry: [],
    spices: [],
    bakery: [],
    other: [],
  };

  for (const item of items) {
    const cat = item.category || 'other';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }

  return {
    totalItems: items.length,
    checkedItems: items.filter((i) => i.checked).length,
    pendingItems: items.filter((i) => !i.checked).length,
    items,
    groupedByCategory: grouped,
  };
}

/** Localiza item equivalente na lista usando a chave normalizada ou nome exato. */
export function findMatchingShoppingItem(
  items: ShoppingItem[],
  rawName: string,
  excludeId?: string
): ShoppingItem | undefined {
  const targetKey = normalizeIngredientKey(rawName);
  const normalizedFallback = rawName.trim().toLowerCase();

  return items.find((item) => {
    if (excludeId && item.id === excludeId) return false;
    if (targetKey) return normalizeIngredientKey(item.name) === targetKey;
    return item.name.trim().toLowerCase() === normalizedFallback;
  });
}

/** Atualiza otimisticamente o status `checked` de um item preservando agrupamentos. */
export function toggleItemInSummary(
  prev: ShoppingListSummary,
  itemId: string,
  updatedChecked: boolean
): { nextSummary: ShoppingListSummary; pendingCount: number } {
  const updatedItems = (prev.items || []).map((i) =>
    i.id === itemId ? { ...i, checked: updatedChecked } : i
  );

  const grouped = { ...prev.groupedByCategory };
  Object.keys(grouped).forEach((cat) => {
    const catKey = cat as ShoppingCategory;
    if (Array.isArray(grouped[catKey])) {
      grouped[catKey] = grouped[catKey].map((i) =>
        i.id === itemId ? { ...i, checked: updatedChecked } : i
      );
    }
  });

  const checkedCount = updatedItems.filter((i) => i.checked).length;
  const pendingCount = updatedItems.filter((i) => !i.checked).length;

  return {
    pendingCount,
    nextSummary: {
      ...prev,
      totalItems: updatedItems.length,
      checkedItems: checkedCount,
      pendingItems: pendingCount,
      items: updatedItems,
      groupedByCategory: grouped,
    },
  };
}

/** Remove um item do resumo preservando o agrupamento por categoria. */
export function deleteItemFromSummary(
  prev: ShoppingListSummary,
  id: string,
  category: ShoppingCategory
): ShoppingListSummary {
  const updatedItems = prev.items.filter((i) => i.id !== id);
  const grouped = { ...prev.groupedByCategory };
  if (Array.isArray(grouped[category])) {
    grouped[category] = grouped[category].filter((i) => i.id !== id);
  }

  return {
    ...prev,
    totalItems: updatedItems.length,
    checkedItems: updatedItems.filter((i) => i.checked).length,
    pendingItems: updatedItems.filter((i) => !i.checked).length,
    items: updatedItems,
    groupedByCategory: grouped,
  };
}

function isValidShoppingItem(candidate: unknown): candidate is ShoppingItem {
  if (!candidate || typeof candidate !== 'object') return false;
  const item = candidate as Partial<ShoppingItem>;
  return typeof item.id === 'string' && item.id.trim().length > 0 && typeof item.name === 'string' && item.name.trim().length > 0;
}

/** Substitui um item pelo seu novo estado dentro do resumo reconstruído. */
export function replaceItemInSummary(
  prev: ShoppingListSummary,
  targetId: string,
  replacement: ShoppingItem
): ShoppingListSummary {
  if (!isValidShoppingItem(replacement)) return prev;
  return buildSummaryFromItems(
    prev.items.map((item) => (item.id === targetId ? replacement : item))
  );
}

function resolveMergedQuantity(existing: ShoppingItem, incomingQty: string): string {
  return existing.checked
    ? incomingQty
    : sumOrCombineQuantities(existing.quantity, incomingQty);
}

/** Prepara o item mesclado e o aviso com desfazer ao adicionar item já existente. */
export function prepareMergedAdd(
  existing: ShoppingItem,
  qty: string,
  chosenCategory: ShoppingCategory
): { mergedItem: ShoppingItem; updatedCategory: ShoppingCategory; notice: MergeNotice } {
  const mergedQuantity = resolveMergedQuantity(existing, qty);
  const updatedCategory = chosenCategory || existing.category;
  const mergedItem: ShoppingItem = {
    ...existing,
    quantity: mergedQuantity,
    category: updatedCategory,
    checked: false,
  };

  return {
    mergedItem,
    updatedCategory,
    notice: {
      message: existing.checked
        ? `"${existing.name}" reativado na lista com ${mergedQuantity}.`
        : `"${existing.name}" já estava na lista — somado para ${mergedQuantity}!`,
      previousItem: existing,
      currentId: existing.id,
    },
  };
}

/** Prepara o item mesclado e o aviso de soma quando uma edição colide com outro item. */
export function prepareMergedEdit(
  collidingItem: ShoppingItem,
  nextQty: string
): { mergedItem: ShoppingItem; notice: MergeNotice } {
  const mergedQuantity = resolveMergedQuantity(collidingItem, nextQty);
  return {
    mergedItem: {
      ...collidingItem,
      quantity: mergedQuantity,
      checked: false,
    },
    notice: {
      message: `"${collidingItem.name}" já estava na lista — quantidades somadas para ${mergedQuantity}!`,
      currentId: collidingItem.id,
    },
  };
}

/** Substitui o ID temporário pelo registro persistido pela API evitando duplicatas. */
export function reconcileCreatedShoppingItem(
  items: ShoppingItem[],
  tempId: string,
  saved: ShoppingItem
): ShoppingItem[] {
  if (!isValidShoppingItem(saved)) return items;
  const alreadyExists = items.some((item) => item.id === saved.id);
  if (alreadyExists) {
    return items
      .filter((item) => item.id !== tempId)
      .map((item) => (item.id === saved.id ? saved : item));
  }
  return items.map((item) => (item.id === tempId ? saved : item));
}

/** Remove o item editado e atualiza o item colidente no resumo. */
export function applyCollisionEditInSummary(
  prev: ShoppingListSummary,
  removedId: string,
  collidingId: string,
  replacement: ShoppingItem,
  savedId?: string
): ShoppingListSummary {
  if (!isValidShoppingItem(replacement)) return prev;
  return buildSummaryFromItems(
    prev.items
      .filter((i) => i.id !== removedId)
      .map((i) => (i.id === collidingId || (savedId && i.id === savedId) ? replacement : i))
  );
}

/** Cria um item otimista local com auto-categorização quando aplicável. */
export function createLocalShoppingItem(
  trimmedName: string,
  qty: string,
  chosenCategory: ShoppingCategory,
  categoryManuallyPicked: boolean
): ShoppingItem {
  const resolvedCategory = categoryManuallyPicked
    ? chosenCategory
    : autoCategorizeIngredient(trimmedName);

  return {
    id: `temp-${Date.now()}`,
    name: trimmedName,
    quantity: qty,
    category: resolvedCategory,
    checked: false,
  };
}
