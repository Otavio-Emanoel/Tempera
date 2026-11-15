import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import {
  PlusIcon,
  CloseIcon,
  ClockIcon,
  ChefHatIcon,
  ArrowRightIcon,
  CheckIcon,
  FridgeIcon,
  TrashIcon,
  HistoryIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { Recipe, SavedAiRecipe } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { AlertModal } from '../../../components/common/AlertModal';
import {
  getItemSuggestions,
  getRecentSavedItems,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  removeSavedItem,
  type SavedItemEntry,
} from '../../../utils/itemCatalog';
import { formatDifficulty } from '../../../utils/formatters';

interface AiFridgeScreenProps {
  onNavigateToRecipe: (recipeId: string) => void;
}

const QUICK_INGREDIENTS = [
  'Ovos',
  'Tomate',
  'Peito de Frango',
  'Cenoura',
  'Arroz',
  'Batata',
  'Abobrinha',
  'Azeite',
  'Cebola',
  'Alho',
];

export const AiFridgeScreen: React.FC<AiFridgeScreenProps> = ({ onNavigateToRecipe }) => {
  const { isGuest } = useAuth();
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<SavedAiRecipe | null>(null);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);

  useEffect(() => {
    loadSavedCatalog().then(setCatalog).catch(() => {});
  }, []);

  useEffect(() => {
    if (!duplicateNotice) return;
    const timer = setTimeout(() => setDuplicateNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [duplicateNotice]);

  // Histórico de IA & Refinamento
  const [historyVisible, setHistoryVisible] = useState(false);
  const [historyList, setHistoryList] = useState<SavedAiRecipe[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    buttonText?: string;
    secondaryButtonText?: string;
    onConfirm?: () => void;
    onSecondaryPress?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'confused',
  });

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.ai.getHistory();
      setHistoryList(res.items || []);
    } catch (err: any) {
      console.warn('Erro ao carregar histórico de receitas IA:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleOpenHistory = () => {
    loadHistory();
    setHistoryVisible(true);
  };

  const handleSelectHistoryItem = (item: SavedAiRecipe) => {
    setGeneratedRecipe(item);
    setHistoryVisible(false);
  };

  const handleDeleteHistoryItem = async (id: string) => {
    try {
      await api.ai.deleteRecipe(id);
      setHistoryList((prev) => prev.filter((r) => r.id !== id));
      if (generatedRecipe?.id === id) {
        setGeneratedRecipe(null);
      }
    } catch (err: any) {
      Alert.alert('Erro', 'Não foi possível excluir a receita do histórico.');
    }
  };

  const handleRefine = async (instructionToUse?: string) => {
    const text = (instructionToUse || refineInstruction).trim();
    if (!text || !generatedRecipe?.id) return;

    try {
      setIsRefining(true);
      const updated = await api.ai.refineRecipe(generatedRecipe.id, text);
      setGeneratedRecipe(updated);
      setRefineInstruction('');
      loadHistory();
      setAlertConfig({
        visible: true,
        title: 'Receita Customizada! ✨',
        message: 'O Mascote Nano atualizou sua receita com sucesso segundo suas preferências!',
        variant: 'success',
      });
    } catch (err: any) {
      if (err?.errorCode === 'AI_QUOTA_EXCEEDED' || err?.message?.includes('receitas gratuitas') || err?.message?.includes('cota')) {
        setAlertConfig({
          visible: true,
          title: 'Limite Diário Atingido 🍳',
          message:
            err?.message ||
            'Você atingiu o limite de customizações de hoje. Desbloqueie mais créditos assistindo a um anúncio curto ou assine o plano ilimitado!',
          variant: 'info',
          buttonText: 'Desbloquear com Anúncio',
          secondaryButtonText: 'Fechar',
          onConfirm: async () => {
            try {
              await api.payments.rewardedAdUnlock();
              setAlertConfig({
                visible: true,
                title: 'Crédito Liberado! 🎉',
                message: 'Você ganhou +1 crédito de IA! Pode customizar sua receita agora.',
                variant: 'success',
                buttonText: 'Legal!',
              });
            } catch (adErr: any) {
              setAlertConfig({
                visible: true,
                title: 'Aviso',
                message: adErr?.message || 'Não foi possível resgatar o bônus no momento.',
                variant: 'angry',
                buttonText: 'Ok',
              });
            }
          },
          onSecondaryPress: () => {
            setAlertConfig((prev) => ({ ...prev, visible: false }));
          },
        });
      } else {
        setAlertConfig({
          visible: true,
          title: 'Falha ao Customizar',
          message: err?.message || 'Não foi possível refinar a receita. Tente novamente em instantes.',
          variant: 'angry',
          buttonText: 'Entendido!',
        });
      }
    } finally {
      setIsRefining(false);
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

  const recentSavedFridge = useMemo(() => getRecentSavedItems(catalog, 8), [catalog]);

  const toggleIngredient = (ing: string) => {
    const trimmed = ing.trim();
    if (!trimmed) return;
    const targetKey = normalizeIngredientKey(trimmed);
    const exists = selectedIngredients.some((i) =>
      targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setSelectedIngredients(
        selectedIngredients.filter((i) =>
          targetKey ? normalizeIngredientKey(i) !== targetKey : i.toLowerCase() !== trimmed.toLowerCase()
        )
      );
    } else {
      setDuplicateNotice(null);
      const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      setSelectedIngredients([...selectedIngredients, formatted]);
      recordSavedItem({ name: formatted }).then(setCatalog).catch(() => {});
    }
  };

  const addIngredientFromSuggestion = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    const targetKey = normalizeIngredientKey(trimmed);
    const existing = selectedIngredients.find((i) =>
      targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setDuplicateNotice(`"${existing}" já está na geladeira!`);
      setCustomInput('');
      setShowSuggestions(false);
      return;
    }
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    setDuplicateNotice(null);
    setSelectedIngredients((prev) => [...prev, formatted]);
    recordSavedItem({ name: formatted }).then(setCatalog).catch(() => {});
    setCustomInput('');
    setShowSuggestions(false);
  };

  const addCustomIngredient = () => {
    const raw = customInput.trim();
    if (!raw) return;

    const parts = raw.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
    const duplicatesSkipped: string[] = [];
    const addedFormatted: string[] = [];

    setSelectedIngredients((prev) => {
      const updated = [...prev];
      for (const part of parts) {
        const sanitized = part.replace(/[<>{}\\]/g, '').trim();
        if (sanitized.length < 2) continue;
        const formatted = sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
        const key = normalizeIngredientKey(formatted);
        const existingMatch = updated.find((i) =>
          key ? normalizeIngredientKey(i) === key : i.toLowerCase() === formatted.toLowerCase()
        );
        if (existingMatch) {
          duplicatesSkipped.push(existingMatch);
        } else {
          updated.push(formatted);
          addedFormatted.push(formatted);
        }
      }
      return updated;
    });

    if (addedFormatted.length > 0) {
      Promise.all(addedFormatted.map((name) => recordSavedItem({ name })))
        .then((results) => {
          const last = results[results.length - 1];
          if (last) setCatalog(last);
        })
        .catch(() => {});
    }

    if (duplicatesSkipped.length > 0 && addedFormatted.length === 0) {
      setDuplicateNotice(`"${duplicatesSkipped[0]}" já está na sua geladeira!`);
    } else {
      setDuplicateNotice(null);
    }

    setCustomInput('');
    setShowSuggestions(false);
  };

  const handleGenerate = async () => {
    if (selectedIngredients.length === 0) {
      setAlertConfig({
        visible: true,
        title: 'Geladeira Vazia?',
        message: 'Escolha pelo menos 1 ingrediente que você tem em mãos para o Chef Nano sugerir uma receita sob medida!',
        variant: 'confused',
      });
      return;
    }

    try {
      setIsGenerating(true);
      const recipe = await api.ai.generateFromFridge(selectedIngredients);
      setGeneratedRecipe(recipe);
      loadHistory();
    } catch (err: any) {
      if (err?.errorCode === 'AI_QUOTA_EXCEEDED' || err?.message?.includes('receitas gratuitas') || err?.message?.includes('cota') || err?.message?.includes('créditos')) {
        setAlertConfig({
          visible: true,
          title: 'Limite Diário Atingido 🍳',
          message:
            err?.message ||
            'Você utilizou todos os seus créditos gratuitos de hoje. Desbloqueie mais 1 crédito assistindo a um vídeo curto de demonstração ou assine o plano ilimitado!',
          variant: 'info',
          buttonText: 'Desbloquear +1 com Anúncio',
          secondaryButtonText: 'Fechar',
          onConfirm: async () => {
            try {
              await api.payments.rewardedAdUnlock();
              setAlertConfig({
                visible: true,
                title: 'Receita Liberada! 🎉',
                message: 'Você ganhou +1 crédito de IA! Pode clicar em "Buscar Receita" agora.',
                variant: 'success',
                buttonText: 'Maravilha!',
              });
            } catch (adErr: any) {
              setAlertConfig({
                visible: true,
                title: 'Aviso',
                message: adErr?.message || 'Não foi possível resgatar o bônus no momento.',
                variant: 'angry',
                buttonText: 'Ok',
              });
            }
          },
          onSecondaryPress: () => {
            setAlertConfig((prev) => ({ ...prev, visible: false }));
          },
        });
      } else {
        const isNetworkErr = err?.statusCode === 0 || err?.errorCode === 'NETWORK_ERROR';
        setAlertConfig({
          visible: true,
          title: 'Nano ficou confuso...',
          message: isNetworkErr
            ? 'Não foi possível se conectar ao servidor Tempera no momento. Verifique sua conexão e tente novamente em instantes!'
            : err?.message || 'Ocorreu um erro ao gerar a receita. Tente novamente.',
          variant: 'confused',
          buttonText: 'Entendido!',
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <FridgeIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Geladeira Inteligente</Text>
              <Text style={styles.headerSubtitle}>Modo Visitante (Sem Conta)</Text>
            </View>
          </View>
        </View>

        <GuestLockView
          icon={<FridgeIcon size={38} color="#EA580C" />}
          badgeText="INTELIGÊNCIA ARTIFICIAL"
          title="Geladeira Inteligente Tempera"
          subtitle="Crie Pratos Incríveis & Evite Desperdício"
          description="Nossa IA analisa os ingredientes que você tem em casa e cria receitas sob medida para suas restrições e tempo disponível."
          benefits={[
            {
              title: 'Aproveitamento de Sobras e Despensa',
              description: 'Selecione os ingredientes disponíveis e descubra combinações deliciosas sem jogar comida fora.',
            },
            {
              title: 'Filtro Automático de Alérgenos',
              description: 'Pratos adaptados para celíacos, intolerantes a lactose e aversões de textura.',
            },
            {
              title: 'Cozinhe Rápido no Seu Tempo',
              description: 'Sugestões inteligentes que cabem na sua rotina com modo assistivo passo a passo.',
            },
          ]}
          primaryButtonText="Cadastre-se para Usar a IA"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <FridgeIcon size={24} color="#0C0A09" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>Geladeira Inteligente</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>Encontre receitas com o que você tem na bancada</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.historyHeaderBtn}
          onPress={handleOpenHistory}
          activeOpacity={0.8}
          accessibilityLabel="Histórico de buscas"
          accessibilityRole="button"
        >
          <HistoryIcon size={20} color="#0C0A09" />
          {historyList.length > 0 && (
            <View style={styles.historyBadge}>
              <Text style={styles.historyBadgeText}>{historyList.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner do Nano */}
        <View style={styles.nanoCard}>
          <Text style={styles.nanoTitle}>O que você tem em mãos hoje?</Text>
          <Text style={styles.nanoDesc}>
            Selecione ou digite os itens da sua bancada. O Nano criará uma receita personalizada sem glúten ou alérgenos!
          </Text>
        </View>

        {/* Input Customizado + Sugestões ao Digitar */}
        <View style={styles.inputCard}>
          <Text style={styles.cardLabel}>Adicionar Ingrediente:</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Ex: Mandioquinha, Salmão, Espinafre..."
              placeholderTextColor="#9CA3AF"
              value={customInput}
              onFocus={() => setShowSuggestions(true)}
              onChangeText={(txt) => {
                setCustomInput(txt);
                setShowSuggestions(true);
              }}
              onSubmitEditing={addCustomIngredient}
            />
            <TouchableOpacity style={styles.addBtn} onPress={addCustomIngredient} activeOpacity={0.8}>
              <PlusIcon size={18} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {duplicateNotice && (
            <View style={styles.duplicateToast}>
              <Text style={styles.duplicateToastText}>{duplicateNotice}</Text>
              <TouchableOpacity onPress={() => setDuplicateNotice(null)} hitSlop={8}>
                <Text style={styles.duplicateToastClose}>✕</Text>
              </TouchableOpacity>
            </View>
          )}

          {showSuggestions && customInput.trim().length > 0 && fridgeSuggestions.length > 0 && (
            <View style={styles.autocompleteBox}>
              {fridgeSuggestions.map((sug) => (
                <View key={sug.key} style={styles.autocompleteRow}>
                  <TouchableOpacity
                    style={styles.autocompleteTouch}
                    onPress={() => addIngredientFromSuggestion(sug.name)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.autocompleteName}>{sug.name}</Text>
                    {sug.source === 'user' && (
                      <View style={styles.autocompleteSavedBadge}>
                        <Text style={styles.autocompleteSavedText}>Salvo</Text>
                      </View>
                    )}
                    <Text
                      style={[
                        styles.autocompleteHint,
                        sug.inCurrentList && styles.autocompleteHintPresent,
                      ]}
                    >
                      {sug.inCurrentList ? '✓ Já selecionado' : '+ Adicionar'}
                    </Text>
                  </TouchableOpacity>
                  {sug.source === 'user' && (
                    <TouchableOpacity
                      onPress={() => removeSavedItem(sug.key).then(setCatalog)}
                      hitSlop={6}
                      style={{ paddingHorizontal: 4 }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#78716C' }}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}

          {recentSavedFridge.length > 0 && (
            <View style={styles.recentSavedWrap}>
              <Text style={styles.recentSavedLabel}>Salvos no aparelho:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
                keyboardShouldPersistTaps="handled"
              >
                {recentSavedFridge.map((saved) => {
                  const isAdded = selectedIngredients.some(
                    (sel) => normalizeIngredientKey(sel) === saved.key
                  );
                  return (
                    <TouchableOpacity
                      key={saved.key}
                      style={[styles.recentChip, isAdded && styles.recentChipActive]}
                      onPress={() => toggleIngredient(saved.name)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.recentChipText}>
                        {isAdded ? `✓ ${saved.name}` : `+ ${saved.name}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Chips de Ingredientes Selecionados */}
        <View style={styles.selectedSection}>
          <Text style={styles.cardLabel}>
            Itens na Geladeira ({selectedIngredients.length}):
          </Text>
          {selectedIngredients.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum ingrediente selecionado ainda.</Text>
          ) : (
            <View style={styles.chipsWrap}>
              {selectedIngredients.map((item) => (
                <View key={item} style={styles.selectedChip}>
                  <Text style={styles.selectedChipText}>{item}</Text>
                  <TouchableOpacity onPress={() => toggleIngredient(item)} activeOpacity={0.7}>
                    <CloseIcon size={12} color="#0C0A09" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Sugestões Rápidas */}
        <View style={styles.suggestionsCard}>
          <Text style={styles.cardLabel}>Sugestões Rápidas da Cozinha:</Text>
          <View style={styles.chipsWrap}>
            {QUICK_INGREDIENTS.map((ing) => {
              const ingKey = normalizeIngredientKey(ing);
              const isSelected = selectedIngredients.some((i) =>
                ingKey ? normalizeIngredientKey(i) === ingKey : i.toLowerCase() === ing.toLowerCase()
              );
              return (
                <TouchableOpacity
                  key={ing}
                  style={[styles.quickChip, isSelected && styles.quickChipSelected]}
                  onPress={() => toggleIngredient(ing)}
                  activeOpacity={0.7}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {isSelected ? (
                      <CheckIcon size={11} color="#0C0A09" />
                    ) : (
                      <Text style={styles.quickChipText}>+</Text>
                    )}
                    <Text style={[styles.quickChipText, isSelected && styles.quickChipTextSelected]}>
                      {ing}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Botão Gerador de IA */}
        <TouchableOpacity
          style={[styles.generateBtn, isGenerating && styles.buttonDisabled]}
          onPress={handleGenerate}
          disabled={isGenerating}
          activeOpacity={0.85}
        >
          {isGenerating ? (
            <View style={styles.generatingRow}>
              <ActivityIndicator size="small" color="#0C0A09" />
              <Text style={styles.generateBtnText}>Nano está buscando a receita...</Text>
            </View>
          ) : (
            <>
              <FridgeIcon size={20} color="#0C0A09" />
              <Text style={styles.generateBtnText}>Buscar Receita</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Pré-visualização da Receita Gerada */}
        {generatedRecipe && (
          <View style={styles.recipeResultCard}>
            <View style={styles.resultBadge}>
              <ChefHatIcon size={14} color="#0C0A09" />
              <Text style={styles.resultBadgeText}>RECEITA SUGERIDA</Text>
            </View>

            <Text style={styles.resultTitle}>{generatedRecipe.title}</Text>
            <Text style={styles.resultDesc}>{generatedRecipe.description}</Text>

            <View style={styles.resultMetaRow}>
              <View style={styles.metaItem}>
                <ClockIcon size={12} color="#787878" />
                <Text style={styles.metaItemText}>{generatedRecipe.estimatedTimeMinutes} min</Text>
              </View>
              <View style={styles.metaItem}>
                <ChefHatIcon size={12} color="#787878" />
                <Text style={styles.metaItemText}>{formatDifficulty(generatedRecipe.difficultyLevel)}</Text>
              </View>
            </View>

            {/* Dica do Nano */}
            {generatedRecipe.nanoTip ? (
              <View style={styles.nanoTipBox}>
                <Text style={styles.nanoTipIcon}>🐥</Text>
                <Text style={styles.nanoTipText}>{generatedRecipe.nanoTip}</Text>
              </View>
            ) : null}

            {/* Ajustes aplicados anteriormente */}
            {generatedRecipe.refinements && generatedRecipe.refinements.length > 0 && (
              <View style={styles.refinementsHistoryBox}>
                <Text style={styles.refinementsTitle}>Ajustes feitos com IA:</Text>
                {generatedRecipe.refinements.map((ref, idx) => (
                  <Text key={idx} style={styles.refinementItemText}>
                    • "{ref.instruction}"
                  </Text>
                ))}
              </View>
            )}

            {/* Ingredientes da Receita */}
            {generatedRecipe.ingredients && generatedRecipe.ingredients.length > 0 && (
              <View style={styles.previewSection}>
                <Text style={styles.previewSectionTitle}>
                  Ingredientes ({generatedRecipe.ingredients.length}):
                </Text>
                <View style={styles.previewIngredientsList}>
                  {generatedRecipe.ingredients.map((ing, idx) => (
                    <View key={idx} style={styles.previewIngredientRow}>
                      <Text style={styles.previewBullet}>•</Text>
                      <Text style={styles.previewIngredientText}>
                        <Text style={styles.previewIngredientName}>{ing.name}</Text>
                        {ing.quantity ? ` — ${ing.quantity}` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Passo a Passo / Modo de Preparo */}
            {generatedRecipe.steps && generatedRecipe.steps.length > 0 && (
              <View style={styles.previewSection}>
                <Text style={styles.previewSectionTitle}>
                  Modo de Preparo ({generatedRecipe.steps.length} passos):
                </Text>
                <View style={styles.previewStepsList}>
                  {generatedRecipe.steps.map((st, idx) => (
                    <View key={idx} style={styles.previewStepRow}>
                      <View style={styles.previewStepNumberBadge}>
                        <Text style={styles.previewStepNumberText}>{st.order || idx + 1}</Text>
                      </View>
                      <Text style={styles.previewStepInstructionText}>{st.instruction}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Botão de Ver Passo a Passo Completo */}
            <TouchableOpacity
              style={styles.openRecipeBtn}
              onPress={() => onNavigateToRecipe(generatedRecipe.id)}
              activeOpacity={0.8}
            >
              <ChefHatIcon size={16} color="#0C0A09" />
              <Text style={styles.openRecipeBtnText}>Ver Passo a Passo Completo</Text>
              <ArrowRightIcon size={14} color="#0C0A09" />
            </TouchableOpacity>

            {/* SEÇÃO AJUSTAR RECEITA COM IA */}
            <View style={styles.refineSection}>
              <View style={styles.refineHeaderRow}>
                <ChefHatIcon size={16} color="#B45309" />
                <Text style={styles.refineSectionTitle}>Mudar algo? Ajuste com o Nano:</Text>
              </View>
              <Text style={styles.refineSubtitle}>
                Diga como prefere (trocar item, deixar vegetariana, rápida, sem lactose):
              </Text>

              {/* Chips Rápidos de Ajuste */}
              <View style={styles.refineChipsWrap}>
                {[
                  'Mais rápida (<15 min)',
                  'Versão Vegetariana',
                  'Mais cremosa',
                  'Menos calorias (fit)',
                  'Mais temperada',
                ].map((chip) => (
                  <TouchableOpacity
                    key={chip}
                    style={styles.refineChip}
                    onPress={() => {
                      setRefineInstruction(chip);
                      handleRefine(chip);
                    }}
                    disabled={isRefining}
                  >
                    <Text style={styles.refineChipText}>+ {chip}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.refineInputRow}>
                <TextInput
                  style={styles.refineInput}
                  placeholder="Ex: sem alho, adicionar queijo..."
                  placeholderTextColor="#9CA3AF"
                  value={refineInstruction}
                  onChangeText={setRefineInstruction}
                  editable={!isRefining}
                />
                <TouchableOpacity
                  style={[styles.refineBtn, (!refineInstruction.trim() || isRefining) && styles.buttonDisabled]}
                  onPress={() => handleRefine()}
                  disabled={!refineInstruction.trim() || isRefining}
                  activeOpacity={0.8}
                >
                  {isRefining ? (
                    <ActivityIndicator size="small" color="#0C0A09" />
                  ) : (
                    <Text style={styles.refineBtnText}>Aplicar Ajuste</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* MODAL DE HISTÓRICO DE RECEITAS IA */}
      <Modal
        visible={historyVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setHistoryVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalHeaderIcon}>
                  <HistoryIcon size={18} color="#0C0A09" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Histórico de Buscas</Text>
                  <Text style={styles.modalSubtitle}>Pratos salvos automaticamente</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setHistoryVisible(false)}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <CloseIcon size={16} color="#0C0A09" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {loadingHistory ? (
                <View style={styles.historyLoadingWrap}>
                  <ActivityIndicator size="small" color="#0C0A09" />
                  <Text style={styles.historyLoadingText}>Carregando suas receitas de IA...</Text>
                </View>
              ) : historyList.length === 0 ? (
                <View style={styles.historyEmptyWrap}>
                  <Text style={styles.historyEmptyEmoji}>🍳</Text>
                  <Text style={styles.historyEmptyTitle}>Nenhuma receita salva ainda</Text>
                  <Text style={styles.historyEmptyDesc}>
                    Crie sua primeira receita na Geladeira Inteligente para guardar aqui!
                  </Text>
                </View>
              ) : (
                historyList.map((item) => (
                  <View key={item.id} style={styles.historyItemCard}>
                    <TouchableOpacity
                      style={styles.historyItemInfo}
                      activeOpacity={0.7}
                      onPress={() => {
                        setHistoryVisible(false);
                        onNavigateToRecipe(item.id);
                      }}
                    >
                      <View style={styles.historyItemTitleRow}>
                        <Text style={styles.historyItemTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <ArrowRightIcon size={14} color="#0C0A09" />
                      </View>
                      <Text style={styles.historyItemDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                      <View style={styles.historyItemMeta}>
                        <Text style={styles.historyItemMetaText}>⏱️ {item.estimatedTimeMinutes} min</Text>
                        <Text style={styles.historyItemMetaText}>•</Text>
                        <Text style={styles.historyItemMetaText}>🥕 {item.ingredients?.length || 0} itens</Text>
                        {item.refinements && item.refinements.length > 0 && (
                          <>
                            <Text style={styles.historyItemMetaText}>•</Text>
                            <Text style={styles.historyItemRefineBadge}>
                              {item.refinements.length} {item.refinements.length === 1 ? 'ajuste' : 'ajustes'}
                            </Text>
                          </>
                        )}
                      </View>
                    </TouchableOpacity>

                    <View style={styles.historyItemActions}>
                      <TouchableOpacity
                        style={styles.historyViewRecipeBtn}
                        onPress={() => {
                          setHistoryVisible(false);
                          onNavigateToRecipe(item.id);
                        }}
                        activeOpacity={0.8}
                      >
                        <ChefHatIcon size={13} color="#0C0A09" />
                        <Text style={styles.historyViewRecipeBtnText}>Ver Passo a Passo</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.historySelectBtn}
                        onPress={() => handleSelectHistoryItem(item)}
                        activeOpacity={0.8}
                      >
                        <ChefHatIcon size={12} color="#B45309" />
                        <Text style={styles.historySelectBtnText}>Ver & Ajustar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.historyDeleteBtn}
                        onPress={() => handleDeleteHistoryItem(item.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <TrashIcon size={14} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        variant={alertConfig.variant}
        buttonText={alertConfig.buttonText || 'Entendido!'}
        secondaryButtonText={alertConfig.secondaryButtonText}
        onSecondaryPress={alertConfig.onSecondaryPress}
        onClose={() => {
          const cb = alertConfig.onConfirm;
          setAlertConfig((prev) => ({ ...prev, visible: false }));
          if (cb) cb();
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 3,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 10,
  },
  headerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0C0A09',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#787878',
    fontWeight: '500',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  nanoCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  nanoTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 4,
  },
  nanoDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    flex: 1,
    height: 42,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#0C0A09',
    backgroundColor: '#FAFAF9',
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  emptyText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  suggestionsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  quickChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickChipSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#0C0A09',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  quickChipTextSelected: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    paddingVertical: 14,
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: 4,
  },
  generateBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  generatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  recipeResultCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 8,
    marginTop: 8,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    gap: 4,
  },
  resultBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0C0A09',
  },
  resultDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  resultMetaRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItemText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  openRecipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 6,
    marginTop: 6,
  },
  openRecipeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  historyHeaderBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  historyBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#0C0A09',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FED74C',
  },
  historyBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FED74C',
  },
  nanoTipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 10,
    gap: 8,
    marginVertical: 4,
  },
  nanoTipIcon: {
    fontSize: 18,
  },
  nanoTipText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#78350F',
    lineHeight: 16,
  },
  refinementsHistoryBox: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  refinementsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  refinementItemText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
    fontStyle: 'italic',
  },
  refineSection: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#F59E0B',
    borderRadius: 14,
    padding: 12,
    gap: 8,
    marginTop: 6,
  },
  refineHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  refineSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  refineSubtitle: {
    fontSize: 11,
    color: '#787878',
  },
  refineChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  refineChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  refineChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  refineInputRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  refineInput: {
    flex: 1,
    height: 38,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 12,
    color: '#0C0A09',
    backgroundColor: '#FFFFFF',
  },
  refineBtn: {
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refineBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderColor: '#0C0A09',
    maxHeight: '80%',
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
  },
  modalSubtitle: {
    fontSize: 11,
    color: '#787878',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: 16,
  },
  historyLoadingWrap: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  historyLoadingText: {
    fontSize: 12,
    color: '#787878',
    fontWeight: '600',
  },
  historyEmptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  historyEmptyEmoji: {
    fontSize: 36,
  },
  historyEmptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  historyEmptyDesc: {
    fontSize: 12,
    color: '#787878',
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  historyItemCard: {
    backgroundColor: '#FFF9F2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    gap: 8,
  },
  historyItemInfo: {
    gap: 4,
  },
  historyItemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  historyItemDesc: {
    fontSize: 11,
    color: '#6B7280',
    lineHeight: 16,
  },
  historyItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  historyItemMetaText: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '700',
  },
  historyItemRefineBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
    backgroundColor: '#FED74C',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  historyItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  historyItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 8,
  },
  historyViewRecipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  historyViewRecipeBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  historySelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  historySelectBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  historyDeleteBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    borderRadius: 8,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
    gap: 8,
  },
  previewSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewIngredientsList: {
    gap: 6,
  },
  previewIngredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewBullet: {
    fontSize: 14,
    color: '#FED74C',
    fontWeight: '900',
  },
  previewIngredientText: {
    fontSize: 12,
    color: '#4B5563',
    flex: 1,
  },
  previewIngredientName: {
    fontWeight: '700',
    color: '#0C0A09',
  },
  previewStepsList: {
    gap: 8,
  },
  previewStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  previewStepNumberBadge: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  previewStepNumberText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0C0A09',
  },
  previewStepInstructionText: {
    fontSize: 12,
    color: '#374151',
    flex: 1,
    lineHeight: 18,
  },
  duplicateToast: {
    marginTop: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  duplicateToastText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  duplicateToastClose: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  autocompleteBox: {
    marginTop: 8,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    backgroundColor: '#FFFDF9',
    overflow: 'hidden',
  },
  autocompleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  autocompleteTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  autocompleteName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  autocompleteSavedBadge: {
    backgroundColor: '#FED74C',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  autocompleteSavedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  autocompleteHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  autocompleteHintPresent: {
    color: '#15803D',
  },
  recentSavedWrap: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 6,
  },
  recentSavedLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#78716C',
  },
  recentChip: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  recentChipActive: {
    backgroundColor: '#FED74C',
  },
  recentChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
});
