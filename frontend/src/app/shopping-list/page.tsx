'use client';

import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { ShoppingListSummary, ShoppingItem, ShoppingCategory } from '../../types/api';

const CATEGORY_MAP: Record<ShoppingCategory, { label: string; color: string }> = {
  produce: { label: 'Hortifrúti (Frutas & Legumes)', color: 'bg-[#DCFCE7]' },
  butchery: { label: 'Carnes & Proteínas', color: 'bg-[#FEE2E2]' },
  dairy: { label: 'Laticínios & Derivados', color: 'bg-[#FEF3C7]' },
  pantry: { label: 'Mercearia & Grãos', color: 'bg-[#E0F2FE]' },
  spices: { label: 'Temperos & Ervas', color: 'bg-[#FFEDD5]' },
  bakery: { label: 'Padaria & Farinhas', color: 'bg-[#FCE7F3]' },
  other: { label: 'Outros Itens', color: 'bg-[#F3F4F6]' },
};

export default function ShoppingListPage() {
  const [summary, setSummary] = useState<ShoppingListSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Formulário de adição rápida
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('1 un');
  const [newItemCategory, setNewItemCategory] = useState<ShoppingCategory>('produce');
  const [isAdding, setIsAdding] = useState(false);

  // Carregar lista de compras
  const fetchShoppingList = async () => {
    setIsLoading(true);
    try {
      const data = await api.shoppingList.getSummary();
      setSummary(data);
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

      const grouped: Record<ShoppingCategory, ShoppingItem[]> = {
        produce: mockItems.filter((i) => i.category === 'produce'),
        butchery: mockItems.filter((i) => i.category === 'butchery'),
        dairy: mockItems.filter((i) => i.category === 'dairy'),
        pantry: mockItems.filter((i) => i.category === 'pantry'),
        spices: mockItems.filter((i) => i.category === 'spices'),
        bakery: [],
        other: [],
      };

      setSummary({
        totalItems: mockItems.length,
        checkedItems: mockItems.filter((i) => i.checked).length,
        pendingItems: mockItems.filter((i) => !i.checked).length,
        items: mockItems,
        groupedByCategory: grouped,
      });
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

  // Adicionar item avulso
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newItemName.trim();
    if (!trimmedName) {
      setNewItemName('');
      return;
    }

    setIsAdding(true);
    const tempId = Date.now().toString();
    const newItem: ShoppingItem = {
      id: tempId,
      name: trimmedName,
      quantity: newItemQuantity.trim() || '1 un',
      category: newItemCategory,
      checked: false,
    };

    setSummary((prev) => {
      if (!prev) return null;
      const updatedItems = [...prev.items, newItem];
      const grouped = { ...prev.groupedByCategory };
      grouped[newItemCategory] = [...(grouped[newItemCategory] || []), newItem];

      return {
        ...prev,
        totalItems: updatedItems.length,
        pendingItems: prev.pendingItems + 1,
        items: updatedItems,
        groupedByCategory: grouped,
      };
    });

    try {
      await api.shoppingList.addItem({
        name: newItem.name,
        quantity: newItem.quantity,
        category: newItem.category,
      });
    } catch {
      // Local
    } finally {
      setIsAdding(false);
      setNewItemName('');
      setNewItemQuantity('1 un');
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

        {/* INPUT DE ADIÇÃO RÁPIDA */}
        <form
          onSubmit={handleAddItem}
          className="bg-white neo-border neo-shadow-sm rounded-2xl p-3 sm:p-4 mb-8 flex flex-col sm:flex-row items-center gap-2"
        >
          <input
            type="text"
            aria-label="Nome do item para lista de compras"
            placeholder="Adicionar item (ex: Abacate, Castanhas, Farinha sem glúten)..."
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="sm:flex-[3] w-full min-w-0 bg-[#FFF9F2] neo-border-sm px-3 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
          />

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
            onChange={(e) => setNewItemCategory(e.target.value as ShoppingCategory)}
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
                    {categoryItems.map((item) => (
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
                        <div className="flex items-center gap-3 flex-1">
                          <div
                            className={`w-5 h-5 rounded-md neo-border-sm flex items-center justify-center flex-shrink-0 transition-colors ${
                              item.checked ? 'bg-[#16A34A] text-white' : 'bg-white'
                            }`}
                          >
                            {item.checked && <Check className="w-3.5 h-3.5" />}
                          </div>

                          <span
                            className={`text-xs font-bold text-[#0C0A09] ${
                              item.checked ? 'line-through text-gray-500' : ''
                            }`}
                          >
                            {item.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs font-black text-[#F57820]">
                            {item.quantity}
                          </span>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteItem(item.id, categoryKey);
                            }}
                            className="text-gray-400 hover:text-[#DC2626] p-1 cursor-pointer"
                            title="Remover item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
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
