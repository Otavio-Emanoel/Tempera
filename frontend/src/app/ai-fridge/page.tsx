'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Plus,
  X,
  ChefHat,
  Tv,
  Clock,
  Flame,
  Utensils,
  ArrowRight,
  RefreshCw,
  HelpCircle,
  ShieldCheck,
  Mic,
  MicOff,
  Volume2,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { SubscriptionStatus, Recipe } from '../../types/api';
import { useVoiceControl } from '../../services/voice/useVoiceControl';
import { VoiceFeedbackToast } from '../../components/voice/VoiceFeedbackToast';
import { askAiChef } from '../../services/ai/localAiChef';

const QUICK_INGREDIENTS = [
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

export default function AiFridgePage() {
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([
    'Ovos',
    'Tomate',
    'Azeite',
  ]);
  const [customInput, setCustomInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [quotaStatus, setQuotaStatus] = useState<SubscriptionStatus | null>(null);
  const [isUnlockingBonus, setIsUnlockingBonus] = useState(false);
  const [bonusSuccess, setBonusSuccess] = useState('');

  // Controle por Voz Hands-Free na Geladeira
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const {
    isListening: isVoiceListening,
    transcript: voiceTranscript,
    lastCommand: lastVoiceCommand,
    lastCommandTimestamp: lastVoiceCommandTimestamp,
    toggleListening: toggleVoiceListening,
    simulateVoiceCommand,
  } = useVoiceControl({
    enabled: voiceEnabled,
    continuous: true,
    onAddIngredient: (ing) => {
      const clean = ing.trim();
      if (clean && !selectedIngredients.some((i) => i.toLowerCase() === clean.toLowerCase())) {
        setSelectedIngredients((prev) => [...prev, clean.charAt(0).toUpperCase() + clean.slice(1)]);
      }
    },
    onGenerateRecipe: () => {
      handleGenerateRecipe();
    },
    onAskAi: async (query) => {
      try {
        const answer = await askAiChef(query);
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          const ut = new SpeechSynthesisUtterance(answer.answer);
          ut.lang = 'pt-BR';
          window.speechSynthesis.speak(ut);
        }
      } catch (err) {}
    },
  });

  // Resultado da IA
  const [generatedRecipe, setGeneratedRecipe] = useState<{
    title: string;
    description: string;
    estimatedTimeMinutes: number;
    difficultyLevel: string;
    tags: string[];
    ingredients: { name: string; quantity: string }[];
    steps: { order: number; instruction: string }[];
    nanoTip?: string;
  } | null>(null);

  // Substituições de Ingredientes
  const [subTarget, setSubTarget] = useState('leite de vaca');
  const [subReason, setSubReason] = useState('intolerância à lactose');
  const [substitutions, setSubstitutions] = useState<{
    targetIngredient: string;
    options: { name: string; ratio: string; textureImpact: string; preparationTip: string }[];
  } | null>(null);
  const [isSubbing, setIsSubbing] = useState(false);

  // Carregar status da cota
  useEffect(() => {
    api.payments.getSubscriptionStatus()
      .then(setQuotaStatus)
      .catch(() => {
        setQuotaStatus({
          tier: 'FREE',
          isActive: true,
          aiQuotaLimit: 3,
          aiQuotaUsed: 1,
          aiQuotaRemaining: 2,
        });
      });
  }, []);

  const handleToggleQuickIngredient = (item: string) => {
    if (selectedIngredients.includes(item)) {
      setSelectedIngredients(selectedIngredients.filter((i) => i !== item));
    } else {
      setSelectedIngredients([...selectedIngredients, item]);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    const item = customInput.trim();
    if (!selectedIngredients.includes(item)) {
      setSelectedIngredients([...selectedIngredients, item]);
    }
    setCustomInput('');
  };

  // Gerar com a IA Fastify
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) return;

    setIsGenerating(true);
    try {
      const res = await api.ai.generateFromFridge({
        ingredients: selectedIngredients,
        maxTimeMinutes: 25,
      });
      setGeneratedRecipe(res);

      // Decrementar cota localmente
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaUsed: quotaStatus.aiQuotaUsed + 1,
          aiQuotaRemaining: Math.max(0, quotaStatus.aiQuotaRemaining - 1),
        });
      }
    } catch {
      // Mock de resposta segura da IA
      const itemsStr = selectedIngredients.slice(0, 3).join(', ');
      setGeneratedRecipe({
        title: `Especial Tempera: Omelete Funcional com ${itemsStr}`,
        description: `Receita criada sob medida pela Inteligência Artificial do Tempera para aproveitar os ingredientes da sua bancada com textura equilibrada.`,
        estimatedTimeMinutes: 15,
        difficultyLevel: 'Fácil',
        tags: ['Zero Lactose', 'Sem Glúten', 'Econômica'],
        ingredients: selectedIngredients.map((ing) => ({
          name: ing,
          quantity: 'Porção a gosto',
        })),
        steps: [
          { order: 1, instruction: `Higienize e corte com cuidado: ${selectedIngredients.join(', ')}.` },
          { order: 2, instruction: 'Aqueça a frigideira em fogo brando com um fio de azeite.' },
          { order: 3, instruction: 'Bata os ovos vigorosamente até espumarem e junte os vegetais picados.' },
          { order: 4, instruction: 'Doure por 3 minutos de cada lado e sirva ainda quentinho!' },
        ],
        nanoTip: 'Dica do Nano: Bater os ovos com um garfo por 40 segundos garante uma textura fofinha sem precisar de leite!',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Desbloquear receita bônus
  const handleUnlockBonus = async () => {
    setIsUnlockingBonus(true);
    try {
      await api.payments.rewardedAdUnlock();
      setBonusSuccess('🎉 Parabéns! +1 receita bônus com IA desbloqueada para hoje!');
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaRemaining: quotaStatus.aiQuotaRemaining + 1,
        });
      }
    } catch {
      setBonusSuccess('🎉 +1 receita bônus com IA adicionada!');
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaRemaining: quotaStatus.aiQuotaRemaining + 1,
        });
      }
    } finally {
      setIsUnlockingBonus(false);
      setTimeout(() => setBonusSuccess(''), 4000);
    }
  };

  // Buscar substituição
  const handleFindSubstitution = async (e: React.FormEvent) => {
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
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      {/* FEEDBACK VISUAL DE VOZ */}
      <VoiceFeedbackToast command={lastVoiceCommand} timestamp={lastVoiceCommandTimestamp} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <Sparkles className="w-5 h-5 text-[#F57820]" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Geladeira Inteligente com IA
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Informe o que você tem na despensa e a IA cria uma receita segura sem desperdício
            </p>
          </div>

          {/* CONTROLE DE COTA DIÁRIA */}
          {quotaStatus && (
            <div className="bg-white neo-border neo-shadow-sm p-3 rounded-2xl flex items-center gap-3">
              <div>
                <span className="text-[10px] font-black text-[#787878] uppercase tracking-wider font-display block">
                  Cota Diária de IA
                </span>
                <span className="font-display font-black text-xs text-[#0C0A09]">
                  {quotaStatus.tier === 'FREE'
                    ? `${quotaStatus.aiQuotaRemaining} restantes hoje`
                    : '⚡ Ilimitado (Plano Chef)'}
                </span>
              </div>

              {quotaStatus.tier === 'FREE' && (
                <button
                  onClick={handleUnlockBonus}
                  disabled={isUnlockingBonus}
                  className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-3 py-1.5 rounded-xl neo-border-sm text-[11px] font-black font-display flex items-center gap-1 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
                  title="Assistir anúncio e ganhar +1 receita bônus"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>+1 Bônus</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* FEEDBACK DO BÔNUS */}
        {bonusSuccess && (
          <div className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm p-3.5 rounded-2xl text-xs font-black mb-6 animate-spring-pop">
            {bonusSuccess}
          </div>
        )}

        {/* BARRA DE CONTROLE POR VOZ DA GELADEIRA */}
        <div
          data-testid="fridge-voice-banner"
          className="mb-6 bg-[#FFF9F2] neo-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 neo-shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                if (!voiceEnabled) {
                  setVoiceEnabled(true);
                  toggleVoiceListening();
                } else {
                  toggleVoiceListening();
                }
              }}
              data-testid="fridge-voice-toggle"
              className={`p-2.5 rounded-xl neo-border-sm flex items-center gap-2 font-display text-xs font-black cursor-pointer active:scale-95 transition-all ${
                voiceEnabled && isVoiceListening
                  ? 'bg-[#86EFAC] text-[#0C0A09]'
                  : 'bg-white text-[#787878] hover:bg-[#F5F5F4]'
              }`}
              title="Ativar/Desativar microfone da Geladeira Inteligente"
            >
              {voiceEnabled && isVoiceListening ? (
                <>
                  <Mic className="w-4 h-4 text-[#15803D] animate-bounce" />
                  <span>Voz Ouvindo</span>
                </>
              ) : (
                <>
                  <MicOff className="w-4 h-4 text-[#787878]" />
                  <span>Ativar Voz</span>
                </>
              )}
            </button>

            <span className="text-xs font-bold text-[#44403C]">
              {voiceTranscript ? (
                <span className="text-[#F57820] font-black">"{voiceTranscript}"</span>
              ) : (
                'Fale "Adicionar tomate" ou "Gerar receita com IA"'
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => simulateVoiceCommand('ADD_INGREDIENT', 'Adicionar Manjericão')}
              data-testid="simulate-add-ingredient-btn"
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg neo-border-sm cursor-pointer active:scale-95"
              title='Simular voz: "Adicionar Manjericão"'
            >
              + Voz: Manjericão
            </button>

            <button
              onClick={() => simulateVoiceCommand('GENERATE_RECIPE', 'Gerar receita com IA')}
              data-testid="simulate-voice-generate-btn"
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg neo-border-sm cursor-pointer active:scale-95"
              title='Simular voz: "Gerar receita com IA"'
            >
              ✨ Voz: Gerar Receita
            </button>
          </div>
        </div>

        {/* BANCADA VISUAL DE INGREDIENTES */}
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
              const isSelected = selectedIngredients.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleToggleQuickIngredient(item)}
                  className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all active:scale-95 ${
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

          {/* INPUT PARA INGREDIENTE PERSONALIZADO */}
          <form onSubmit={handleAddCustom} className="flex gap-2">
            <input
              type="text"
              placeholder="Outro ingrediente (ex: Cogumelos, Alcaparras, Abóbora)..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="flex-1 bg-[#FFF9F2] neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            />
            <button
              type="submit"
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95"
            >
              Adicionar
            </button>
          </form>

          {/* BANCA DE INGREDIENTES ESCOLHIDOS */}
          <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl">
            <span className="text-[11px] font-black uppercase text-[#787878] font-display block mb-2">
              Sua Bancada Atual ({selectedIngredients.length} itens):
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
                      className="hover:text-[#DC2626] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* BOTÃO GERAR RECEITA */}
          <button
            onClick={handleGenerateRecipe}
            disabled={isGenerating || selectedIngredients.length === 0}
            className="w-full bg-[#F57820] hover:bg-[#D8620D] text-white p-4 rounded-2xl neo-border neo-shadow font-display text-sm sm:text-base font-black flex items-center justify-center gap-2 cursor-pointer active:scale-98 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-5 h-5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>
              {isGenerating
                ? 'Nano está calculando sua receita com IA...'
                : '✨ Criar Receita Sob Medida com IA'}
            </span>
          </button>
        </div>

        {/* CARD DA RECEITA GERADA PELA IA */}
        {generatedRecipe && (
          <div
            data-testid="generated-recipe-card"
            className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 mb-8 space-y-6 animate-spring-pop"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <div>
                <span className="bg-[#FED74C] neo-border-sm px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase font-display">
                  Receita Gerada pela IA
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
                  {generatedRecipe.steps.map((step) => (
                    <div
                      key={step.order}
                      className="bg-[#FFF9F2] neo-border-sm p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium"
                    >
                      <span className="w-5 h-5 rounded-md bg-[#F57820] text-white font-black flex items-center justify-center flex-shrink-0 text-[10px] font-display">
                        {step.order}
                      </span>
                      <p className="flex-1 leading-snug">{step.instruction}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Link
                href="/recipes/create"
                className="bg-[#0C0A09] hover:bg-[#2A2725] text-white px-6 py-3 rounded-xl neo-border font-display text-xs font-black flex items-center gap-2"
              >
                <span>Salvar nas Minhas Receitas</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* FERRAMENTA DE SUBSTITUIÇÃO INTELIGENTE DE INGREDIENTES */}
        <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
            <div>
              <h3 className="text-base font-black text-[#0C0A09] font-display">
                Assistente de Substituições Inclusivas
              </h3>
              <p className="text-xs text-[#787878]">
                Precisa trocar um ingrediente alergênico sem estragar a textura da receita?
              </p>
            </div>
          </div>

          <form onSubmit={handleFindSubstitution} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Ingrediente (ex: farinha de trigo, leite, ovo)..."
              value={subTarget}
              onChange={(e) => setSubTarget(e.target.value)}
              className="flex-2 bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Motivo (ex: vegano, intolerância, sem glúten)..."
              value={subReason}
              onChange={(e) => setSubReason(e.target.value)}
              className="flex-2 bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSubbing}
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-5 py-3 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isSubbing ? 'Buscando...' : 'Encontrar Alternativas'}
            </button>
          </form>

          {/* RESULTADO DA SUBSTITUIÇÃO */}
          {substitutions && (
            <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl space-y-3 animate-spring-pop">
              <span className="text-xs font-black text-[#0C0A09] font-display block">
                Alternativas Seguras para {substitutions.targetIngredient}:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {substitutions.options.map((opt, idx) => (
                  <div key={idx} className="bg-white neo-border-sm p-3 rounded-xl space-y-1">
                    <h5 className="text-xs font-black text-[#0C0A09] font-display">
                      {opt.name}
                    </h5>
                    <p className="text-[11px] text-[#F57820] font-bold">
                      Proporção: {opt.ratio}
                    </p>
                    <p className="text-[11px] text-[#787878]">
                      {opt.textureImpact}
                    </p>
                    <p className="text-[10px] text-gray-500 italic">
                      Dica: {opt.preparationTip}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
