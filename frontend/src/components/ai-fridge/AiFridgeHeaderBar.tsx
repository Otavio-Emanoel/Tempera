'use client';

import React from 'react';
import { Refrigerator } from 'lucide-react';

/**
 * Cabeçalho da Geladeira Inteligente para busca de receitas no catálogo do Tempera.
 */
export default function AiFridgeHeaderBar() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
            <Refrigerator className="w-5 h-5 text-[#0C0A09]" />
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
            O que tem na geladeira?
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[#787878] font-medium">
          Selecione os ingredientes que você tem em casa e encontre receitas cadastradas no catálogo do Tempera
        </p>
      </div>
    </div>
  );
}
