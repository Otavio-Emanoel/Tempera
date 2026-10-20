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
  History,
  Trash2,
  Wand2,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { SubscriptionStatus, Recipe, SavedAiRecipe } from '../../types/api';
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
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);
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
  const [generatedRecipe, setGeneratedRecipe] = useState<SavedAiRecipe | null>(null);

  // Histórico de Receitas de IA & Refinamento
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<SavedAiRecipe[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refineSuccess, setRefineSuccess] = useState('');
  const [refineError, setRefineError] = useState('');

  // Substituições de Ingredientes
  const [subTarget, setSubTarget] = useState('leite de vaca');
  const [subReason, setSubReason] = useState('intolerância à lactose');
  const [substitutions, setSubstitutions] = useState<{
    targetIngredient: string;
    options: { name: string; ratio: string; textureImpact: string; preparationTip: string }[];
  } | null>(null);
  const [isSubbing, setIsSubbing] = useState(false);

  // Carregar status da cota e histórico de IA
  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.ai.getHistory();
      setHistoryItems(res.items || []);
    } catch (err: any) {
      console.warn('Falha ao carregar histórico de receitas IA:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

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

    loadHistory();

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('history') === 'true') {
        setHistoryOpen(true);
      }
    }
  }, []);

  const handleSelectFromHistory = (recipe: SavedAiRecipe) => {
    setGeneratedRecipe(recipe);
    setHistoryOpen(false);
    setTimeout(() => {
      document.getElementById('generated-recipe-card')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  const handleDeleteFromHistory = async (id: string) => {
    try {
      await api.ai.deleteRecipe(id);
      setHistoryItems((prev) => prev.filter((r) => r.id !== id));
      if (generatedRecipe?.id === id) {
        setGeneratedRecipe(null);
      }
    } catch (err: any) {
      console.error('Erro ao excluir receita do histórico:', err);
    }
  };

  const handleRefineRecipe = async () => {
    if (!refineInstruction.trim() || !generatedRecipe?.id) return;
    setIsRefining(true);
    setRefineError('');
    setRefineSuccess('');
    try {
      const updated = await api.ai.refineRecipe(generatedRecipe.id, refineInstruction.trim());
      setGeneratedRecipe(updated);
      setRefineInstruction('');
      setRefineSuccess('Receita customizada com sucesso pelo Mascote Nano! 🐥✨');
      if (quotaStatus && quotaStatus.tier === 'FREE') {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaUsed: quotaStatus.aiQuotaUsed + 1,
          aiQuotaRemaining: Math.max(0, quotaStatus.aiQuotaRemaining - 1),
        });
      }
      loadHistory();
    } catch (err: any) {
      setRefineError(err?.message || 'Falha ao ajustar a receita com IA.');
    } finally {
      setIsRefining(false);
      setTimeout(() => setRefineSuccess(''), 6000);
    }
  };

  const handleToggleQuickIngredient = (item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return;
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    setSelectedIngredients((prev) => {
      const exists = prev.some((i) => i.toLowerCase() === formatted.toLowerCase());
      if (exists) {
        return prev.filter((i) => i.toLowerCase() !== formatted.toLowerCase());
      }
      return [...prev, formatted];
    });
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customInput.trim();
    if (!raw) return;

    // Permitir adicionar múltiplos ingredientes separados por vírgula ou quebra de linha
    const parts = raw.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);

    setSelectedIngredients((prev) => {
      const updated = [...prev];
      for (const part of parts) {
        const sanitized = part.replace(/[<>{}\\]/g, '').trim();
        if (sanitized.length < 2) continue;
        const formatted = sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
        if (!updated.some((i) => i.toLowerCase() === formatted.toLowerCase())) {
          updated.push(formatted);
        }
      }
      return updated;
    });
    setCustomInput('');
  };

  // Gerar com a IA Fastify
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) return;

    setIsGenerating(true);
    setGenerationNotice(null);
    try {
      const res = await api.ai.generateFromFridge({
        ingredients: selectedIngredients,
        maxTimeMinutes: 25,
      });
      setGeneratedRecipe(res);
      loadHistory();

      // Decrementar cota localmente
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaUsed: quotaStatus.aiQuotaUsed + 1,
          aiQuotaRemaining: Math.max(0, quotaStatus.aiQuotaRemaining - 1),
        });
      }
    } catch (err: any) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('cota') || msg.includes('quota') || msg.includes('limit') || msg.includes('403')) {
        setGenerationNotice('Cota diária atingida: apresentando uma receita inteligente pré-calculada pelo Nano!');
      } else {
        setGenerationNotice('Servidor de IA offline: geramos uma receita especial local com base na sua bancada!');
      }

      // Mock de resposta segura da IA
      const itemsStr = selectedIngredients.slice(0, 3).join(', ');
      setGeneratedRecipe({
        id: `mock_ai_${Date.now()}`,
        title: `Especial Tempera: Omelete Funcional com ${itemsStr}`,
        description: `Receita criada sob medida pela Inteligência Artificial do Tempera para aproveitar os ingredientes da sua bancada com textura equilibrada.`,
        estimatedTimeMinutes: 15,
        difficultyLevel: 'BEGINNER',
        tags: ['Zero Lactose', 'Sem Glúten', 'Econômica'],
        ingredients: selectedIngredients.map((ing) => ({
          name: ing,
          quantity: 'Porção a gosto',
          isFromFridge: true,
        })),
        steps: [
          { order: 0, instruction: `Higienize e corte com cuidado: ${selectedIngredients.join(', ')}.` },
          { order: 1, instruction: 'Aqueça a frigideira em fogo brando com um fio de azeite.' },
          { order: 2, instruction: 'Bata os ovos vigorosamente até espumarem e junte os vegetais picados.' },
          { order: 3, instruction: 'Doure por 3 minutos de cada lado e sirva ainda quentinho!' },
        ],
        nanoTip: 'Dica do Nano: Bater os ovos com um garfo por 40 segundos garante uma textura fofinha sem precisar de leite!',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Desbloquear receita bônus
  const handleUnlockBonus = async () => {
    if (isUnlockingBonus) return;
    setIsUnlockingBonus(true);
    try {
      await api.payments.rewardedAdUnlock();
      setBonusSuccess('Parabéns! +1 receita bônus com IA desbloqueada para hoje!');
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaRemaining: quotaStatus.aiQuotaRemaining + 1,
        });
      }
    } catch {
      setBonusSuccess('+1 receita bônus com IA adicionada!');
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

          {/* AÇÕES DE CABEÇALHO: HISTÓRICO & CONTROLE DE COTA */}
          <div className="flex flex-wrap items-center gap-3">
            {/* BOTÃO HISTÓRICO DE IA */}
            <button
              type="button"
              onClick={() => {
                loadHistory();
                setHistoryOpen(true);
              }}
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-3.5 py-2.5 rounded-2xl neo-border neo-shadow-sm flex items-center gap-2 cursor-pointer font-display text-xs font-black transition-all active:scale-95"
              title="Abrir Histórico de Receitas salvas por IA"
            >
              <History className="w-4 h-4 text-[#F57820]" />
              <span>Histórico IA</span>
              {historyItems.length > 0 && (
                <span className="bg-[#FED74C] px-2 py-0.5 rounded-full text-[10px] neo-border-sm">
                  {historyItems.length}
                </span>
              )}
            </button>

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
                      : 'Ilimitado (Plano Chef)'}
                  </span>
                </div>

                {quotaStatus.tier === 'FREE' && (
                  <button
                    onClick={handleUnlockBonus}
                    disabled={isUnlockingBonus}
                    className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-3 py-1.5 rounded-xl neo-border-sm text-[11px] font-black font-display flex items-center gap-1 cursor-pointer active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Assistir anúncio e ganhar +1 receita bônus"
                  >
                    <Tv className={`w-3.5 h-3.5 ${isUnlockingBonus ? 'animate-pulse' : ''}`} />
                    <span>{isUnlockingBonus ? 'Liberando...' : '+1 Bônus'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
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
              Voz: Gerar Receita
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
                : 'Criar Receita Sob Medida com IA'}
            </span>
          </button>
        </div>

        {/* AVISO DE GERAÇÃO INTELIGENTE / OFFLINE */}
        {generationNotice && generatedRecipe && (
          <div className="bg-[#FEF08A] neo-border-sm p-3.5 rounded-2xl mb-6 flex items-center gap-2 text-xs font-bold text-[#0C0A09] animate-fade-in">
            <Sparkles className="w-4 h-4 text-[#F57820] flex-shrink-0" />
            <span>{generationNotice}</span>
          </div>
        )}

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

            {/* BANNER / ILUSTRAÇÃO DA RECEITA GERADA */}
            <div className="w-full h-36 sm:h-44 rounded-2xl neo-border-sm bg-gradient-to-r from-[#FED74C]/30 via-[#F57820]/15 to-[#16A34A]/20 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
              <span className="text-4xl sm:text-5xl mb-1.5 animate-bounce-short">🍲</span>
              <p className="font-display font-black text-xs sm:text-sm text-[#0C0A09]">
                Receita Exclusiva Criada com seus Ingredientes
              </p>
              <span className="text-[10px] text-[#787878] font-bold mt-0.5">
                Balanceada e customizada pelo Assistente Nano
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
                <span className="text-[11px] font-black uppercase text-[#F57820] font-display block flex items-center gap-1.5">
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
            <div className="bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] neo-border rounded-2xl p-5 space-y-3">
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
                {[
                  'Tornar mais rápida (< 15 min)',
                  'Fazer versão 100% vegetariana',
                  'Deixar mais cremoso e suave',
                  'Versão mais leve / menos calorias (fit)',
                  'Adicionar tempero picante e ervas',
                  'Simplificar os passos para iniciantes',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setRefineInstruction(chip)}
                    className="bg-white hover:bg-[#FED74C] text-[#0C0A09] text-[11px] font-bold px-2.5 py-1 rounded-lg neo-border-sm cursor-pointer transition-all active:scale-95"
                  >
                    + {chip}
                  </button>
                ))}
              </div>

              {/* INPUT DO AJUSTE */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Como você gostaria de alterar a receita? (ex: trocar alho por cebolinha, sem fritura)..."
                  value={refineInstruction}
                  onChange={(e) => setRefineInstruction(e.target.value)}
                  disabled={isRefining}
                  className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleRefineRecipe}
                  disabled={
                    isRefining ||
                    !refineInstruction.trim() ||
                    (quotaStatus?.tier === 'FREE' && (quotaStatus?.aiQuotaRemaining ?? 0) <= 0)
                  }
                  className="bg-[#D97706] hover:bg-[#B45309] text-white px-5 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
                >
                  <Sparkles className={`w-4 h-4 ${isRefining ? 'animate-spin' : ''}`} />
                  <span>{isRefining ? 'Ajustando...' : 'Ajustar com IA (1 Crédito)'}</span>
                </button>
              </div>

              {/* MENSAGENS DE FEEDBACK */}
              {refineSuccess && (
                <div className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm p-3 rounded-xl text-xs font-black animate-spring-pop">
                  {refineSuccess}
                </div>
              )}

              {refineError && (
                <div className="bg-[#FEE2E2] text-[#DC2626] neo-border-sm p-3 rounded-xl text-xs font-bold">
                  {refineError}
                </div>
              )}

              {quotaStatus?.tier === 'FREE' && (quotaStatus?.aiQuotaRemaining ?? 0) <= 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 bg-[#FEE2E2] text-[#DC2626] p-3 rounded-xl text-xs font-bold neo-border-sm">
                  <span>Você gastou sua cota de IA por hoje. Assista a um vídeo bônus para liberar mais 1 ajuste!</span>
                  <button
                    type="button"
                    onClick={handleUnlockBonus}
                    disabled={isUnlockingBonus}
                    className="bg-[#DC2626] text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase hover:bg-[#B91C1C] cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUnlockingBonus ? 'Liberando...' : 'Assistir Vídeo (+1 Bônus)'}
                  </button>
                </div>
              )}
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

        {/* MODAL DE HISTÓRICO DE RECEITAS IA */}
        {historyOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-page-enter">
            <div className="bg-white neo-border neo-shadow-lg rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
              {/* Modal Header */}
              <div className="p-5 neo-border-b flex items-center justify-between bg-[#FFF9F2]">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 bg-[#FED74C] rounded-xl neo-border-sm">
                    <History className="w-5 h-5 text-[#0C0A09]" />
                  </span>
                  <div>
                    <h3 className="font-display font-black text-lg text-[#0C0A09]">
                      Histórico de Receitas com IA
                    </h3>
                    <p className="text-xs text-[#787878]">
                      Suas receitas geradas pelo Mascote Nano ficam salvas aqui para você rever e ajustar
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setHistoryOpen(false)}
                  className="p-2 hover:bg-white rounded-xl text-[#787878] hover:text-[#0C0A09] neo-border-sm cursor-pointer"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-5 overflow-y-auto space-y-3 flex-1">
                {loadingHistory ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs font-bold text-[#787878]">
                    <RefreshCw className="w-6 h-6 animate-spin text-[#F57820]" />
                    <span>Carregando suas receitas de IA...</span>
                  </div>
                ) : historyItems.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <span className="text-4xl block">🍳</span>
                    <h4 className="font-display font-black text-sm text-[#0C0A09]">
                      Nenhuma receita de IA salva ainda
                    </h4>
                    <p className="text-xs text-[#787878] max-w-xs mx-auto">
                      Gere sua primeira receita na Geladeira Inteligente e ela ficará salva automaticamente aqui!
                    </p>
                  </div>
                ) : (
                  historyItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#FFF9F2] neo-border-sm rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FFF4E5] transition-colors"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-display font-black text-sm text-[#0C0A09]">
                            {item.title}
                          </h4>
                          {item.refinements && item.refinements.length > 0 && (
                            <span className="text-[10px] font-black bg-[#FED74C] px-1.5 py-0.5 rounded-md text-[#0C0A09]">
                              {item.refinements.length} {item.refinements.length === 1 ? 'ajuste' : 'ajustes'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#787878] line-clamp-2">
                          {item.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-[#787878]">
                          <span>⏱️ {item.estimatedTimeMinutes} min</span>
                          <span>•</span>
                          <span>🥕 {item.ingredients.length} ingredientes</span>
                          <span>•</span>
                          <span>📅 {new Date(item.createdAt).toLocaleDateString('pt-BR')}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          onClick={() => handleSelectFromHistory(item)}
                          className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-3.5 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95"
                        >
                          Ver & Ajustar
                        </button>
                        <button
                          onClick={() => handleDeleteFromHistory(item.id)}
                          className="p-1.5 hover:bg-[#FEE2E2] text-[#787878] hover:text-[#DC2626] rounded-xl neo-border-sm cursor-pointer"
                          title="Excluir do histórico"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
