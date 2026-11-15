'use client';

import React, { useEffect, useMemo, useState } from 'react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import ShoppingCategoryAisles from '../../components/shopping-list/ShoppingCategoryAisles';
import ShoppingListHeader from '../../components/shopping-list/ShoppingListHeader';
import ShoppingQuickAddBar from '../../components/shopping-list/ShoppingQuickAddBar';
import {
  applyCollisionEditInSummary,
  buildSummaryFromItems,
  createLocalShoppingItem,
  deleteItemFromSummary,
  findMatchingShoppingItem,
  MOCK_SHOPPING_ITEMS,
  prepareMergedAdd,
  prepareMergedEdit,
  reconcileCreatedShoppingItem,
  replaceItemInSummary,
  toggleItemInSummary,
  type MergeNotice,
} from '../../components/shopping-list/shoppingListConstants';
import { api } from '../../services/api';
import type { ShoppingCategory, ShoppingItem, ShoppingListSummary } from '../../types/api';
import {
  loadSavedCatalog,
  recordSavedItem,
  removeSavedItem,
  syncCatalogFromItems,
  type SavedItemEntry,
} from '../../utils/itemCatalog';

export default function ShoppingListPage() {
  const [summary, setSummary] = useState<ShoppingListSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [mergeNotice, setMergeNotice] = useState<MergeNotice | null>(null);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  useEffect(() => {
    if (!mergeNotice) return;
    const timer = window.setTimeout(() => setMergeNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [mergeNotice]);

  // Carregar lista de compras
  const fetchShoppingList = async () => {
    setIsLoading(true);
    try {
      const data = await api.shoppingList.getSummary();
      setSummary(data);
      if (Array.isArray(data.items) && data.items.length > 0) {
        setCatalog(syncCatalogFromItems(data.items));
      }
    } catch {
      // Mock inicial caso a API esteja offline
      setSummary(buildSummaryFromItems(MOCK_SHOPPING_ITEMS));
      setCatalog(syncCatalogFromItems(MOCK_SHOPPING_ITEMS));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShoppingList();
  }, []);

  // Alternar checkbox de item
  const handleToggleItem = async (item: ShoppingItem) => {
    const updatedChecked = !item.checked;

    // Atualização otimista
    setSummary((prev) => {
      if (!prev) return null;
      const { nextSummary, pendingCount } = toggleItemInSummary(prev, item.id, updatedChecked);
      try {
        localStorage.setItem('tempera_unread_notifications', pendingCount.toString());
        window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));
      } catch {}
      return nextSummary;
    });

    try {
      await api.shoppingList.updateItem(item.id, { checked: updatedChecked });
    } catch {
      // Local
    }
  };

  // Remover item individual
  const handleDeleteItem = async (id: string, category: ShoppingCategory) => {
    setSummary((prev) => (prev ? deleteItemFromSummary(prev, id, category) : null));
    try {
      await api.shoppingList.deleteItem(id);
    } catch {
      // Local
    }
  };

  // Adicionar ou mesclar item na lista
  const submitShoppingItem = async (
    rawName: string,
    rawQty: string,
    chosenCategory: ShoppingCategory,
    categoryManuallyPicked: boolean
  ) => {
    const trimmedName = rawName.trim();
    if (!trimmedName) return;

    const qty = rawQty.trim() || '1 un';
    const existing = findMatchingShoppingItem(summary?.items || [], trimmedName);
    setIsAdding(true);

    if (existing) {
      const { mergedItem, updatedCategory, notice } = prepareMergedAdd(existing, qty, chosenCategory);
      setSummary((prev) =>
        prev ? replaceItemInSummary(prev, existing.id, mergedItem) : buildSummaryFromItems([mergedItem])
      );
      setCatalog(recordSavedItem({ name: existing.name, quantity: qty, category: updatedCategory }));
      setMergeNotice(notice);

      try {
        const saved = await api.shoppingList.addItem({
          name: trimmedName,
          quantity: qty,
          category: updatedCategory,
        });
        setSummary((prev) => (prev ? replaceItemInSummary(prev, existing.id, saved) : prev));
      } catch {
        // Fallback local já aplicado
      } finally {
        setIsAdding(false);
      }
      return;
    }

    const newItem = createLocalShoppingItem(trimmedName, qty, chosenCategory, categoryManuallyPicked);

    setSummary((prev) => buildSummaryFromItems(prev ? [...prev.items, newItem] : [newItem]));
    setCatalog(recordSavedItem({ name: trimmedName, quantity: qty, category: newItem.category }));

    try {
      const saved = await api.shoppingList.addItem({
        name: newItem.name,
        quantity: newItem.quantity,
        category: newItem.category,
      });
      setSummary((prev) =>
        prev ? buildSummaryFromItems(reconcileCreatedShoppingItem(prev.items, newItem.id, saved)) : prev
      );
    } catch {
      // Local
    } finally {
      setIsAdding(false);
    }
  };

  const handleUndoMerge = async () => {
    if (!mergeNotice?.previousItem) {
      setMergeNotice(null);
      return;
    }
    const { previousItem: previous, currentId } = mergeNotice;
    setSummary((prev) => (prev ? replaceItemInSummary(prev, currentId, previous) : prev));
    setMergeNotice(null);
    try {
      await api.shoppingList.updateItem(previous.id, {
        quantity: previous.quantity,
        checked: previous.checked,
        category: previous.category,
      });
    } catch {
      // Local
    }
  };

  // Salvar edição inline de nome/quantidade
  const handleSaveEditItem = async (item: ShoppingItem, nextName: string, nextQty: string) => {
    const collidingItem = findMatchingShoppingItem(summary?.items || [], nextName, item.id);
    setIsSavingEdit(true);

    if (collidingItem) {
      const { mergedItem, notice } = prepareMergedEdit(collidingItem, nextQty);
      setSummary((prev) =>
        prev ? applyCollisionEditInSummary(prev, item.id, collidingItem.id, mergedItem) : prev
      );
      setCatalog(
        recordSavedItem({
          name: collidingItem.name,
          quantity: nextQty,
          category: collidingItem.category,
        })
      );
      setMergeNotice(notice);

      try {
        const saved = await api.shoppingList.updateItem(item.id, {
          name: nextName,
          quantity: nextQty,
        });
        setSummary((prev) =>
          prev ? applyCollisionEditInSummary(prev, item.id, collidingItem.id, saved, saved.id) : prev
        );
      } catch {
        // Fallback local
      } finally {
        setIsSavingEdit(false);
      }
      return;
    }

    const updatedLocal: ShoppingItem = { ...item, name: nextName, quantity: nextQty };
    setSummary((prev) => (prev ? replaceItemInSummary(prev, item.id, updatedLocal) : prev));
    setCatalog(recordSavedItem({ name: nextName, quantity: nextQty, category: item.category }));

    try {
      const saved = await api.shoppingList.updateItem(item.id, { name: nextName, quantity: nextQty });
      setSummary((prev) => (prev ? replaceItemInSummary(prev, item.id, saved) : prev));
    } catch {
      // Fallback local
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Limpar itens já comprados
  const handleClearChecked = async () => {
    if (!summary || summary.checkedItems === 0) return;
    const confirmClear = window.confirm(
      `Deseja realmente remover os ${summary.checkedItems} ${summary.checkedItems === 1 ? 'item marcado como comprado' : 'itens marcados como comprados'} da sua lista?`
    );
    if (!confirmClear) return;

    setSummary((prev) => (prev ? buildSummaryFromItems(prev.items.filter((i) => !i.checked)) : null));
    try {
      await api.shoppingList.clearChecked();
    } catch {
      // Local
    }
  };

  const currentItems = useMemo(() => summary?.items || [], [summary?.items]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        <ShoppingListHeader
          summary={summary}
          mergeNotice={mergeNotice}
          onClearChecked={handleClearChecked}
          onUndoMerge={handleUndoMerge}
          onDismissMergeNotice={() => setMergeNotice(null)}
        />

        <ShoppingQuickAddBar
          items={currentItems}
          catalog={catalog}
          isAdding={isAdding}
          onSubmitItem={submitShoppingItem}
          onRemoveSavedItem={(key) => setCatalog(removeSavedItem(key))}
        />

        <ShoppingCategoryAisles
          summary={summary}
          isLoading={isLoading}
          isSavingEdit={isSavingEdit}
          onToggleItem={handleToggleItem}
          onDeleteItem={handleDeleteItem}
          onSaveEditItem={handleSaveEditItem}
        />
      </main>
    </div>
  );
}
