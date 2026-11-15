'use client';

import React from 'react';
import {
  Sparkles,
  Check,
  X,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

interface FeedFridgeTabProps {
  fridgeInput: string;
  userIngredients: string[];
  isGeneratingAi: boolean;
  onFridgeInputChange: (value: string) => void;
  onAddIngredient: (e: React.FormEvent) => void;
  onRemoveIngredient: (item: string) => void;
  onGenerateRecipe: () => void;
}

/**
 * Aba da Geladeira Inteligente Tempera IA dentro do FeedScreen.
 */
export default function FeedFridgeTab({
  fridgeInput,
  userIngredients,
  isGeneratingAi,
  onFridgeInputChange,
  onAddIngredient,
  onRemoveIngredient,
  onGenerateRecipe,
}: FeedFridgeTabProps) {
  return (
    <div className="bg-[#FFF9F2] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-[#FED74C] neo-border rounded-xl flex items-center justify-center text-xl">
          <Sparkles className="w-6 h-6 text-[#F57820]" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
            Geladeira Inteligente Tempera IA
          </h2>
          <p className="text-xs font-semibold text-[#4A4A4A]">
            Insira os ingredientes disponíveis na sua cozinha e crie receitas únicas.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {userIngredients.map((item) => (
          <span
            key={item}
            className="bg-white neo-border-sm px-3 py-1.5 rounded-xl text-xs font-black text-[#0C0A09] flex items-center gap-2 transform hover:scale-105 transition-transform"
          >
            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>{item}</span>
            <button
              onClick={() => onRemoveIngredient(item)}
              className="hover:text-red-600 font-bold cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}
      </div>

      <form onSubmit={onAddIngredient} className="flex gap-2 mb-4">
        <input
          type="text"
          value={fridgeInput}
          onChange={(e) => onFridgeInputChange(e.target.value)}
          placeholder="Digitar novo ingrediente (ex: Espinafre, Queijo)..."
          className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:border-[#F57820]"
        />
        <button
          type="submit"
          className="bg-[#0C0A09] text-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border-sm font-display cursor-pointer hover:bg-[#F57820] active:scale-95 transition-all duration-200"
        >
          + Adicionar
        </button>
      </form>

      <button
        onClick={onGenerateRecipe}
        disabled={isGeneratingAi || userIngredients.length === 0}
        className="w-full bg-[#F57820] hover:bg-[#D8620D] active:scale-98 text-white font-black text-sm sm:text-base py-3.5 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {isGeneratingAi ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span>Gerando receita com IA Inteligente...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>Criar Receita Exclusiva com IA</span>
            <ArrowRight className="w-5 h-5" />
          </>
        )}
      </button>
    </div>
  );
}
