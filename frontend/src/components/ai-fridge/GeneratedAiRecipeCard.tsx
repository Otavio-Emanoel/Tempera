'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ChefHat,
  Clock,
  ArrowRight,
  Trash2,
  Wand2,
} from 'lucide-react';
import { api } from '../../services/api';
import type { SubscriptionStatus, SavedAiRecipe } from '../../types/api';

const REFINE_QUICK_CHIPS = [
  'Tornar mais rápida (< 15 min)',
  'Fazer versão 100% vegetariana',
  'Deixar mais cremoso e suave',
  'Versão mais leve / menos calorias (fit)',
  'Adicionar tempero picante e ervas',
  'Simplificar os passos para iniciantes',
];

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return String((err as { message?: unknown }).message ?? '');
  }
  return '';
}

interface GeneratedAiRecipeCardProps {
  generatedRecipe: SavedAiRecipe;
  generationNotice: string | null;
  quotaStatus: SubscriptionStatus | null;
  onRecipeUpdated: (recipe: SavedAiRecipe) => void;
  onFreeQuotaConsumed: () => void;
  onClose: () => void;
}

/**
 * Card da receita gerada pela Geladeira Inteligente, com dica do Mascote Nano,
 * histórico de ajustes, seção de refinamento com IA e link para a receita completa.
 */
export default function GeneratedAiRecipeCard({
  generatedRecipe,
  generationNotice,
  quotaStatus,
  onRecipeUpdated,
  onFreeQuotaConsumed,
  onClose,
}: GeneratedAiRecipeCardProps) {
  const [refineInstruction, setRefineInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refineSuccess, setRefineSuccess] = useState('');
  const [refineError, setRefineError] = useState('');

  const handleRefineRecipe = async () => {
    if (!refineInstruction.trim() || !generatedRecipe?.id) return;
    setIsRefining(true);
    setRefineError('');
    setRefineSuccess('');
    try {
      const updated = await api.ai.refineRecipe(generatedRecipe.id, refineInstruction.trim());
      onRecipeUpdated(updated);
      setRefineInstruction('');
      setRefineSuccess('Receita customizada com sucesso pelo Mascote Nano! 🐥✨');
      onFreeQuotaConsumed();
    } catch (err: unknown) {
      setRefineError(extractErrorMessage(err) || 'Falha ao ajustar a receita.');
    } finally {
      setIsRefining(false);
      setTimeout(() => setRefineSuccess(''), 6000);
    }
  };

  return (
    <>
      {/* AVISO DE BUSCA INTELIGENTE / OFFLINE */}
      {generationNotice && (
        <div className="bg-[#FEF08A] neo-border-sm p-3.5 rounded-2xl mb-6 flex items-center gap-2 text-xs font-bold text-[#0C0A09] animate-fade-in">
          <span>{generationNotice}</span>
        </div>
      )}

      {/* CARD DA RECEITA ENCONTRADA */}
      <div
        data-testid="generated-recipe-card"
        className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 mb-8 space-y-6 animate-spring-pop"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div>
            <span className="bg-[#FED74C] neo-border-sm px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase font-display">
              Receita Encontrada no App
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mt-1">
              {generatedRecipe.title}
            </h3>
          </div>

          <div className="flex items-center gap-3 text-xs font-black text-[#0C0A09]">
            <span className="flex items-center gap-1 bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl">
              <Clock className="w-4 h-4 text-[#F57820]" />
              <span>{generatedRecipe.estimatedTimeMinutes} min</span>
            </span>
            <span className="flex items-center gap-1 bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl">
              <ChefHat className="w-4 h-4 text-[#16A34A]" />
              <span>{generatedRecipe.difficultyLevel}</span>
            </span>
          </div>
        </div>

        {/* BANNER / ILUSTRAÇÃO DA RECEITA */}
        <div className="w-full h-36 sm:h-44 rounded-2xl neo-border-sm bg-linear-to-r from-[#FED74C]/30 via-[#F57820]/15 to-[#16A34A]/20 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
          <span className="text-4xl sm:text-5xl mb-1.5 animate-bounce-short">🍲</span>
          <p className="font-display font-black text-xs sm:text-sm text-[#0C0A09]">
            Receita Selecionada para seus Ingredientes
          </p>
          <span className="text-[10px] text-[#787878] font-bold mt-0.5">
            Encontrada e recomendada pelo Assistente Nano
          </span>
        </div>

        <p className="text-xs sm:text-sm font-medium text-[#4A4A4A] leading-relaxed">
          {generatedRecipe.description}
        </p>

        {/* DICA DO NANO */}
        {generatedRecipe.nanoTip && (
          <div className="bg-[#FED74C]/30 neo-border-sm p-4 rounded-2xl flex items-start gap-3">
            <span className="text-2xl">🐥</span>
            <p className="text-xs font-bold text-[#0C0A09] leading-relaxed">
              {generatedRecipe.nanoTip}
            </p>
          </div>
        )}

        {/* INGREDIENTES & ETAPAS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-black text-[#0C0A09] font-display mb-2">
              Ingredientes Necessários:
            </h4>
            <ul className="space-y-1.5">
              {generatedRecipe.ingredients.map((ing, idx) => (
                <li
                  key={idx}
                  className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl text-xs font-bold flex items-center justify-between"
                >
                  <span>{ing.name}</span>
                  <span className="text-[#F57820]">{ing.quantity}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-black text-[#0C0A09] font-display mb-2">
              Passos de Preparo:
            </h4>
            <div className="space-y-2">
              {generatedRecipe.steps.map((step, idx) => (
                <div
                  key={`${idx}-${step.order}`}
                  className="bg-[#FFF9F2] neo-border-sm p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium"
                >
                  <span className="w-5 h-5 rounded-md bg-[#F57820] text-white font-black flex items-center justify-center shrink-0 text-[10px] font-display">
                    {idx + 1}
                  </span>
                  <p className="flex-1 leading-snug">{step.instruction}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* TAGS & NUTRIÇÃO */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t">
          <div className="flex flex-wrap gap-1.5">
            {generatedRecipe.tags?.map((tag, idx) => (
              <span
                key={idx}
                className="bg-[#FFF9F2] neo-border-sm px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#44403C]"
              >
                #{tag}
              </span>
            ))}
          </div>
          {generatedRecipe.nutrition && (
            <div className="flex flex-wrap gap-2 text-[10px] font-black text-[#787878]">
              {generatedRecipe.nutrition.calories && (
                <span className="bg-[#FED74C]/30 px-2 py-0.5 rounded-md">
                  🔥 {generatedRecipe.nutrition.calories}
                </span>
              )}
              {generatedRecipe.nutrition.protein && (
                <span className="bg-[#DCFCE7] px-2 py-0.5 rounded-md text-[#16A34A]">
                  💪 {generatedRecipe.nutrition.protein} prot
                </span>
              )}
              {generatedRecipe.nutrition.carbs && (
                <span className="bg-[#E0F2FE] px-2 py-0.5 rounded-md text-[#0284C7]">
                  🌾 {generatedRecipe.nutrition.carbs} carbo
                </span>
              )}
            </div>
          )}
        </div>

        {/* HISTÓRICO DE REFINAMENTOS APLICADOS */}
        {generatedRecipe.refinements && generatedRecipe.refinements.length > 0 && (
          <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl space-y-2">
            <span className="text-[11px] font-black uppercase text-[#F57820] font-display flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Ajustes Aplicados nesta Receita:
            </span>
            <ul className="space-y-1.5 text-xs font-bold text-[#44403C]">
              {generatedRecipe.refinements.map((ref, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="text-[10px] bg-[#FED74C] px-1.5 py-0.5 rounded-md text-[#0C0A09]">
                    Ajuste #{idx + 1}
                  </span>
                  <span className="italic">"{ref.instruction}"</span>
                  <span className="text-[10px] text-[#787878]">
                    ({new Date(ref.refinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* SEÇÃO AJUSTAR COM IA */}
        <div className="bg-linear-to-r from-[#FFFBEB] to-[#FEF3C7] neo-border rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-[#D97706]" />
              <h4 className="font-display font-black text-sm text-[#0C0A09]">
                Deseja mudar algo nesta receita? Ajuste com o Nano
              </h4>
            </div>
            <span className="text-[11px] font-black px-2.5 py-1 rounded-xl bg-white neo-border-sm text-[#0C0A09]">
              {quotaStatus?.tier === 'FREE'
                ? `${quotaStatus.aiQuotaRemaining} crédito(s) restante(s)`
                : 'Créditos Ilimitados (Chef)'}
            </span>
          </div>

          <p className="text-xs text-[#787878] font-medium">
            Troque ingredientes, diminua o tempo, torne a receita mais cremosa, vegana ou adicione mais tempero com 1 clique:
          </p>

          {/* CHIPS RÁPIDOS */}
          <div className="flex flex-wrap gap-1.5">
            {REFINE_QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setRefineInstruction(chip)}
                className="bg-white hover:bg-[#FED74C] text-[#0C0A09] text-[11px] font-bold px-2.5 py-1 rounded-lg neo-border-sm cursor-pointer transition-transform active:scale-95"
              >
                + {chip}
              </button>
            ))}
          </div>

          {/* INPUT DO AJUSTE */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Ex: Trocar o frango por tofu, deixar mais picante..."
              value={refineInstruction}
              onChange={(e) => setRefineInstruction(e.target.value)}
              className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleRefineRecipe}
              disabled={isRefining || !refineInstruction.trim()}
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isRefining ? 'animate-spin' : ''}`} />
              <span>{isRefining ? 'Ajustando...' : 'Aplicar Ajuste'}</span>
            </button>
          </div>

          {refineSuccess && (
            <p className="text-xs font-bold text-[#16A34A]">{refineSuccess}</p>
          )}
          {refineError && (
            <p className="text-xs font-bold text-[#DC2626]">{refineError}</p>
          )}
        </div>

        {/* AÇÕES FINAIS DO CARD */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t">
          <Link
            href={`/recipes/${generatedRecipe.id}`}
            className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
          >
            <span>Ver Receita Completa no App</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="text-[#787878] hover:text-[#DC2626] text-xs font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Fechar receita</span>
          </button>
        </div>
      </div>
    </>
  );
}
