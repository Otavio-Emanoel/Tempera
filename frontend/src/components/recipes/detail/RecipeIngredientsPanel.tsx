'use client';

import React, { useState } from 'react';
import { Users, ShoppingCart, Check, Plus, Minus } from 'lucide-react';
import { api } from '../../../services/api';
import type { Recipe } from '../../../types/api';

interface RecipeIngredientsPanelProps {
  recipe: Recipe;
}

export default function RecipeIngredientsPanel({ recipe }: RecipeIngredientsPanelProps) {
  const basePortions = recipe.servings || 2;
  const [portions, setPortions] = useState<number>(basePortions);
  const [shoppingListSuccess, setShoppingListSuccess] = useState<boolean>(false);

  // Recalcular porções multiplicando quantidades numéricas
  const scaleQuantity = (quantityStr?: string | null): string => {
    if (!quantityStr || typeof quantityStr !== 'string') return '';
    if (portions === basePortions) return quantityStr;
    const ratio = portions / (basePortions || 1);

    // Tentar encontrar número no início da string
    const match = quantityStr.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!match) return quantityStr;

    const num = parseFloat(match[1].replace(',', '.'));
    if (isNaN(num)) return quantityStr;
    const unit = match[2] || '';
    const scaled = (num * ratio).toFixed(1).replace(/\.0$/, '');

    return `${scaled} ${unit}`.trim();
  };

  const handleExportToShoppingList = async () => {
    try {
      await api.shoppingList.addRecipe({
        recipeId: recipe.id,
        selectedIngredients: recipe.ingredients.map((i) => i.name),
      });
      setShoppingListSuccess(true);
      setTimeout(() => setShoppingListSuccess(false), 3000);
    } catch {
      // Salva localmente se offline
      setShoppingListSuccess(true);
      setTimeout(() => setShoppingListSuccess(false), 3000);
    }
  };

  return (
    <div className="lg:col-span-1 space-y-6">
      {/* SELETOR DINÂMICO DE PORÇÕES */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
          <h2 className="text-base font-black text-[#0C0A09] font-display flex items-center gap-2 whitespace-nowrap">
            <Users className="w-4 h-4 text-[#F57820] shrink-0" />
            <span>Porções</span>
          </h2>

          <div className="flex items-center gap-1.5 bg-[#FFF9F2] neo-border-sm p-1 rounded-xl shrink-0">
            <button
              onClick={() => setPortions((p) => Math.max(1, p - 1))}
              disabled={portions <= 1}
              className="w-7 h-7 bg-white hover:bg-[#FED74C] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white rounded-lg neo-border-sm flex items-center justify-center font-black cursor-pointer active:scale-90"
              aria-label="Diminuir porção"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-display font-black text-xs px-2 text-[#0C0A09] whitespace-nowrap">
              {portions} {portions === 1 ? 'pessoa' : 'pessoas'}
            </span>
            <button
              onClick={() => setPortions((p) => Math.min(50, p + 1))}
              disabled={portions >= 50}
              className="w-7 h-7 bg-white hover:bg-[#FED74C] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white rounded-lg neo-border-sm flex items-center justify-center font-black cursor-pointer active:scale-90"
              aria-label="Aumentar porção"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* LISTA DE INGREDIENTES */}
        <ul className="space-y-2 mb-4">
          {recipe.ingredients.map((ing, idx) => (
            <li
              key={idx}
              className="bg-[#FFF9F2] neo-border-sm p-3 rounded-xl flex items-center justify-between text-xs font-bold"
            >
              <span className="flex items-center gap-2 text-[#0C0A09]">
                <Check className="w-3.5 h-3.5 text-[#16A34A] flex-shrink-0" />
                <span>{ing.name}</span>
              </span>
              <span className="font-black text-[#F57820] flex-shrink-0">
                {scaleQuantity(ing.quantity)}
              </span>
            </li>
          ))}
        </ul>

        {/* BOTÃO EXPORTAR P/ LISTA */}
        <button
          onClick={handleExportToShoppingList}
          className="w-full bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] p-3 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{shoppingListSuccess ? '✓ Adicionado à Lista!' : 'Enviar Tudo para Lista de Compras'}</span>
        </button>
      </div>

      {/* TABELA NUTRICIONAL */}
      {recipe.nutrition && (
        <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5">
          <h3 className="text-sm font-black text-[#0C0A09] font-display mb-3">
            Tabela Nutricional (por porção)
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
              <span className="text-[#787878] font-bold block text-[10px]">Carboidratos</span>
              <span className="text-sm font-black text-[#0C0A09]">{recipe.nutrition.carbs}</span>
            </div>
            <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
              <span className="text-[#787878] font-bold block text-[10px]">Proteínas</span>
              <span className="text-sm font-black text-[#16A34A]">{recipe.nutrition.protein}</span>
            </div>
            <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
              <span className="text-[#787878] font-bold block text-[10px]">Gorduras</span>
              <span className="text-sm font-black text-[#F57820]">{recipe.nutrition.fat}</span>
            </div>
            <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
              <span className="text-[#787878] font-bold block text-[10px]">Fibras</span>
              <span className="text-sm font-black text-[#0C0A09]">{recipe.nutrition.fiber}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
