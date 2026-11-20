'use client';

import React, { useState, useEffect } from 'react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { SubscriptionStatus, SavedAiRecipe } from '../../types/api';
import { useVoiceControl } from '../../services/voice/useVoiceControl';
import { VoiceFeedbackToast } from '../../components/voice/VoiceFeedbackToast';
import { askAiChef } from '../../services/ai/localAiChef';
import {
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  type SavedItemEntry,
} from '../../utils/itemCatalog';
import AiFridgeHeaderBar from '../../components/ai-fridge/AiFridgeHeaderBar';
import IngredientWorkbenchCard from '../../components/ai-fridge/IngredientWorkbenchCard';
import GeneratedAiRecipeCard from '../../components/ai-fridge/GeneratedAiRecipeCard';
import IngredientSubstitutionCard from '../../components/ai-fridge/IngredientSubstitutionCard';

export default function AiFridgePage() {
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);
  const [quotaStatus, setQuotaStatus] = useState<SubscriptionStatus | null>(null);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<SavedAiRecipe | null>(null);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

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
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message?: unknown }).message ?? '')
            : '';
      const msg = rawMessage.toLowerCase();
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

  // Controle por Voz Hands-Free na Geladeira
  const {
    isSupported: isVoiceSupported,
    isListening: isVoiceListening,
    transcript: voiceTranscript,
    error: voiceError,
    lastCommand: lastVoiceCommand,
    lastCommandTimestamp: lastVoiceCommandTimestamp,
    startListening: startVoiceListening,
    stopListening: stopVoiceListening,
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
      } catch { }
    },
  });

  const handleToggleVoice = () => {
    if (!voiceEnabled || !isVoiceListening) {
      setVoiceEnabled(true);
      startVoiceListening();
    } else {
      setVoiceEnabled(false);
      stopVoiceListening();
    }
  };

  const handleBonusUnlocked = () => {
    setQuotaStatus((prev) =>
      prev
        ? {
            ...prev,
            aiQuotaRemaining: prev.aiQuotaRemaining + 1,
          }
        : prev
    );
  };

  const handleFreeQuotaConsumed = () => {
    setQuotaStatus((prev) =>
      prev && prev.tier === 'FREE'
        ? {
            ...prev,
            aiQuotaUsed: prev.aiQuotaUsed + 1,
            aiQuotaRemaining: Math.max(0, prev.aiQuotaRemaining - 1),
          }
        : prev
    );
  };

  const handleClearGeneratedRecipe = () => {
    setGeneratedRecipe(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      {/* FEEDBACK VISUAL DE VOZ */}
      <VoiceFeedbackToast command={lastVoiceCommand} timestamp={lastVoiceCommandTimestamp} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        <AiFridgeHeaderBar
          quotaStatus={quotaStatus}
          onBonusUnlocked={handleBonusUnlocked}
          voiceEnabled={voiceEnabled}
          isVoiceSupported={isVoiceSupported}
          isVoiceListening={isVoiceListening}
          voiceTranscript={voiceTranscript}
          voiceError={voiceError}
          onToggleVoice={handleToggleVoice}
          onSimulateVoiceCommand={simulateVoiceCommand}
        />

        <IngredientWorkbenchCard
          selectedIngredients={selectedIngredients}
          catalog={catalog}
          isSearching={isSearching}
          onSelectedIngredientsChange={setSelectedIngredients}
          onCatalogChange={setCatalog}
          onGenerateRecipe={handleGenerateRecipe}
        />

        {generatedRecipe && (
          <GeneratedAiRecipeCard
            generatedRecipe={generatedRecipe}
            generationNotice={generationNotice}
            quotaStatus={quotaStatus}
            onRecipeUpdated={setGeneratedRecipe}
            onFreeQuotaConsumed={handleFreeQuotaConsumed}
            onClose={handleClearGeneratedRecipe}
          />
        )}

        <IngredientSubstitutionCard />
      </main>
    </div>
  );
}
