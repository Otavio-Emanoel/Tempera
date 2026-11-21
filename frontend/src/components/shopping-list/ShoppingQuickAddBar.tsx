'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { History, Plus, X } from 'lucide-react';
import type { ShoppingCategory, ShoppingItem } from '../../types/api';
import {
  autoCategorizeIngredient,
  getItemSuggestions,
  getRecentSavedItems,
  normalizeIngredientKey,
  type ItemSuggestion,
  type SavedItemEntry,
} from '../../utils/itemCatalog';

interface ShoppingQuickAddBarProps {
  items: ShoppingItem[];
  catalog: SavedItemEntry[];
  isAdding: boolean;
  onSubmitItem: (
    rawName: string,
    rawQty: string,
    chosenCategory: ShoppingCategory,
    categoryManuallyPicked: boolean
  ) => Promise<void>;
  onRemoveSavedItem: (key: string) => void;
}

/**
 * Barra de adição rápida com auto-categorização, dropdown de autocomplete
 * local e chips de itens recentes salvos no navegador.
 */
export default function ShoppingQuickAddBar({
  items,
  catalog,
  isAdding,
  onSubmitItem,
  onRemoveSavedItem,
}: ShoppingQuickAddBarProps) {
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('1 un');
  const [newItemCategory, setNewItemCategory] = useState<ShoppingCategory>('produce');
  const [categoryManuallyPicked, setCategoryManuallyPicked] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const autocompleteRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(
    () => getItemSuggestions(newItemName, catalog, items, 7),
    [newItemName, catalog, items]
  );

  const recentSavedItems = useMemo(() => {
    const activeKeys = new Set(
      items.map((it) => normalizeIngredientKey(it.name)).filter(Boolean)
    );
    return getRecentSavedItems(catalog, 16)
      .filter((entry) => !activeKeys.has(entry.key))
      .slice(0, 8);
  }, [catalog, items]);

  const handleNameInputChange = (val: string) => {
    setNewItemName(val);
    setShowSuggestions(true);
    if (!categoryManuallyPicked && val.trim()) {
      setNewItemCategory(autoCategorizeIngredient(val));
    }
  };

  const triggerSubmit = async (
    rawName: string,
    rawQty: string,
    chosenCategory: ShoppingCategory
  ) => {
    if (!rawName.trim()) {
      setNewItemName('');
      return;
    }

    setShowSuggestions(false);
    try {
      await onSubmitItem(rawName, rawQty, chosenCategory, categoryManuallyPicked);
    } finally {
      setNewItemName('');
      setNewItemQuantity('1 un');
      setCategoryManuallyPicked(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await triggerSubmit(newItemName, newItemQuantity, newItemCategory);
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

  return (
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
                    triggerSubmit(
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
                    onClick={() => onRemoveSavedItem(suggestion.key)}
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
            const inList = items.find(
              (it) => normalizeIngredientKey(it.name) === savedItem.key
            );
            return (
              <button
                key={savedItem.key}
                type="button"
                onClick={() =>
                  triggerSubmit(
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
                  {inList && !inList.checked
                    ? `+ ${savedItem.name} (${inList.quantity})`
                    : `+ ${savedItem.name}`}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
