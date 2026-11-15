'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Plus,
  Trash2,
  Check,
  Calendar,
  Sparkles,
  RefreshCw,
  Tag,
  CheckCircle2,
  History,
  X,
  Undo2,
  Pencil,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { ShoppingListSummary, ShoppingItem, ShoppingCategory } from '../../types/api';
import {
  autoCategorizeIngredient,
  getItemSuggestions,
  getRecentSavedItems,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  removeSavedItem,
  sumOrCombineQuantities,
  syncCatalogFromItems,
  type ItemSuggestion,
  type SavedItemEntry,
} from '../../utils/itemCatalog';

const CATEGORY_MAP: Record<ShoppingCategory, { label: string; color: string }> = {
  produce: { label: 'Hortifrúti (Frutas & Legumes)', color: 'bg-[#DCFCE7]' },
  butchery: { label: 'Carnes & Proteínas', color: 'bg-[#FEE2E2]' },
  dairy: { label: 'Laticínios & Derivados', color: 'bg-[#FEF3C7]' },
  pantry: { label: 'Mercearia & Grãos', color: 'bg-[#E0F2FE]' },
  spices: { label: 'Temperos & Ervas', color: 'bg-[#FFEDD5]' },
  bakery: { label: 'Padaria & Farinhas', color: 'bg-[#FCE7F3]' },
  other: { label: 'Outros Itens', color: 'bg-[#F3F4F6]' },
};

function buildSummaryFromItems(items: ShoppingItem[]): ShoppingListSummary {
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

export default function ShoppingListPage() {
  const [summary, setSummary] = useState<ShoppingListSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Formulário de adição rápida
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('1 un');
  const [newItemCategory, setNewItemCategory] = useState<ShoppingCategory>('produce');
  const [categoryManuallyPicked, setCategoryManuallyPicked] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Catálogo local salvo + sugestões ao digitar
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mergeNotice, setMergeNotice] = useState<{
    message: string;
    previousItem?: ShoppingItem;
    currentId: string;
  } | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemName, setEditItemName] = useState('');
  const [editItemQuantity, setEditItemQuantity] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const autocompleteRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
      const mockItems: ShoppingItem[] = [
        { id: '1', name: 'Mandioquinha fresca', quantity: '500g', category: 'produce', checked: false },
        { id: '2', name: 'Tomate cereja orgânico', quantity: '1 bandeja', category: 'produce', checked: true },
        { id: '3', name: 'Peito de frango em cubos', quantity: '600g', category: 'butchery', checked: false },
        { id: '4', name: 'Leite de amêndoas sem lactose', quantity: '1 litro', category: 'dairy', checked: false },
        { id: '5', name: 'Azeite de oliva extravirgem', quantity: '1 vidro', category: 'pantry', checked: true },
        { id: '6', name: 'Gengibre fresco', quantity: '1 raiz', category: 'spices', checked: false },
      ];

      setSummary(buildSummaryFromItems(mockItems));
      setCatalog(syncCatalogFromItems(mockItems));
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
      const updatedItems = (prev.items || []).map((i) =>
        i.id === item.id ? { ...i, checked: updatedChecked } : i
      );

      const grouped = { ...prev.groupedByCategory };
      Object.keys(grouped).forEach((cat) => {
        const catKey = cat as ShoppingCategory;
        if (Array.isArray(grouped[catKey])) {
          grouped[catKey] = grouped[catKey].map((i) =>
            i.id === item.id ? { ...i, checked: updatedChecked } : i
          );
        }
      });

      const checkedCount = updatedItems.filter((i) => i.checked).length;
      const pendingCount = updatedItems.filter((i) => !i.checked).length;

      try {
        localStorage.setItem('tempera_unread_notifications', pendingCount.toString());
        window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));
      } catch {}

      return {
        ...prev,
        totalItems: updatedItems.length,
        checkedItems: checkedCount,
        pendingItems: pendingCount,
        items: updatedItems,
        groupedByCategory: grouped,
      };
    });

    try {
      await api.shoppingList.updateItem(item.id, { checked: updatedChecked });
    } catch {
      // Local
    }
  };

  // Remover item individual
  const handleDeleteItem = async (id: string, category: ShoppingCategory) => {
    setSummary((prev) => {
      if (!prev) return null;
      const updatedItems = prev.items.filter((i) => i.id !== id);
      const grouped = { ...prev.groupedByCategory };
      grouped[category] = grouped[category].filter((i) => i.id !== id);

      return {
        ...prev,
        totalItems: updatedItems.length,
        checkedItems: updatedItems.filter((i) => i.checked).length,
        pendingItems: updatedItems.filter((i) => !i.checked).length,
        items: updatedItems,
        groupedByCategory: grouped,
      };
    });

    try {
      await api.shoppingList.deleteItem(id);
    } catch {
      // Local
    }
  };

  const suggestions = useMemo(
    () => getItemSuggestions(newItemName, catalog, summary?.items || [], 7),
    [newItemName, catalog, summary?.items]
  );

  const recentSavedItems = useMemo(() => getRecentSavedItems(catalog, 8), [catalog]);

  const handleNameInputChange = (val: string) => {
    setNewItemName(val);
    setShowSuggestions(true);
    if (!categoryManuallyPicked && val.trim()) {
      setNewItemCategory(autoCategorizeIngredient(val));
    }
  };

  const submitShoppingItem = async (
    rawName: string,
    rawQty: string,
    chosenCategory: ShoppingCategory
  ) => {
    const trimmedName = rawName.trim();
    if (!trimmedName) {
      setNewItemName('');
      return;
    }

    const qty = rawQty.trim() || '1 un';
    const targetKey = normalizeIngredientKey(trimmedName);
    const existing = summary?.items.find((item) => {
      if (targetKey) return normalizeIngredientKey(item.name) === targetKey;
      return item.name.trim().toLowerCase() === trimmedName.toLowerCase();
    });

    setIsAdding(true);
    setShowSuggestions(false);

    if (existing) {
      const mergedQuantity = existing.checked
        ? qty
        : sumOrCombineQuantities(existing.quantity, qty);
      const updatedCategory = chosenCategory || existing.category;
      const mergedItem: ShoppingItem = {
        ...existing,
        quantity: mergedQuantity,
        category: updatedCategory,
        checked: false,
      };

      setSummary((prev) => {
        if (!prev) return buildSummaryFromItems([mergedItem]);
        return buildSummaryFromItems(
          prev.items.map((item) => (item.id === existing.id ? mergedItem : item))
        );
      });

      setCatalog(
        recordSavedItem({
          name: existing.name,
          quantity: qty,
          category: updatedCategory,
        })
      );

      setMergeNotice({
        message: existing.checked
          ? `"${existing.name}" reativado na lista com ${mergedQuantity}.`
          : `"${existing.name}" já estava na lista — somado para ${mergedQuantity}!`,
        previousItem: existing,
        currentId: existing.id,
      });

      try {
        const saved = await api.shoppingList.addItem({
          name: trimmedName,
          quantity: qty,
          category: updatedCategory,
        });
        setSummary((prev) => {
          if (!prev) return prev;
          return buildSummaryFromItems(
            prev.items.map((item) => (item.id === existing.id ? saved : item))
          );
        });
      } catch {
        // Fallback local já aplicado
      } finally {
        setIsAdding(false);
        setNewItemName('');
        setNewItemQuantity('1 un');
        setCategoryManuallyPicked(false);
      }
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const resolvedCategory = categoryManuallyPicked
      ? chosenCategory
      : autoCategorizeIngredient(trimmedName);

    const newItem: ShoppingItem = {
      id: tempId,
      name: trimmedName,
      quantity: qty,
      category: resolvedCategory,
      checked: false,
    };

    setSummary((prev) => {
      if (!prev) return buildSummaryFromItems([newItem]);
      return buildSummaryFromItems([...prev.items, newItem]);
    });

    setCatalog(
      recordSavedItem({
        name: trimmedName,
        quantity: qty,
        category: resolvedCategory,
      })
    );

    try {
      const saved = await api.shoppingList.addItem({
        name: newItem.name,
        quantity: newItem.quantity,
        category: newItem.category,
      });

      setSummary((prev) => {
        if (!prev) return prev;
        const alreadyExists = prev.items.some((item) => item.id === saved.id);
        const reconciled = alreadyExists
          ? prev.items
              .filter((item) => item.id !== tempId)
              .map((item) => (item.id === saved.id ? saved : item))
          : prev.items.map((item) => (item.id === tempId ? saved : item));
        return buildSummaryFromItems(reconciled);
      });
    } catch {
      // Local
    } finally {
      setIsAdding(false);
      setNewItemName('');
      setNewItemQuantity('1 un');
      setCategoryManuallyPicked(false);
    }
  };

  // Adicionar item avulso
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitShoppingItem(newItemName, newItemQuantity, newItemCategory);
  };

  const handleSelectSuggestion = (suggestion: ItemSuggestion) => {
    setNewItemName(suggestion.name);
    if (!newItemQuantity.trim() || newItemQuantity.trim() === '1 un') {
      setNewItemQuantity(suggestion.lastQuantity || '1 un');
    }
    setNewItemCategory(suggestion.category);
    setCategoryManuallyPicked(true);
    setShowSuggestions(false);
  };

  const handleUndoMerge = async () => {
    if (!mergeNotice?.previousItem) {
      setMergeNotice(null);
      return;
    }
    const previous = mergeNotice.previousItem;
    setSummary((prev) => {
      if (!prev) return prev;
      return buildSummaryFromItems(
        prev.items.map((item) => (item.id === mergeNotice.currentId ? previous : item))
      );
    });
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

  const startEditingItem = (item: ShoppingItem) => {
    setEditingItemId(item.id);
    setEditItemName(item.name);
    setEditItemQuantity(item.quantity);
  };

  const cancelEditingItem = () => {
    setEditingItemId(null);
    setEditItemName('');
    setEditItemQuantity('');
  };

  const handleSaveEditItem = async (item: ShoppingItem) => {
    const nextName = editItemName.trim();
    const nextQty = editItemQuantity.trim();
    if (!nextName || !nextQty) return;

    const nextKey = normalizeIngredientKey(nextName);
    const collidingItem = summary?.items.find((other) => {
      if (other.id === item.id) return false;
      if (nextKey) return normalizeIngredientKey(other.name) === nextKey;
      return other.name.trim().toLowerCase() === nextName.toLowerCase();
    });

    setIsSavingEdit(true);
    setEditingItemId(null);

    if (collidingItem) {
      const mergedQuantity = collidingItem.checked
        ? nextQty
        : sumOrCombineQuantities(collidingItem.quantity, nextQty);
      const mergedItem: ShoppingItem = {
        ...collidingItem,
        quantity: mergedQuantity,
        checked: false,
      };

      setSummary((prev) => {
        if (!prev) return prev;
        return buildSummaryFromItems(
          prev.items
            .filter((i) => i.id !== item.id)
            .map((i) => (i.id === collidingItem.id ? mergedItem : i))
        );
      });

      setCatalog(
        recordSavedItem({
          name: collidingItem.name,
          quantity: nextQty,
          category: collidingItem.category,
        })
      );

      setMergeNotice({
        message: `"${collidingItem.name}" já estava na lista — quantidades somadas para ${mergedQuantity}!`,
        currentId: collidingItem.id,
      });

      try {
        const saved = await api.shoppingList.updateItem(item.id, {
          name: nextName,
          quantity: nextQty,
        });
        setSummary((prev) => {
          if (!prev) return prev;
          return buildSummaryFromItems(
            prev.items
              .filter((i) => i.id !== item.id)
              .map((i) => (i.id === saved.id || i.id === collidingItem.id ? saved : i))
          );
        });
      } catch {
        // Fallback local
      } finally {
        setIsSavingEdit(false);
      }
      return;
    }

    const updatedLocal: ShoppingItem = {
      ...item,
      name: nextName,
      quantity: nextQty,
    };

    setSummary((prev) => {
      if (!prev) return prev;
      return buildSummaryFromItems(
        prev.items.map((i) => (i.id === item.id ? updatedLocal : i))
      );
    });

    setCatalog(
      recordSavedItem({
        name: nextName,
        quantity: nextQty,
        category: item.category,
      })
    );

    try {
      const saved = await api.shoppingList.updateItem(item.id, {
        name: nextName,
        quantity: nextQty,
      });
      setSummary((prev) => {
        if (!prev) return prev;
        return buildSummaryFromItems(
          prev.items.map((i) => (i.id === item.id ? saved : i))
        );
      });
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

    setSummary((prev) => {
      if (!prev) return null;
      const updatedItems = prev.items.filter((i) => !i.checked);
      const grouped: Record<ShoppingCategory, ShoppingItem[]> = {
        produce: [],
        butchery: [],
        dairy: [],
        pantry: [],
        spices: [],
        bakery: [],
        other: [],
      };

      updatedItems.forEach((item) => {
        if (!grouped[item.category]) grouped[item.category] = [];
        grouped[item.category].push(item);
      });

      return {
        totalItems: updatedItems.length,
        checkedItems: 0,
        pendingItems: updatedItems.length,
        items: updatedItems,
        groupedByCategory: grouped,
      };
    });

    try {
      await api.shoppingList.clearChecked();
    } catch {
      // Local
    }
  };

  const progressPercent = summary && summary.totalItems > 0
    ? Math.round((summary.checkedItems / summary.totalItems) * 100)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <ShoppingCart className="w-5 h-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Lista de Compras Inteligente
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Itens organizados por corredores de supermercado para você economizar tempo
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/meal-planner"
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-3.5 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <Calendar className="w-4 h-4 text-[#F57820]" />
              <span>Ver Cardápio</span>
            </Link>

            {summary && summary.checkedItems > 0 && (
              <button
                onClick={handleClearChecked}
                className="bg-[#FEE2E2] hover:bg-[#FCA5A5] text-[#DC2626] px-3.5 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors"
              >
                Limpar Comprados ({summary.checkedItems})
              </button>
            )}
          </div>
        </div>

        {/* BARRA DE PROGRESSO DO CARRINHO */}
        {summary && summary.totalItems > 0 && (
          <div className="bg-white neo-border neo-shadow-sm rounded-2xl p-4 sm:p-5 mb-6 space-y-2">
            <div className="flex items-center justify-between text-xs font-black font-display">
              <span className="flex items-center gap-1.5 text-[#0C0A09]">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                <span>Progresso das Compras</span>
              </span>
              <span className="text-[#F57820]">
                {summary.checkedItems} de {summary.totalItems} itens ({progressPercent}%)
              </span>
            </div>

            <div className="w-full bg-[#FFF9F2] h-3.5 rounded-full neo-border-sm overflow-hidden">
              <div
                className="h-full bg-[#16A34A] transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* TOAST DE SOMA / MESCLAGEM */}
        {mergeNotice && (
          <div className="bg-[#DCFCE7] neo-border-sm rounded-2xl px-4 py-3 mb-4 flex items-center justify-between gap-3">
            <p className="text-xs font-black text-[#0C0A09] font-display">
              {mergeNotice.message}
            </p>
            <div className="flex items-center gap-2 flex-shrink-0">
              {mergeNotice.previousItem && (
                <button
                  type="button"
                  onClick={handleUndoMerge}
                  className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black font-display flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Desfazer</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMergeNotice(null)}
                aria-label="Fechar aviso"
                className="text-[#787878] hover:text-[#0C0A09] p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* INPUT DE ADIÇÃO RÁPIDA COM AUTOCOMPLETE LOCAL */}
        <div ref={autocompleteRef} className="relative mb-8 space-y-3">
          <form
            onSubmit={handleAddItem}
            className="bg-white neo-border neo-shadow-sm rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center gap-2"
          >
            <div className="sm:flex-[3] w-full min-w-0 relative">
              <input
                type="text"
                aria-label="Nome do item para lista de compras"
                placeholder="Adicionar item (ex: Abacate, Castanhas, Farinha sem glúten)..."
                value={newItemName}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => handleNameInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowSuggestions(false);
                }}
                autoComplete="off"
                className="w-full min-w-0 bg-[#FFF9F2] neo-border-sm px-3 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
              />
            </div>

            <input
              type="text"
              aria-label="Quantidade do item"
              placeholder="Qtd (ex: 2 un)"
              value={newItemQuantity}
              onChange={(e) => setNewItemQuantity(e.target.value)}
              className="sm:flex-1 w-full min-w-0 bg-[#FFF9F2] neo-border-sm px-3 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            />

            <select
              aria-label="Categoria do produto"
              value={newItemCategory}
              onChange={(e) => {
                setCategoryManuallyPicked(true);
                setNewItemCategory(e.target.value as ShoppingCategory);
              }}
              className="sm:flex-[2] w-full min-w-0 bg-[#FFF9F2] neo-border-sm px-3 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            >
              <option value="produce">Hortifrúti</option>
              <option value="butchery">Carnes & Aves</option>
              <option value="dairy">Laticínios</option>
              <option value="pantry">Mercearia</option>
              <option value="spices">Temperos</option>
              <option value="bakery">Padaria</option>
              <option value="other">Outros</option>
            </select>

            <button
              type="submit"
              disabled={isAdding || !newItemName.trim()}
              className="w-full sm:w-auto bg-[#F57820] hover:bg-[#D8620D] text-white px-5 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-50 flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar</span>
            </button>
          </form>

          {/* DROPDOWN DE SUGESTÕES AO DIGITAR */}
          {showSuggestions && newItemName.trim().length > 0 && suggestions.length > 0 && (
            <div className="bg-white neo-border neo-shadow rounded-2xl overflow-hidden divide-y-2 divide-[#0C0A09]/10">
              <div className="px-3.5 py-2 bg-[#FFF9F2] flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-[#787878]">
                <span>Sugestões salvas e do catálogo</span>
                <span>{suggestions.length} encontradas</span>
              </div>
              {suggestions.map((suggestion) => (
                <div
                  key={suggestion.key}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[#FFF9F2] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(suggestion)}
                    className="flex-1 min-w-0 text-left flex flex-wrap items-center gap-2 cursor-pointer"
                  >
                    <span className="text-xs font-black text-[#0C0A09] font-display">
                      {suggestion.name}
                    </span>
                    <span className="text-[10px] font-bold text-[#787878] bg-[#FFF9F2] px-2 py-0.5 rounded-md border border-[#0C0A09]/20">
                      {suggestion.lastQuantity}
                    </span>
                    {suggestion.source === 'user' && (
                      <span className="text-[10px] font-black text-[#0C0A09] bg-[#FED74C] px-2 py-0.5 rounded-md">
                        Salvo ({suggestion.usageCount}x)
                      </span>
                    )}
                    {suggestion.inCurrentList && (
                      <span className="text-[10px] font-black text-[#9A3412] bg-[#FFEDD5] px-2 py-0.5 rounded-md">
                        {suggestion.inCurrentList.checked
                          ? 'Comprado · reativar'
                          : `Na lista (${suggestion.inCurrentList.quantity}) · somar`}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        submitShoppingItem(
                          suggestion.name,
                          newItemQuantity.trim() !== '1 un' && newItemQuantity.trim()
                            ? newItemQuantity
                            : suggestion.lastQuantity || '1 un',
                          suggestion.category
                        )
                      }
                      className="bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black font-display cursor-pointer"
                    >
                      {suggestion.inCurrentList && !suggestion.inCurrentList.checked ? '+ Somar' : '+ Add'}
                    </button>
                    {suggestion.source === 'user' && (
                      <button
                        type="button"
                        onClick={() => setCatalog(removeSavedItem(suggestion.key))}
                        title="Remover dos itens salvos localmente"
                        className="p-1 text-[#787878] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CHIPS DE ITENS SALVOS LOCALMENTE */}
          {recentSavedItems.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap px-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#787878] uppercase tracking-wider">
                <History className="w-3.5 h-3.5 text-[#F57820]" />
                <span>Salvos:</span>
              </span>
              {recentSavedItems.map((savedItem) => {
                const inList = (summary?.items || []).find(
                  (it) => normalizeIngredientKey(it.name) === savedItem.key
                );
                return (
                  <button
                    key={savedItem.key}
                    type="button"
                    onClick={() =>
                      submitShoppingItem(
                        savedItem.name,
                        savedItem.lastQuantity || '1 un',
                        savedItem.category
                      )
                    }
                    className={`px-2.5 py-1 rounded-xl neo-border-sm text-[11px] font-black font-display transition-colors cursor-pointer flex items-center gap-1.5 ${
                      inList && !inList.checked
                        ? 'bg-[#FED74C] text-[#0C0A09] hover:bg-[#F57820] hover:text-white'
                        : 'bg-white text-[#0C0A09] hover:bg-[#FED74C]'
                    }`}
                  >
                    <span>
                      {inList && !inList.checked ? `+ ${savedItem.name} (${inList.quantity})` : `+ ${savedItem.name}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* LISTAGEM POR CORREDORES DE MERCADO */}
        {isLoading || !summary ? (
          <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
            <div className="w-10 h-10 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin mx-auto" />
            <p className="font-display font-black text-xs text-[#0C0A09]">
              Organizando sua lista de compras...
            </p>
          </div>
        ) : summary.totalItems === 0 ? (
          <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
            <ShoppingCart className="w-12 h-12 text-[#F57820] mx-auto" />
            <h3 className="text-lg font-black text-[#0C0A09] font-display">
              Sua lista de compras está vazia!
            </h3>
            <p className="text-xs text-[#787878] max-w-sm mx-auto">
              Adicione itens manualmente no formulário acima ou transfira com 1 clique direto do{' '}
              <strong>Planejador Semanal</strong>.
            </p>
            <Link
              href="/meal-planner"
              className="inline-block bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-5 py-2.5 rounded-xl neo-border font-display text-xs font-black mt-2"
            >
              Ir ao Planejador Semanal
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {(Object.keys(CATEGORY_MAP) as ShoppingCategory[]).map((categoryKey) => {
              const categoryItems = summary.groupedByCategory[categoryKey] || [];
              if (categoryItems.length === 0) return null;

              const catInfo = CATEGORY_MAP[categoryKey];

              return (
                <div
                  key={categoryKey}
                  className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 sm:p-6"
                >
                  <div
                    className="flex items-center gap-2 border-b pb-3 mb-4"
                    aria-label={`Categoria ${catInfo.label}: ${categoryItems.length} ${categoryItems.length === 1 ? 'item' : 'itens'}`}
                  >
                    <Tag className="w-4 h-4 text-[#F57820]" />
                    <h2 className="text-base font-black text-[#0C0A09] font-display">
                      {catInfo.label} ({categoryItems.length})
                    </h2>
                  </div>

                  <div className="space-y-2">
                    {categoryItems.map((item) => {
                      const isEditing = editingItemId === item.id;

                      if (isEditing) {
                        return (
                          <form
                            key={item.id}
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSaveEditItem(item);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="p-3 rounded-xl neo-border-sm bg-white flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                          >
                            <input
                              type="text"
                              aria-label="Editar nome do item"
                              value={editItemName}
                              onChange={(e) => setEditItemName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') cancelEditingItem();
                              }}
                              autoFocus
                              placeholder="Nome do item"
                              className="flex-[2] min-w-0 bg-[#FFF9F2] neo-border-sm px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#0C0A09] focus:outline-none"
                            />
                            <input
                              type="text"
                              aria-label="Editar quantidade do item"
                              value={editItemQuantity}
                              onChange={(e) => setEditItemQuantity(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') cancelEditingItem();
                              }}
                              placeholder="Qtd (ex: 500g)"
                              className="sm:w-32 min-w-0 bg-[#FFF9F2] neo-border-sm px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#0C0A09] focus:outline-none"
                            />
                            <div className="flex items-center justify-end gap-1.5 flex-shrink-0">
                              <button
                                type="submit"
                                disabled={isSavingEdit || !editItemName.trim() || !editItemQuantity.trim()}
                                className="bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] px-2.5 py-1.5 rounded-lg neo-border-sm text-[11px] font-black font-display flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                title="Salvar alterações"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Salvar</span>
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditingItem}
                                className="bg-[#FFF9F2] hover:bg-gray-100 text-[#0C0A09] p-1.5 rounded-lg neo-border-sm cursor-pointer"
                                title="Cancelar edição"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </form>
                        );
                      }

                      return (
                        <div
                          key={item.id}
                          role="checkbox"
                          aria-checked={item.checked}
                          tabIndex={0}
                          onClick={() => handleToggleItem(item)}
                          onKeyDown={(e) => {
                            if (e.key === ' ' || e.key === 'Enter') {
                              e.preventDefault();
                              handleToggleItem(item);
                            }
                          }}
                          className={`p-3 rounded-xl neo-border-sm flex items-center justify-between gap-3 cursor-pointer transition-all ${
                            item.checked
                              ? 'bg-gray-100 opacity-60'
                              : 'bg-[#FFF9F2] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div
                              className={`w-5 h-5 rounded-md neo-border-sm flex items-center justify-center flex-shrink-0 transition-colors ${
                                item.checked ? 'bg-[#16A34A] text-white' : 'bg-white'
                              }`}
                            >
                              {item.checked && <Check className="w-3.5 h-3.5" />}
                            </div>

                            <span
                              className={`text-xs font-bold text-[#0C0A09] truncate ${
                                item.checked ? 'line-through text-gray-500' : ''
                              }`}
                            >
                              {item.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditingItem(item);
                              }}
                              title="Clique para editar quantidade ou nome"
                              className="text-xs font-black text-[#F57820] bg-white hover:bg-[#FED74C]/40 px-2 py-0.5 rounded-lg border border-[#0C0A09]/15 cursor-pointer transition-colors"
                            >
                              {item.quantity}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditingItem(item);
                              }}
                              className="text-gray-500 hover:text-[#0C0A09] p-1 cursor-pointer"
                              title="Editar nome ou quantidade"
                              aria-label={`Editar ${item.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteItem(item.id, categoryKey);
                              }}
                              className="text-gray-400 hover:text-[#DC2626] p-1 cursor-pointer"
                              title="Remover item"
                              aria-label={`Remover ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
