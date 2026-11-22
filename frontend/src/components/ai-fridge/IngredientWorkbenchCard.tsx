'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, History, Search } from 'lucide-react';
import {
  getItemSuggestions,
  getRecentSavedItems,
  normalizeIngredientKey,
  recordSavedItem,
  removeSavedItem,
  type SavedItemEntry,
} from '../../utils/itemCatalog';

export const QUICK_INGREDIENTS = [
  'Ovos',
  'Tomate',
  'Frango',
  'Batata',
  'Cebola',
  'Azeite',
  'Alho',
  'Abobrinha',
  'Arroz',
  'Cenoura',
  'Queijo sem lactose',
  'Espinafre',
];

interface IngredientWorkbenchCardProps {
  selectedIngredients: string[];
  catalog: SavedItemEntry[];
  isSearching: boolean;
  onSelectedIngredientsChange: React.Dispatch<React.SetStateAction<string[]>>;
  onCatalogChange: React.Dispatch<React.SetStateAction<SavedItemEntry[]>>;
  onSearchRecipes: () => void;
}

/**
 * Bancada visual de ingredientes da Geladeira Inteligente com chips rápidos,
 * formulário personalizado com autocomplete local, itens salvos e botão de busca no catálogo.
 */
export default function IngredientWorkbenchCard({
  selectedIngredients,
  catalog,
  isSearching,
  onSelectedIngredientsChange,
  onCatalogChange,
  onSearchRecipes,
}: IngredientWorkbenchCardProps) {
  const [customInput, setCustomInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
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

  useEffect(() => {
    if (!duplicateNotice) return;
    const timer = window.setTimeout(() => setDuplicateNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [duplicateNotice]);

  const fridgeSuggestions = useMemo(
    () =>
      getItemSuggestions(
        customInput,
        catalog,
        selectedIngredients.map((name) => ({ name })),
        6
      ),
    [customInput, catalog, selectedIngredients]
  );

  const recentFridgeItems = useMemo(() => getRecentSavedItems(catalog, 8), [catalog]);

  const addIngredientByName = (rawName: string) => {
    const item = rawName.trim();
    if (!item) return;
    const targetKey = normalizeIngredientKey(item);
    const existingItem = selectedIngredients.find(
      (i) => (targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === item.toLowerCase())
    );
    if (existingItem) {
      setDuplicateNotice(`"${existingItem}" já está na sua bancada (evitamos duplicar)!`);
      setCustomInput('');
      setShowSuggestions(false);
      return;
    }
    setDuplicateNotice(null);
    onSelectedIngredientsChange((prev) => [...prev, item]);
    onCatalogChange(recordSavedItem({ name: item }));
    setCustomInput('');
    setShowSuggestions(false);
  };

  const handleToggleQuickIngredient = (item: string) => {
    const targetKey = normalizeIngredientKey(item);
    const exists = selectedIngredients.some((i) =>
      targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === item.toLowerCase()
    );
    if (exists) {
      onSelectedIngredientsChange(
        selectedIngredients.filter((i) =>
          targetKey ? normalizeIngredientKey(i) !== targetKey : i.toLowerCase() !== item.toLowerCase()
        )
      );
    } else {
      setDuplicateNotice(null);
      onSelectedIngredientsChange([...selectedIngredients, item]);
      onCatalogChange(recordSavedItem({ name: item }));
    }
  };

  const handleAddCustom = (e: { preventDefault(): void }) => {
    e.preventDefault();
    addIngredientByName(customInput);
  };

  return (
    <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 mb-8 space-y-6">
      <div>
        <h2 className="text-base font-black text-[#0C0A09] font-display mb-1">
          1. Selecione os Ingredientes Disponíveis
        </h2>
        <p className="text-xs text-[#787878]">
          Clique nos itens rápidos abaixo ou digite os ingredientes que você tem em casa:
        </p>
      </div>

      {/* CHIPS RÁPIDOS */}
      <div className="flex flex-wrap gap-2">
        {QUICK_INGREDIENTS.map((item) => {
          const itemKey = normalizeIngredientKey(item);
          const isSelected = selectedIngredients.some((sel) =>
            itemKey ? normalizeIngredientKey(sel) === itemKey : sel.toLowerCase() === item.toLowerCase()
          );
          return (
            <button
              key={item}
              type="button"
              onClick={() => handleToggleQuickIngredient(item)}
              className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95 ${
                isSelected
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                  : 'bg-[#FFF9F2] text-[#4A4A4A] hover:bg-white'
              }`}
            >
              {isSelected ? `✓ ${item}` : `+ ${item}`}
            </button>
          );
        })}
      </div>

      {/* INPUT PARA INGREDIENTE PERSONALIZADO + AUTOCOMPLETE LOCAL */}
      <div ref={autocompleteRef} className="space-y-2.5">
        <form onSubmit={handleAddCustom} className="flex gap-2">
          <input
            type="text"
            data-testid="fridge-ingredient-input"
            placeholder="Outro ingrediente (ex: Cogumelos, Alcaparras, Abóbora)..."
            value={customInput}
            onFocus={() => setShowSuggestions(true)}
            onChange={(e) => {
              setCustomInput(e.target.value);
              setShowSuggestions(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setShowSuggestions(false);
            }}
            autoComplete="off"
            className="flex-1 bg-[#FFF9F2] neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
          />
          <button
            type="submit"
            data-testid="fridge-add-ingredient-btn"
            className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95"
          >
            Adicionar
          </button>
        </form>

        {duplicateNotice && (
          <div className="bg-[#FEF3C7] neo-border-sm rounded-xl px-3.5 py-2 text-xs font-black text-[#92400E] flex items-center justify-between gap-2">
            <span>{duplicateNotice}</span>
            <button type="button" onClick={() => setDuplicateNotice(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {showSuggestions && customInput.trim().length > 0 && fridgeSuggestions.length > 0 && (
          <div className="bg-white neo-border neo-shadow-sm rounded-2xl overflow-hidden divide-y divide-[#0C0A09]/10">
            {fridgeSuggestions.map((suggestion) => (
              <div
                key={suggestion.key}
                className="px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[#FFF9F2]"
              >
                <button
                  type="button"
                  onClick={() => addIngredientByName(suggestion.name)}
                  className="flex-1 text-left flex flex-wrap items-center gap-2 cursor-pointer"
                >
                  <span className="text-xs font-black text-[#0C0A09] font-display">
                    {suggestion.name}
                  </span>
                  {suggestion.source === 'user' && (
                    <span className="text-[10px] font-black bg-[#FED74C] text-[#0C0A09] px-1.5 py-0.5 rounded">
                      Salvo
                    </span>
                  )}
                  {suggestion.inCurrentList ? (
                    <span className="text-[10px] font-black bg-[#DCFCE7] text-[#15803D] px-1.5 py-0.5 rounded">
                      ✓ Já na bancada
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-[#787878]">+ Adicionar</span>
                  )}
                </button>
                {suggestion.source === 'user' && (
                  <button
                    type="button"
                    onClick={() => onCatalogChange(removeSavedItem(suggestion.key))}
                    title="Remover das sugestões salvas"
                    className="p-1 text-[#787878] hover:text-[#DC2626] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {recentFridgeItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-[#787878]">
              <History className="w-3 h-3 text-[#F57820]" />
              <span>Salvos:</span>
            </span>
            {recentFridgeItems.map((saved) => {
              const isAdded = selectedIngredients.some(
                (sel) => normalizeIngredientKey(sel) === saved.key
              );
              return (
                <button
                  key={saved.key}
                  type="button"
                  onClick={() => handleToggleQuickIngredient(saved.name)}
                  className={`px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black font-display cursor-pointer transition-colors ${
                    isAdded
                      ? 'bg-[#FED74C] text-[#0C0A09]'
                      : 'bg-white text-[#4A4A4A] hover:bg-[#FFF9F2]'
                  }`}
                >
                  {isAdded ? `✓ ${saved.name}` : `+ ${saved.name}`}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BANCADA DE INGREDIENTES ESCOLHIDOS */}
      <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl">
        <span className="text-[11px] font-black uppercase text-[#787878] font-display block mb-2">
          Sua Bancada Atual ({selectedIngredients.length} {selectedIngredients.length === 1 ? 'item' : 'itens'}):
        </span>

        {selectedIngredients.length === 0 ? (
          <p className="text-xs font-bold text-gray-400">
            Nenhum ingrediente selecionado ainda. Adicione itens acima!
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selectedIngredients.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 bg-white neo-border-sm px-3 py-1 rounded-xl text-xs font-bold text-[#0C0A09]"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => handleToggleQuickIngredient(item)}
                  aria-label={`Remover ${item}`}
                  className="hover:text-[#DC2626] cursor-pointer transition-transform active:scale-90"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* BOTÃO BUSCAR RECEITAS */}
      <button
        type="button"
        data-testid="fridge-search-btn"
        onClick={onSearchRecipes}
        disabled={isSearching || selectedIngredients.length === 0}
        className="w-full bg-[#F57820] hover:bg-[#D8620D] text-white p-4 rounded-2xl neo-border neo-shadow font-display text-sm sm:text-base font-black flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-98 disabled:opacity-50"
      >
        <Search className={`w-4 h-4 ${isSearching ? 'animate-pulse' : ''}`} />
        <span>
          {isSearching
            ? 'Buscando receitas no catálogo...'
            : 'Buscar Receitas'}
        </span>
      </button>
    </div>
  );
}
