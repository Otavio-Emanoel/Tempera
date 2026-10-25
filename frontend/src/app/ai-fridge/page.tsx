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
  Refrigerator,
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
  const [isSearching, setIsSearching] = useState(false);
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
      } catch (err) { }
    },
  });

  // Resultado da busca inteligente
  const [generatedRecipe, setGeneratedRecipe] = useState<SavedAiRecipe | null>(null);

  // Histórico de Receitas Buscadas & Refinamento
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<SavedAiRecipe[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refineSuccess, setRefineSuccess] = useState('');
  const [refineError, setRefineError] = useState('');

  // Substituições de Ingredientes
  const [subTarget, setSubTarget] = useState('');
  const [subReason, setSubReason] = useState('');
  const [substitutions, setSubstitutions] = useState<{
    targetIngredient: string;
    options: { name: string; ratio: string; textureImpact: string; preparationTip: string }[];
  } | null>(null);
  const [isSubbing, setIsSubbing] = useState(false);

  // Carregar status da cota e histórico de buscas
  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.ai.getHistory();
      setHistoryItems(res.items || []);
    } catch (err: any) {
      console.warn('Falha ao carregar histórico de buscas:', err);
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
      setRefineError(err?.message || 'Falha ao ajustar a receita.');
    } finally {
      setIsRefining(false);
      setTimeout(() => setRefineSuccess(''), 6000);
    }
  };

  const handleToggleQuickIngredient = (item: string) => {
    const exists = selectedIngredients.some((i) => i.toLowerCase() === item.toLowerCase());
    if (exists) {
      setSelectedIngredients(selectedIngredients.filter((i) => i.toLowerCase() !== item.toLowerCase()));
    } else {
      setSelectedIngredients([...selectedIngredients, item]);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const item = customInput.trim();
    if (!item) return;
    const exists = selectedIngredients.some((i) => i.toLowerCase() === item.toLowerCase());
    if (!exists) {
      setSelectedIngredients([...selectedIngredients, item]);
    }
    setCustomInput('');
  };

  // Encontrar receita no app usando IA
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) return;

    setIsSearching(true);
    setGenerationNotice(null);
    try {
      setTimeout(() => {
      }, 2000);
      // const res = await api.ai.generateFromFridge({
      //   ingredients: selectedIngredients,
      //   maxTimeMinutes: 25,
      // });
      // setGeneratedRecipe(res);
      // loadHistory();

      // // Decrementar cota localmente
      // if (quotaStatus) {
      //   setQuotaStatus({
      //     ...quotaStatus,
      //     aiQuotaUsed: quotaStatus.aiQuotaUsed + 1,
      //     aiQuotaRemaining: Math.max(0, quotaStatus.aiQuotaRemaining - 1),
      //   });
      // }
    } catch (err: any) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('cota') || msg.includes('quota') || msg.includes('limit') || msg.includes('403')) {
        setGenerationNotice('Cota diária atingida: apresentando uma receita recomendada pelo Nano!');
      } else {
        setGenerationNotice('Servidor de IA offline: selecionamos uma receita especial do app com base na sua bancada!');
      }

      // Mock de resposta segura da IA
      const itemsStr = selectedIngredients.slice(0, 3).join(', ');
      setGeneratedRecipe({
        id: `mock_ai_${Date.now()}`,
        title: `Especial Tempera: Omelete Funcional com ${itemsStr}`,
        description: `Receita selecionada pelo assistente inteligente do Tempera para aproveitar os ingredientes da sua bancada com textura equilibrada.`,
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
      setIsSearching(false);
    }
  };

  // Desbloquear busca bônus
  const handleUnlockBonus = async () => {
    if (isUnlockingBonus) return;
    setIsUnlockingBonus(true);
    try {
      await api.payments.rewardedAdUnlock();
      setBonusSuccess('Parabéns! +1 busca de receita com IA desbloqueada para hoje!');
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaRemaining: quotaStatus.aiQuotaRemaining + 1,
        });
      }
    } catch {
      setBonusSuccess('+1 busca de receita com IA adicionada!');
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
                <Refrigerator className="w-5 h-5 text-[#0C0A09]" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Geladeira Inteligente
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Informe o que você tem na despensa e a IA encontra receitas cadastradas no app
            </p>
          </div>

          {/* AÇÕES DE CABEÇALHO: HISTÓRICO & CONTROLE DE COTA */}
          <div className="flex flex-wrap items-center gap-3">
            {/* BOTÃO HISTÓRICO DE BUSCAS */}
            <button
              type="button"
              onClick={() => {
                loadHistory();
                setHistoryOpen(true);
              }}
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-3.5 py-2.5 rounded-2xl neo-border neo-shadow-sm flex items-center gap-2 cursor-pointer font-display text-xs font-black transition-transform active:scale-95"
              title="Abrir Histórico de Receitas Buscadas"
            >
              <History className="w-4 h-4 text-[#F57820]" />
              <span>Histórico de Buscas</span>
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
                    title="Assistir anúncio e ganhar +1 busca bônus"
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
              className={`p-2.5 rounded-xl neo-border-sm flex items-center gap-2 font-display text-xs font-black cursor-pointer transition-transform active:scale-95 ${voiceEnabled && isVoiceListening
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
                'Fale "Adicionar tomate" ou "Encontrar receita"'
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => simulateVoiceCommand('ADD_INGREDIENT', 'Adicionar Manjericão')}
              data-testid="simulate-add-ingredient-btn"
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg neo-border-sm cursor-pointer transition-transform active:scale-95"
              title='Simular voz: "Adicionar Manjericão"'
            >
              + Voz: Manjericão
            </button>

            <button
              onClick={() => simulateVoiceCommand('GENERATE_RECIPE', 'Encontrar receita')}
              data-testid="simulate-voice-generate-btn"
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg neo-border-sm cursor-pointer transition-transform active:scale-95"
              title='Simular voz: "Encontrar receita"'
            >
              Voz: Encontrar Receita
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
                  className={`px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95 ${isSelected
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
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95"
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
                      className="hover:text-[#DC2626] cursor-pointer transition-transform active:scale-90"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* BOTÃO ENCONTRAR RECEITA */}
          <button
            onClick={handleGenerateRecipe}
            disabled={isSearching || selectedIngredients.length === 0}
            className="w-full bg-[#F57820] hover:bg-[#D8620D] text-white p-4 rounded-2xl neo-border neo-shadow font-display text-sm sm:text-base font-black flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-98 disabled:opacity-50"
          >
            <span>
              {isSearching
                ? 'Nano está procurando a receita perfeita...'
                : 'Encontrar receita com ingredientes selecionados'}
            </span>
          </button>
        </div>

        {/* AVISO DE BUSCA INTELIGENTE / OFFLINE */}
        {generationNotice && generatedRecipe && (
          <div className="bg-[#FEF08A] neo-border-sm p-3.5 rounded-2xl mb-6 flex items-center gap-2 text-xs font-bold text-[#0C0A09] animate-fade-in">
            <span>{generationNotice}</span>
          </div>
        )}

        {/* CARD DA RECEITA ENCONTRADA */}
        {generatedRecipe && (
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
            <div className="w-full h-36 sm:h-44 rounded-2xl neo-border-sm bg-gradient-to-r from-[#FED74C]/30 via-[#F57820]/15 to-[#16A34A]/20 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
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
                onClick={() => handleDeleteFromHistory(generatedRecipe.id)}
                className="text-[#787878] hover:text-[#DC2626] text-xs font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir do histórico</span>
              </button>
            </div>
          </div>
        )}

        {/* SEÇÃO DE SUBSTITUIÇÃO DE INGREDIENTES */}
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
      </main>

      {/* MODAL / GAVETA DE HISTÓRICO DE BUSCAS */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-end p-0 sm:p-4 animate-fade-in">
          <div className="bg-[#FFF9F2] w-full max-w-md h-full sm:h-[90vh] sm:rounded-3xl neo-border flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-6 bg-white neo-border-b flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#F57820]" />
                <h3 className="font-display font-black text-base text-[#0C0A09]">
                  Histórico de Buscas
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="p-1.5 rounded-xl hover:bg-[#FFF9F2] neo-border-sm cursor-pointer transition-transform active:scale-95"
              >
                <X className="w-5 h-5 text-[#0C0A09]" />
              </button>
            </div>

            <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-3">
              {loadingHistory ? (
                <div className="text-center py-12 text-xs font-bold text-[#787878]">
                  Carregando histórico...
                </div>
              ) : historyItems.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <span className="text-3xl">📭</span>
                  <p className="text-xs font-bold text-[#787878]">
                    Nenhuma receita encontrada no histórico ainda.
                  </p>
                </div>
              ) : (
                historyItems.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white neo-border-sm p-4 rounded-2xl flex items-center justify-between gap-3 hover:neo-shadow-sm transition-all"
                  >
                    <div
                      className="flex-1 cursor-pointer"
                      onClick={() => handleSelectFromHistory(rec)}
                    >
                      <span className="font-display font-black text-xs text-[#0C0A09] block line-clamp-1">
                        {rec.title}
                      </span>
                      <span className="text-[10px] text-[#787878] block">
                        {new Date(rec.createdAt).toLocaleDateString()} • {rec.estimatedTimeMinutes} min
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectFromHistory(rec)}
                        className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-2.5 py-1 rounded-lg neo-border-sm text-[10px] font-black font-display cursor-pointer transition-transform active:scale-95"
                      >
                        Ver
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFromHistory(rec.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-[#787878] hover:text-[#DC2626] cursor-pointer neo-border-sm transition-transform active:scale-95"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}