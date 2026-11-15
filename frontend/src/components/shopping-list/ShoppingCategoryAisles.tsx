'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Pencil,
  ShoppingCart,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { ShoppingCategory, ShoppingItem, ShoppingListSummary } from '../../types/api';
import { CATEGORY_MAP } from './shoppingListConstants';

interface ShoppingCategoryAislesProps {
  summary: ShoppingListSummary | null;
  isLoading: boolean;
  isSavingEdit: boolean;
  onToggleItem: (item: ShoppingItem) => void;
  onDeleteItem: (id: string, category: ShoppingCategory) => void;
  onSaveEditItem: (item: ShoppingItem, nextName: string, nextQty: string) => Promise<void>;
}

/**
 * Listagem dos itens agrupados por corredores de supermercado, com estados
 * de carregamento/lista vazia e edição inline de nome e quantidade.
 */
export default function ShoppingCategoryAisles({
  summary,
  isLoading,
  isSavingEdit,
  onToggleItem,
  onDeleteItem,
  onSaveEditItem,
}: ShoppingCategoryAislesProps) {
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemName, setEditItemName] = useState('');
  const [editItemQuantity, setEditItemQuantity] = useState('');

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

  const handleSubmitEdit = async (item: ShoppingItem) => {
    const nextName = editItemName.trim();
    const nextQty = editItemQuantity.trim();
    if (!nextName || !nextQty) return;

    setEditingItemId(null);
    await onSaveEditItem(item, nextName, nextQty);
  };

  if (isLoading || !summary) {
    return (
      <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin mx-auto" />
        <p className="font-display font-black text-xs text-[#0C0A09]">
          Organizando sua lista de compras...
        </p>
      </div>
    );
  }

  if (summary.totalItems === 0) {
    return (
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
    );
  }

  return (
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
                        handleSubmitEdit(item);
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
                    onClick={() => onToggleItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        onToggleItem(item);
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
                          onDeleteItem(item.id, categoryKey);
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
  );
}
