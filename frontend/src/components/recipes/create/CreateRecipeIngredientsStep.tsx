'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  getItemSuggestions,
  normalizeIngredientKey,
  sumOrCombineQuantities,
  type SavedItemEntry,
} from '../../../utils/itemCatalog';

export interface IngredientDraft {
  name: string;
  quantity: string;
}

/**
 * Consolida ingredientes equivalentes somando ou combinando suas quantidades.
 */
export function consolidateIngredients(validIngredients: IngredientDraft[]): IngredientDraft[] {
  const consolidatedMap = new Map<string, IngredientDraft>();
  for (const ing of validIngredients) {
    const key = normalizeIngredientKey(ing.name) || ing.name.trim().toLowerCase();
    const prev = consolidatedMap.get(key);
    if (prev) {
      prev.quantity = sumOrCombineQuantities(prev.quantity, ing.quantity);
    } else {
      consolidatedMap.set(key, { name: ing.name.trim(), quantity: ing.quantity.trim() });
    }
  }
  return Array.from(consolidatedMap.values());
}

interface CreateRecipeIngredientsStepProps {
  ingredients: IngredientDraft[];
  onIngredientsChange: React.Dispatch<React.SetStateAction<IngredientDraft[]>>;
  catalog: SavedItemEntry[];
  inputClassName: string;
}

/**
 * Etapa 2 do assistente de criação: lista dinâmica de ingredientes com sugestões do catálogo local.
 */
export default function CreateRecipeIngredientsStep({
  ingredients,
  onIngredientsChange,
  catalog,
  inputClassName,
}: CreateRecipeIngredientsStepProps) {
  const [focusedIngredientIdx, setFocusedIngredientIdx] = useState<number | null>(null);

  const handleAddIngredient = () => {
    onIngredientsChange((current) => [...current, { name: '', quantity: '' }]);
  };

  const handleRemoveIngredient = (index: number) => {
    onIngredientsChange((current) => current.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {ingredients.map((ingredient, index) => {
        const rowSuggestions =
          focusedIngredientIdx === index && ingredient.name.trim().length > 0
            ? getItemSuggestions(
                ingredient.name,
                catalog,
                ingredients
                  .filter((_, idx) => idx !== index && Boolean(_.name.trim()))
                  .map((i) => ({ name: i.name, quantity: i.quantity })),
                5
              )
            : [];

        return (
          <div key={index} className="space-y-1.5">
            <div className="grid grid-cols-[38px_minmax(0,1fr)_36px] gap-2.5 sm:grid-cols-[42px_minmax(0,1fr)_minmax(150px,0.65fr)_40px] sm:items-center">
              <span className="row-span-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#E7F0E8] text-xs font-black text-[#416B4D] sm:row-span-1">{String(index + 1).padStart(2, '0')}</span>
              <input
                aria-label={`Ingrediente ${index + 1}`}
                type="text"
                placeholder="Ingrediente"
                value={ingredient.name}
                onFocus={() => setFocusedIngredientIdx(index)}
                onBlur={() => window.setTimeout(() => setFocusedIngredientIdx((cur) => (cur === index ? null : cur)), 160)}
                onChange={(e) => {
                  setFocusedIngredientIdx(index);
                  onIngredientsChange((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, name: e.target.value } : item
                    )
                  );
                }}
                autoComplete="off"
                className={inputClassName}
              />
              <input
                aria-label={`Quantidade do ingrediente ${index + 1}`}
                type="text"
                placeholder="Quantidade"
                value={ingredient.quantity}
                onChange={(e) =>
                  onIngredientsChange((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, quantity: e.target.value } : item
                    )
                  )
                }
                className={`${inputClassName} col-start-2 sm:col-start-auto`}
              />
              {ingredients.length > 1 && (
                <button type="button" onClick={() => handleRemoveIngredient(index)} aria-label={`Remover ingrediente ${index + 1}`} className="col-start-3 row-start-1 flex h-9 w-9 items-center justify-center justify-self-end rounded-lg text-[#9A5147] transition hover:bg-[#FEE2E2] sm:col-start-auto sm:row-auto">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            {rowSuggestions.length > 0 && (
              <div className="ml-11 sm:ml-13 flex flex-wrap gap-1.5 rounded-lg border border-[#0C0A09]/15 bg-[#FFF9F2] p-2">
                {rowSuggestions.map((sug) => (
                  <button
                    key={sug.key}
                    type="button"
                    onMouseDown={(ev) => {
                      ev.preventDefault();
                      onIngredientsChange((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                name: sug.name,
                                quantity: item.quantity.trim() ? item.quantity : sug.lastQuantity,
                              }
                            : item
                        )
                      );
                      setFocusedIngredientIdx(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                      sug.inCurrentList
                        ? 'border-[#F57820]/40 bg-[#FFEDD5] text-[#9A3412]'
                        : 'border-[#0C0A09]/15 bg-white text-[#0C0A09] hover:bg-[#FED74C]'
                    }`}
                  >
                    <span>{sug.name}</span>
                    {sug.inCurrentList && <span className="text-[10px]">(já na receita · vai somar)</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <button type="button" onClick={handleAddIngredient} className="mt-2 inline-flex items-center gap-2 rounded-lg border-2 border-dashed border-[#8DAD91] px-3.5 py-2.5 text-xs font-black text-[#416B4D] transition hover:bg-[#E7F0E8]">
        <Plus className="h-4 w-4" /> Adicionar ingrediente
      </button>
    </div>
  );
}
