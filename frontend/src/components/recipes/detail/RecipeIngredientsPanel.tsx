'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Users, ShoppingCart, Check, Plus, Minus, AlertCircle } from 'lucide-react';
import { api } from '../../../services/api';
import { ensureAuthenticatedSession } from '../../../services/authSession';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import type { Recipe } from '../../../types/api';
import { saveRecipeIngredientsToGuestShoppingList } from '../../../utils/recipeFormatting';

interface RecipeIngredientsPanelProps {
  recipe: Recipe;
}

export default function RecipeIngredientsPanel({ recipe }: RecipeIngredientsPanelProps) {
  const basePortions = recipe.servings || 2;
  const [portions, setPortions] = useState<number>(basePortions);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [shoppingListSuccess, setShoppingListSuccess] = useState<string>('');
  const [shoppingListError, setShoppingListError] = useState<string>('');

  // Recalcular porções multiplicando quantidades numéricas
  const scaleQuantity = (quantityStr?: string | null): string => {
    if (!quantityStr || typeof quantityStr !== 'string') return '';
    if (portions === basePortions) return quantityStr;
    const ratio = portions / (basePortions || 1);

    const match = quantityStr.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!match) return quantityStr;

    const num = parseFloat(match[1].replace(',', '.'));
    if (isNaN(num)) return quantityStr;
    const unit = match[2] || '';
    const scaled = (num * ratio).toFixed(1).replace(/\.0$/, '');

    return `${scaled} ${unit}`.trim();
  };

  const handleExportToShoppingList = async () => {
    if (isExporting) return;
    setShoppingListError('');
    setShoppingListSuccess('');

    const scaledIngredients = (recipe.ingredients || []).map((ing) => ({
      name: ing.name,
      quantity: scaleQuantity(ing.quantity) || ing.quantity || '1 un',
    }));

    if (scaledIngredients.length === 0) {
      setShoppingListError('Esta receita não possui ingredientes para enviar.');
      return;
    }

    const sessionUser = await ensureAuthenticatedSession();
    if (!sessionUser) {
      try {
        const result = saveRecipeIngredientsToGuestShoppingList({
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          ingredients: scaledIngredients,
        });
        setShoppingListSuccess(
          `${result.addedCount} ${result.addedCount === 1 ? 'ingrediente salvo' : 'ingredientes salvos'} na sua lista local!`
        );
        setTimeout(() => setShoppingListSuccess(''), 4500);
      } catch {
        setShoppingListError('Não foi possível salvar os ingredientes na lista local deste navegador.');
      }
      return;
    }

    setIsExporting(true);
    try {
      const res = await api.shoppingList.addRecipe({
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        ingredients: scaledIngredients,
      });
      const count = res?.addedCount ?? scaledIngredients.length;
      try {
        const summary = await api.shoppingList.getSummary();
        const pendingCount = (summary.items || []).filter((item) => !item.checked).length;
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('tempera_unread_notifications', String(pendingCount));
          window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));
        }
      } catch {
        // Ignora falha silenciosa na atualização do badge do cabeçalho
      }
      setShoppingListSuccess(
        `${count} ${count === 1 ? 'ingrediente enviado' : 'ingredientes enviados'} para a Lista de Compras!`
      );
      setTimeout(() => setShoppingListSuccess(''), 4500);
    } catch (err: unknown) {
      setShoppingListError(
        sanitizeErrorMessage(
          err,
          'Não foi possível enviar os ingredientes para a lista de compras.',
          'exportar'
        )
      );
    } finally {
      setIsExporting(false);
    }
  };

  const nutritionItems = recipe.nutrition
    ? [
        { label: 'Calorias', value: recipe.nutrition.calories, tone: 'text-[#DC2626]' },
        { label: 'Carboidratos', value: recipe.nutrition.carbs, tone: 'text-[#0C0A09]' },
        { label: 'Proteínas', value: recipe.nutrition.protein, tone: 'text-[#16A34A]' },
        { label: 'Gorduras', value: recipe.nutrition.fat, tone: 'text-[#F57820]' },
        { label: 'Fibras', value: recipe.nutrition.fiber, tone: 'text-[#0C0A09]' },
      ].filter((item) => Boolean(item.value && String(item.value).trim()))
    : [];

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
              className="bg-[#FFF9F2] neo-border-sm p-3 rounded-xl flex items-center justify-between text-xs font-bold gap-2"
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
          type="button"
          onClick={handleExportToShoppingList}
          disabled={isExporting}
          className="w-full bg-[#FED74C] hover:bg-[#FFEE8B] disabled:opacity-60 text-[#0C0A09] p-3 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>
            {isExporting
              ? 'Enviando ingredientes...'
              : shoppingListSuccess
                ? '✓ Adicionado à Lista!'
                : 'Enviar Tudo para Lista de Compras'}
          </span>
        </button>

        {shoppingListSuccess && (
          <div className="mt-3 rounded-xl border-2 border-[#0C0A09] bg-[#DCFCE7] px-3 py-2 text-[11px] font-black text-[#15803D] flex items-center justify-between gap-2">
            <span>{shoppingListSuccess}</span>
            <Link href="/shopping-list" className="underline underline-offset-2 text-[#0C0A09] shrink-0">
              Abrir lista
            </Link>
          </div>
        )}

        {shoppingListError && (
          <div
            role="alert"
            className="mt-3 rounded-xl border-2 border-[#0C0A09] bg-[#FEE2E2] px-3 py-2 text-[11px] font-black text-[#B91C1C] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{shoppingListError}</span>
          </div>
        )}
      </div>

      {/* TABELA NUTRICIONAL */}
      {nutritionItems.length > 0 && (
        <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5">
          <h3 className="text-sm font-black text-[#0C0A09] font-display mb-3">
            Tabela Nutricional (por porção)
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {nutritionItems.map((item) => (
              <div key={item.label} className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
                <span className="text-[#787878] font-bold block text-[10px]">{item.label}</span>
                <span className={`text-sm font-black ${item.tone}`}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
