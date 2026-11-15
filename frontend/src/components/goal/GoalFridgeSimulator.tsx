'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  ChefHat,
  Check,
  ArrowRight,
  Clock,
  RefreshCw,
} from 'lucide-react';

interface SimulatedRecipe {
  title: string;
  ingredients: string[];
  steps: string[];
  time: string;
  difficulty: string;
}

const INITIAL_INGREDIENTS = [
  'Ovos',
  'Tomate',
  'Frango',
  'Batata',
  'Cebola',
  'Azeite',
  'Abobrinha',
  'Queijo',
];

/**
 * Widget simulador interativo "O que tem na minha geladeira?" da página /goal.
 */
export default function GoalFridgeSimulator() {
  const [availableIngredients, setAvailableIngredients] = useState<string[]>(INITIAL_INGREDIENTS);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(['Ovos', 'Tomate']);
  const [customIngredient, setCustomIngredient] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<SimulatedRecipe | null>(null);
  const generateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (generateTimerRef.current) clearTimeout(generateTimerRef.current);
    };
  }, []);

  const toggleIngredient = (item: string) => {
    if (selectedIngredients.includes(item)) {
      setSelectedIngredients(selectedIngredients.filter((i) => i !== item));
    } else {
      setSelectedIngredients([...selectedIngredients, item]);
    }
  };

  const handleAddCustomIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customIngredient.trim()) return;
    const item = customIngredient.trim();
    if (!availableIngredients.includes(item)) {
      setAvailableIngredients([...availableIngredients, item]);
    }
    if (!selectedIngredients.includes(item)) {
      setSelectedIngredients([...selectedIngredients, item]);
    }
    setCustomIngredient('');
  };

  const handleGenerateRecipe = () => {
    if (selectedIngredients.length === 0) return;
    setIsGenerating(true);

    if (generateTimerRef.current) clearTimeout(generateTimerRef.current);
    generateTimerRef.current = setTimeout(() => {
      setIsGenerating(false);
      const itemsStr = selectedIngredients.slice(0, 3).join(', ');
      setGeneratedRecipe({
        title: `Omelete Gourmet Adaptada com ${itemsStr}`,
        ingredients: [
          ...selectedIngredients,
          'Orégano e ervas finas',
          'Pitada de sal rosa',
        ],
        steps: [
          'Higienize bem os ingredientes e corte o tomate em cubos finos.',
          `Bata 2 ovos com as ervas finas em uma tigela por 1 minuto.`,
          'Aqueça a frigideira com uma colher de azeite em fogo médio.',
          `Incorpore os ingredientes (${selectedIngredients.join(', ')}) e dobre ao meio quando as bordas dourarem.`,
          'Sirva com o suporte do modo viva-voz ativado!',
        ],
        time: '12 min',
        difficulty: 'Fácil',
      });
    }, 1200);
  };

  return (
    <section id="simulador" className="w-full bg-[#FFFFFF] neo-border-y py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center">
        <div className="bg-[#F57820] text-white neo-border neo-shadow px-6 py-2 rounded-2xl mb-4 font-display font-black text-sm uppercase flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span>Teste a IA em Tempo Real</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight mb-4">
          O que tem na sua geladeira hoje?
        </h2>

        <p className="text-sm sm:text-base text-[#4A4A4A] font-medium max-w-2xl mb-8">
          Selecione ou digite os ingredientes disponíveis e deixe a nossa Inteligência Artificial sugerir a receita ideal sem desperdício!
        </p>

        {/* Seleção de Ingredientes */}
        <div className="w-full bg-[#FFF9F2] neo-border neo-shadow rounded-3xl p-6 sm:p-8 mb-8 text-left">
          <label className="text-xs sm:text-sm font-black text-[#0C0A09] font-display block mb-3">
            1. Selecione os ingredientes disponíveis:
          </label>

          <div className="flex flex-wrap gap-2.5 mb-6">
            {availableIngredients.map((item) => {
              const active = selectedIngredients.includes(item);
              return (
                <button
                  key={item}
                  onClick={() => toggleIngredient(item)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black neo-border-sm transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                      : 'bg-white text-[#787878] hover:text-[#0C0A09]'
                  }`}
                >
                  {active ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <span>+</span>}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>

          {/* Adicionar Ingrediente Customizado */}
          <form onSubmit={handleAddCustomIngredient} className="flex gap-2 mb-6">
            <input
              type="text"
              value={customIngredient}
              onChange={(e) => setCustomIngredient(e.target.value)}
              placeholder="Outro ingrediente (ex: Espinafre, Molho de Tomate)..."
              className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:border-[#F57820]"
            />
            <button
              type="submit"
              className="bg-[#0C0A09] text-white font-black px-5 py-2.5 rounded-xl neo-border-sm text-xs sm:text-sm font-display cursor-pointer hover:bg-[#F57820] transition-colors"
            >
              + Adicionar
            </button>
          </form>

          {/* Botão de Gerar Receita */}
          <button
            onClick={handleGenerateRecipe}
            disabled={isGenerating}
            className="w-full bg-[#F57820] hover:bg-[#D8620D] active:scale-98 text-white font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Nano gerando receita por IA...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Sugerir Receita por IA agora</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {/* CARD DA RECEITA GERADA PELA IA */}
        {generatedRecipe && (
          <div className="w-full bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 text-left animate-spring-pop">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b-2 border-[#0C0A09]/20">
              <div>
                <span className="text-xs font-black bg-white px-3 py-1 rounded-full neo-border-sm uppercase text-[#0C0A09] flex items-center gap-1.5 inline-flex">
                  <Sparkles className="w-3.5 h-3.5 text-[#F57820]" />
                  <span>Receita Sugerida por IA</span>
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display mt-2">
                  {generatedRecipe.title}
                </h3>
              </div>

              <div className="flex gap-2">
                <span className="bg-white px-3 py-1.5 rounded-xl neo-border-sm font-bold text-xs flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{generatedRecipe.time}</span>
                </span>
                <span className="bg-white px-3 py-1.5 rounded-xl neo-border-sm font-bold text-xs flex items-center gap-1">
                  <ChefHat className="w-3.5 h-3.5" />
                  <span>{generatedRecipe.difficulty}</span>
                </span>
              </div>
            </div>

            {/* Ingredientes Utilizados */}
            <div className="mb-4">
              <h4 className="text-sm font-black text-[#0C0A09] font-display mb-2">Ingredientes Necessários:</h4>
              <div className="flex flex-wrap gap-2">
                {generatedRecipe.ingredients.map((ing, idx) => (
                  <span key={idx} className="bg-white text-xs font-bold px-3 py-1 rounded-lg neo-border-sm flex items-center gap-1">
                    <Check className="w-3 h-3 text-[#16A34A]" />
                    <span>{ing}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Passo a Passo */}
            <div>
              <h4 className="text-sm font-black text-[#0C0A09] font-display mb-2">Modo de Preparo:</h4>
              <ol className="space-y-2">
                {generatedRecipe.steps.map((step, idx) => (
                  <li key={idx} className="bg-white p-3 rounded-xl neo-border-sm text-xs sm:text-sm font-bold text-[#0C0A09] flex gap-3 items-center">
                    <span className="w-6 h-6 bg-[#F57820] text-white rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0 font-display">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
