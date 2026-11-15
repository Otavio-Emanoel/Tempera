'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Calendar,
  CheckCircle2,
  X,
  Undo2,
} from 'lucide-react';
import type { ShoppingListSummary } from '../../types/api';
import type { MergeNotice } from './shoppingListConstants';

interface ShoppingListHeaderProps {
  summary: ShoppingListSummary | null;
  mergeNotice: MergeNotice | null;
  onClearChecked: () => void;
  onUndoMerge: () => void;
  onDismissMergeNotice: () => void;
}

/**
 * Cabeçalho da lista de compras com ações rápidas, barra de progresso
 * do carrinho e banner de confirmação/desfazer para itens mesclados.
 */
export default function ShoppingListHeader({
  summary,
  mergeNotice,
  onClearChecked,
  onUndoMerge,
  onDismissMergeNotice,
}: ShoppingListHeaderProps) {
  const progressPercent =
    summary && summary.totalItems > 0
      ? Math.round((summary.checkedItems / summary.totalItems) * 100)
      : 0;

  return (
    <>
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
              onClick={onClearChecked}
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
                onClick={onUndoMerge}
                className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black font-display flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Desfazer</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismissMergeNotice}
              aria-label="Fechar aviso"
              className="text-[#787878] hover:text-[#0C0A09] p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
