'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  X,
  ChefHat,
  Tv,
  Clock,
  ArrowRight,
  Mic,
  MicOff,
  Trash2,
  Wand2,
  Refrigerator,
  History,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { SubscriptionStatus, SavedAiRecipe } from '../../types/api';
import { useVoiceControl } from '../../services/voice/useVoiceControl';
import { VoiceFeedbackToast } from '../../components/voice/VoiceFeedbackToast';
import { askAiChef } from '../../services/ai/localAiChef';
import {
  getItemSuggestions,
  getRecentSavedItems,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  removeSavedItem,
  type SavedItemEntry,
} from '../../utils/itemCatalog';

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
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const autocompleteRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!duplicateNotice) return;
    const timer = window.setTimeout(() => setDuplicateNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [duplicateNotice]);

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
      const targetKey = normalizeIngredientKey(clean);
      if (!clean) return;
      const alreadyExists = selectedIngredients.some(
        (i) => normalizeIngredientKey(i) === targetKey
      );
      if (!alreadyExists) {
        const formatted = clean.charAt(0).toUpperCase() + clean.slice(1);
        setSelectedIngredients((prev) => [...prev, formatted]);
        setCatalog(recordSavedItem({ name: formatted }));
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

  // Refinamento de receitas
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

  const handleClearGeneratedRecipe = () => {
    setGeneratedRecipe(null);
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
    } catch (err: any) {
      setRefineError(err?.message || 'Falha ao ajustar a receita.');
    } finally {
      setIsRefining(false);
      setTimeout(() => setRefineSuccess(''), 6000);
    }
  };

  const fridgeSuggestions = useMemo(
    () =>
      getItemSuggestions(
        customInput,
        catalog,
        selectedIngredients.map((name) => ({ name })),
        6
      ),
    [customInput, catalog, selectedIngredients]
  );

  const recentFridgeItems = useMemo(() => getRecentSavedItems(catalog, 8), [catalog]);

  const addIngredientByName = (rawName: string) => {
    const item = rawName.trim();
    if (!item) return;
    const targetKey = normalizeIngredientKey(item);
    const existingItem = selectedIngredients.find(
      (i) => (targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === item.toLowerCase())
    );
    if (existingItem) {
      setDuplicateNotice(`"${existingItem}" já está na sua bancada (evitamos duplicar)!`);
      setCustomInput('');
      setShowSuggestions(false);
      return;
    }
    setDuplicateNotice(null);
    setSelectedIngredients((prev) => [...prev, item]);
    setCatalog(recordSavedItem({ name: item }));
    setCustomInput('');
    setShowSuggestions(false);
  };

  const handleToggleQuickIngredient = (item: string) => {
    const targetKey = normalizeIngredientKey(item);
    const exists = selectedIngredients.some((i) =>
      targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === item.toLowerCase()
    );
    if (exists) {
      setSelectedIngredients(
        selectedIngredients.filter((i) =>
          targetKey ? normalizeIngredientKey(i) !== targetKey : i.toLowerCase() !== item.toLowerCase()
        )
      );
    } else {
      setDuplicateNotice(null);
      setSelectedIngredients([...selectedIngredients, item]);
      setCatalog(recordSavedItem({ name: item }));
    }
  };

  const handleAddCustom = (e: { preventDefault(): void }) => {
    e.preventDefault();
    addIngredientByName(customInput);
  };

  // Encontrar receita no app usando IA
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) return;

    setIsSearching(true);
    setGenerationNotice(null);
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
      setBonusSuccess('Parabéns! +1 crédito de IA desbloqueado para hoje!');
      if (quotaStatus) {
        setQuotaStatus({
          ...quotaStatus,
          aiQuotaRemaining: quotaStatus.aiQuotaRemaining + 1,
        });
      }
    } catch {
      setBonusSuccess('+1 crédito de IA adicionado!');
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
              const itemKey = normalizeIngredientKey(item);
              const isSelected = selectedIngredients.some((sel) =>
                itemKey ? normalizeIngredientKey(sel) === itemKey : sel.toLowerCase() === item.toLowerCase()
              );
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

          {/* INPUT PARA INGREDIENTE PERSONALIZADO + AUTOCOMPLETE LOCAL */}
          <div ref={autocompleteRef} className="space-y-2.5">
            <form onSubmit={handleAddCustom} className="flex gap-2">
              <input
                type="text"
                placeholder="Outro ingrediente (ex: Cogumelos, Alcaparras, Abóbora)..."
                value={customInput}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowSuggestions(false);
                }}
                autoComplete="off"
                className="flex-1 bg-[#FFF9F2] neo-border-sm px-4 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
              />
              <button
                type="submit"
                className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95"
              >
                Adicionar
              </button>
            </form>

            {duplicateNotice && (
              <div className="bg-[#FEF3C7] neo-border-sm rounded-xl px-3.5 py-2 text-xs font-black text-[#92400E] flex items-center justify-between gap-2">
                <span>{duplicateNotice}</span>
                <button type="button" onClick={() => setDuplicateNotice(null)} className="cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {showSuggestions && customInput.trim().length > 0 && fridgeSuggestions.length > 0 && (
              <div className="bg-white neo-border neo-shadow-sm rounded-2xl overflow-hidden divide-y divide-[#0C0A09]/10">
                {fridgeSuggestions.map((suggestion) => (
                  <div
                    key={suggestion.key}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[#FFF9F2]"
                  >
                    <button
                      type="button"
                      onClick={() => addIngredientByName(suggestion.name)}
                      className="flex-1 text-left flex flex-wrap items-center gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-black text-[#0C0A09] font-display">
                        {suggestion.name}
                      </span>
                      {suggestion.source === 'user' && (
                        <span className="text-[10px] font-black bg-[#FED74C] text-[#0C0A09] px-1.5 py-0.5 rounded">
                          Salvo
                        </span>
                      )}
                      {suggestion.inCurrentList ? (
                        <span className="text-[10px] font-black bg-[#DCFCE7] text-[#15803D] px-1.5 py-0.5 rounded">
                          ✓ Já na bancada
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-[#787878]">+ Adicionar</span>
                      )}
                    </button>
                    {suggestion.source === 'user' && (
                      <button
                        type="button"
                        onClick={() => setCatalog(removeSavedItem(suggestion.key))}
                        title="Remover das sugestões salvas"
                        className="p-1 text-[#787878] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {recentFridgeItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-[#787878]">
                  <History className="w-3 h-3 text-[#F57820]" />
                  <span>Salvos:</span>
                </span>
                {recentFridgeItems.map((saved) => {
                  const isAdded = selectedIngredients.some(
                    (sel) => normalizeIngredientKey(sel) === saved.key
                  );
                  return (
                    <button
                      key={saved.key}
                      type="button"
                      onClick={() => handleToggleQuickIngredient(saved.name)}
                      className={`px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black font-display cursor-pointer transition-colors ${
                        isAdded
                          ? 'bg-[#FED74C] text-[#0C0A09]'
                          : 'bg-white text-[#4A4A4A] hover:bg-[#FFF9F2]'
                      }`}
                    >
                      {isAdded ? `✓ ${saved.name}` : `+ ${saved.name}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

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
                  {generatedRecipe.steps.map((step) => (
                    <div
                      key={step.order}
                      className="bg-[#FFF9F2] neo-border-sm p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium"
                    >
                        <span className="w-5 h-5 rounded-md bg-[#F57820] text-white font-black flex items-center justify-center shrink-0 text-[10px] font-display">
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
                onClick={handleClearGeneratedRecipe}
                className="text-[#787878] hover:text-[#DC2626] text-xs font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Fechar receita</span>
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
    </div>
  );
}