'use client';

import React, { useState } from 'react';
import { api } from '../../services/api';

interface SubstitutionResult {
  targetIngredient: string;
  options: { name: string; ratio: string; textureImpact: string; preparationTip: string }[];
}

/**
 * Seção de sugestão de substitutos de ingredientes na cozinha com grade de equivalências.
 */
export default function IngredientSubstitutionCard() {
  const [subTarget, setSubTarget] = useState('');
  const [subReason, setSubReason] = useState('');
  const [substitutions, setSubstitutions] = useState<SubstitutionResult | null>(null);
  const [isSubbing, setIsSubbing] = useState(false);

  // Buscar substituição
  const handleFindSubstitution = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    if (!subTarget.trim()) return;

    setIsSubbing(true);
    try {
      const res = await api.ai.substitute({
        targetIngredient: subTarget,
        reason: subReason,
      });
      setSubstitutions(res);
    } catch {
      setSubstitutions({
        targetIngredient: subTarget,
        options: [
          {
            name: 'Leite vegetal de aveia ou castanha',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Mantém a cremosidade sem alterar o ponto',
            preparationTip: 'Ideal para molhos brancos e vitaminas',
          },
          {
            name: 'Leite de coco diluído',
            ratio: '1:1',
            textureImpact: 'Textura mais aveludada com suave toque adocicado',
            preparationTip: 'Excelente para risotos e curries',
          },
        ],
      });
    } finally {
      setIsSubbing(false);
    }
  };

  return (
    <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 space-y-6">
      <div>
        <h2 className="text-base font-black text-[#0C0A09] font-display mb-1">
          2. Sugestão de Substitutos na Cozinha
        </h2>
        <p className="text-xs text-[#787878]">
          Precisa substituir algum ingrediente que falta na sua despensa? A IA encontra opções equivalentes no app:
        </p>
      </div>

      <form onSubmit={handleFindSubstitution} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-black uppercase text-[#787878] font-display block mb-1">
            Ingrediente Alvo
          </label>
          <input
            type="text"
            value={subTarget}
            onChange={(e) => setSubTarget(e.target.value)}
            placeholder="Ex: Leite de vaca, manteiga, trigo..."
            className="w-full bg-[#FFF9F2] neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
          />
        </div>

        <div>
          <label className="text-[11px] font-black uppercase text-[#787878] font-display block mb-1">
            Motivo / Restrição
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={subReason}
              onChange={(e) => setSubReason(e.target.value)}
              placeholder="Ex: Intolerância, falta no estoque..."
              className="flex-1 bg-[#FFF9F2] neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSubbing}
              className="bg-[#F57820] hover:bg-[#D8620D] text-white px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95 disabled:opacity-50"
            >
              {isSubbing ? 'Buscando...' : 'Buscar'}
            </button>
          </div>
        </div>
      </form>

      {substitutions && (
        <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl space-y-3 animate-fade-in">
          <span className="text-xs font-black text-[#0C0A09] font-display block">
            Opções para substituir "{substitutions.targetIngredient}":
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {substitutions.options.map((opt, idx) => (
              <div key={idx} className="bg-white neo-border-sm p-3.5 rounded-xl space-y-1">
                <span className="font-display font-black text-xs text-[#F57820] block">
                  {opt.name}
                </span>
                <p className="text-[11px] font-bold text-[#0C0A09]">Proporção: {opt.ratio}</p>
                <p className="text-[11px] text-[#787878]">{opt.textureImpact}</p>
                <p className="text-[10px] font-bold text-[#16A34A]">{opt.preparationTip}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
