'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, X } from 'lucide-react';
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
  prepareMergedAdd,
  prepareMergedEdit,
  reconcileCreatedShoppingItem,
  replaceItemInSummary,
  toggleItemInSummary,
  type MergeNotice,
} from '../../components/shopping-list/shoppingListConstants';
import { api } from '../../services/api';
import { ensureAuthenticatedSession } from '../../services/authSession';
import { useSessionGate } from '../../hooks/useSessionGate';
import { tokenStorage } from '../../services/tokenStorage';
import { getFriendlyErrorMessage } from '../../utils/friendlyError';
import type { ShoppingCategory, ShoppingItem, ShoppingListSummary } from '../../types/api';
import {
  loadSavedCatalog,
  recordSavedItem,
  removeSavedItem,
  syncCatalogFromItems,
  type SavedItemEntry,
} from '../../utils/itemCatalog';

const GUEST_SHOPPING_LIST_KEY = 'tempera_guest_shopping_list_v1';

function isUserAuthenticated(): boolean {
  if (tokenStorage.isGuest()) return false;
  const storage = tokenStorage as typeof tokenStorage & { isAuthenticated?: () => boolean };
  if (typeof storage.isAuthenticated === 'function') {
    return storage.isAuthenticated();
  }
  return Boolean(tokenStorage.getToken());
}

function readGuestShoppingItems(): ShoppingItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GUEST_SHOPPING_LIST_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShoppingItem[]) : null;
  } catch {
    return null;
  }
}

function writeGuestShoppingItems(items: ShoppingItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_SHOPPING_LIST_KEY, JSON.stringify(items));
  } catch {
    // Ignora falha de armazenamento local
  }
}

function syncNotificationsBadge(items: ShoppingItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const pendingCount = items.filter((item) => !item.checked).length;
    localStorage.setItem('tempera_unread_notifications', pendingCount.toString());
    window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));
  } catch {
    // Ignora falha de armazenamento local
  }
}

export default function ShoppingListPage() {
  const gate = useSessionGate('guest-or-auth');
  const [summary, setSummary] = useState<ShoppingListSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [mergeNotice, setMergeNotice] = useState<MergeNotice | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsLoginError, setNeedsLoginError] = useState(false);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  useEffect(() => {
    if (!mergeNotice) return;
    const timer = window.setTimeout(() => setMergeNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [mergeNotice]);

  const applySummary = useCallback((nextSummary: ShoppingListSummary, persistGuest: boolean) => {
    setSummary(nextSummary);
    syncNotificationsBadge(nextSummary.items);
    if (persistGuest) {
      writeGuestShoppingItems(nextSummary.items);
    }
  }, []);

  const reportApiError = useCallback((err: unknown) => {
    const friendly = getFriendlyErrorMessage(err, 'lista');
    setNeedsLoginError(friendly.isAuthError);
    setErrorMessage(friendly.message);
  }, []);

  // Carregar lista de compras (backend quando autenticado; localStorage em modo visitante)
  const fetchShoppingList = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setNeedsLoginError(false);

    const sessionUser = await ensureAuthenticatedSession();
    if (!sessionUser) {
      const savedGuestItems = readGuestShoppingItems();
      const initialItems = savedGuestItems !== null ? savedGuestItems : [];
      const guestSummary = buildSummaryFromItems(initialItems);
      applySummary(guestSummary, false);
      if (initialItems.length > 0) {
        setCatalog(syncCatalogFromItems(initialItems));
      }
      setIsLoading(false);
      return;
    }

    try {
      const data = await api.shoppingList.getSummary();
      applySummary(data, false);
      if (Array.isArray(data.items) && data.items.length > 0) {
        setCatalog(syncCatalogFromItems(data.items));
      }
    } catch (err: unknown) {
      reportApiError(err);
      setSummary(buildSummaryFromItems([]));
    } finally {
      setIsLoading(false);
    }
  }, [applySummary, reportApiError]);

  useEffect(() => {
    if (gate.status !== 'authenticated' && gate.status !== 'guest') return;
    void fetchShoppingList();
  }, [fetchShoppingList, gate.status]);

  // Alternar checkbox de item
  const handleToggleItem = async (item: ShoppingItem) => {
    const updatedChecked = !item.checked;
    const previousSummary = summary;
    setErrorMessage(null);
    setNeedsLoginError(false);

    if (!previousSummary) return;
    const { nextSummary } = toggleItemInSummary(previousSummary, item.id, updatedChecked);

    if (!isUserAuthenticated()) {
      applySummary(nextSummary, true);
      return;
    }

    applySummary(nextSummary, false);
    try {
      const saved = await api.shoppingList.updateItem(item.id, { checked: updatedChecked });
      if (saved?.id) {
        setSummary((prev) => {
          if (!prev) return prev;
          const reconciled = replaceItemInSummary(prev, item.id, saved);
          syncNotificationsBadge(reconciled.items);
          return reconciled;
        });
      }
    } catch (err: unknown) {
      applySummary(previousSummary, false);
      reportApiError(err);
    }
  };

  // Remover item individual
  const handleDeleteItem = async (id: string, category: ShoppingCategory) => {
    const previousSummary = summary;
    setErrorMessage(null);
    setNeedsLoginError(false);
    if (!previousSummary) return;

    const nextSummary = deleteItemFromSummary(previousSummary, id, category);

    if (!isUserAuthenticated()) {
      applySummary(nextSummary, true);
      return;
    }

    applySummary(nextSummary, false);
    try {
      await api.shoppingList.deleteItem(id);
    } catch (err: unknown) {
      applySummary(previousSummary, false);
      reportApiError(err);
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
    const previousSummary = summary;
    setIsAdding(true);
    setErrorMessage(null);
    setNeedsLoginError(false);

    if (existing) {
      const { mergedItem, updatedCategory, notice } = prepareMergedAdd(existing, qty, chosenCategory);
      const nextSummary = previousSummary
        ? replaceItemInSummary(previousSummary, existing.id, mergedItem)
        : buildSummaryFromItems([mergedItem]);

      if (!isUserAuthenticated()) {
        applySummary(nextSummary, true);
        setCatalog(recordSavedItem({ name: existing.name, quantity: qty, category: updatedCategory }));
        setMergeNotice(notice);
        setIsAdding(false);
        return;
      }

      applySummary(nextSummary, false);
      setCatalog(recordSavedItem({ name: existing.name, quantity: qty, category: updatedCategory }));
      setMergeNotice(notice);

      try {
        const saved = await api.shoppingList.addItem({
          name: trimmedName,
          quantity: qty,
          category: updatedCategory,
        });
        setSummary((prev) => {
          if (!prev) return prev;
          const reconciled = replaceItemInSummary(prev, existing.id, saved);
          syncNotificationsBadge(reconciled.items);
          return reconciled;
        });
      } catch (err: unknown) {
        if (previousSummary) applySummary(previousSummary, false);
        setMergeNotice(null);
        reportApiError(err);
      } finally {
        setIsAdding(false);
      }
      return;
    }

    const newItem = createLocalShoppingItem(trimmedName, qty, chosenCategory, categoryManuallyPicked);
    const nextSummary = buildSummaryFromItems(
      previousSummary ? [...previousSummary.items, newItem] : [newItem]
    );

    if (!isUserAuthenticated()) {
      applySummary(nextSummary, true);
      setCatalog(recordSavedItem({ name: trimmedName, quantity: qty, category: newItem.category }));
      setIsAdding(false);
      return;
    }

    applySummary(nextSummary, false);
    setCatalog(recordSavedItem({ name: trimmedName, quantity: qty, category: newItem.category }));

    try {
      const saved = await api.shoppingList.addItem({
        name: newItem.name,
        quantity: newItem.quantity,
        category: newItem.category,
      });
      setSummary((prev) => {
        if (!prev) return prev;
        const reconciled = buildSummaryFromItems(
          reconcileCreatedShoppingItem(prev.items, newItem.id, saved)
        );
        syncNotificationsBadge(reconciled.items);
        return reconciled;
      });
    } catch (err: unknown) {
      if (previousSummary) applySummary(previousSummary, false);
      reportApiError(err);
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
    const previousSummary = summary;
    setMergeNotice(null);
    setErrorMessage(null);
    setNeedsLoginError(false);

    if (!previousSummary) return;
    const nextSummary = replaceItemInSummary(previousSummary, currentId, previous);

    if (!isUserAuthenticated()) {
      applySummary(nextSummary, true);
      return;
    }

    applySummary(nextSummary, false);
    try {
      await api.shoppingList.updateItem(previous.id, {
        quantity: previous.quantity,
        checked: previous.checked,
        category: previous.category,
      });
    } catch (err: unknown) {
      applySummary(previousSummary, false);
      reportApiError(err);
    }
  };

  // Salvar edição inline de nome/quantidade
  const handleSaveEditItem = async (item: ShoppingItem, nextName: string, nextQty: string) => {
    const collidingItem = findMatchingShoppingItem(summary?.items || [], nextName, item.id);
    const previousSummary = summary;
    setIsSavingEdit(true);
    setErrorMessage(null);
    setNeedsLoginError(false);

    if (collidingItem) {
      const { mergedItem, notice } = prepareMergedEdit(collidingItem, nextQty);
      const nextSummary = previousSummary
        ? applyCollisionEditInSummary(previousSummary, item.id, collidingItem.id, mergedItem)
        : buildSummaryFromItems([mergedItem]);

      if (!isUserAuthenticated()) {
        applySummary(nextSummary, true);
        setCatalog(
          recordSavedItem({
            name: collidingItem.name,
            quantity: nextQty,
            category: collidingItem.category,
          })
        );
        setMergeNotice(notice);
        setIsSavingEdit(false);
        return;
      }

      applySummary(nextSummary, false);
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
        setSummary((prev) => {
          if (!prev) return prev;
          const reconciled = applyCollisionEditInSummary(prev, item.id, collidingItem.id, saved, saved.id);
          syncNotificationsBadge(reconciled.items);
          return reconciled;
        });
      } catch (err: unknown) {
        if (previousSummary) applySummary(previousSummary, false);
        setMergeNotice(null);
        reportApiError(err);
      } finally {
        setIsSavingEdit(false);
      }
      return;
    }

    const updatedLocal: ShoppingItem = { ...item, name: nextName, quantity: nextQty };
    const nextSummary = previousSummary
      ? replaceItemInSummary(previousSummary, item.id, updatedLocal)
      : buildSummaryFromItems([updatedLocal]);

    if (!isUserAuthenticated()) {
      applySummary(nextSummary, true);
      setCatalog(recordSavedItem({ name: nextName, quantity: nextQty, category: item.category }));
      setIsSavingEdit(false);
      return;
    }

    applySummary(nextSummary, false);
    setCatalog(recordSavedItem({ name: nextName, quantity: nextQty, category: item.category }));

    try {
      const saved = await api.shoppingList.updateItem(item.id, { name: nextName, quantity: nextQty });
      setSummary((prev) => {
        if (!prev) return prev;
        const reconciled = replaceItemInSummary(prev, item.id, saved);
        syncNotificationsBadge(reconciled.items);
        return reconciled;
      });
    } catch (err: unknown) {
      if (previousSummary) applySummary(previousSummary, false);
      reportApiError(err);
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

    const previousSummary = summary;
    setErrorMessage(null);
    setNeedsLoginError(false);

    const nextSummary = buildSummaryFromItems(previousSummary.items.filter((i) => !i.checked));

    if (!isUserAuthenticated()) {
      applySummary(nextSummary, true);
      return;
    }

    applySummary(nextSummary, false);
    try {
      await api.shoppingList.clearChecked();
    } catch (err: unknown) {
      applySummary(previousSummary, false);
      reportApiError(err);
    }
  };

  const currentItems = useMemo(() => summary?.items || [], [summary?.items]);

  if (gate.status === 'checking' || gate.status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin" />
      </div>
    );
  }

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

        {errorMessage && (
          <div
            role="alert"
            className="bg-[#FEE2E2] text-[#991B1B] neo-border-sm rounded-2xl px-4 py-3 mb-6 flex items-start justify-between gap-3 text-xs font-bold"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>{errorMessage}</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void fetchShoppingList()}
                    className="underline font-black text-[#0C0A09] cursor-pointer"
                  >
                    Tentar novamente
                  </button>
                  {needsLoginError && (
                    <Link href="/login" className="underline font-black text-[#0C0A09]">
                      Fazer Login →
                    </Link>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Fechar erro"
              className="p-1 text-[#991B1B] hover:text-[#0C0A09] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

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
