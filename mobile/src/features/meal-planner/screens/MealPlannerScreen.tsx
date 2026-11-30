import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import {
  CalendarIcon,
  ShoppingCartIcon,
  ClockIcon,
  TrashIcon,
  PlusIcon,
  ArrowRightIcon,
  ChefHatIcon,
  CloseIcon,
  SearchIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import type { WeeklyPlan, DayOfWeek, MealSlot, Recipe } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { AlertModal } from '../../../components/common/AlertModal';
import { getFriendlyErrorMessage } from '../../../utils/friendlyError';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

const DAYS_OF_WEEK: { id: DayOfWeek; label: string; short: string }[] = [
  { id: 'monday', label: 'Segunda-feira', short: 'SEG' },
  { id: 'tuesday', label: 'Terça-feira', short: 'TER' },
  { id: 'wednesday', label: 'Quarta-feira', short: 'QUA' },
  { id: 'thursday', label: 'Quinta-feira', short: 'QUI' },
  { id: 'friday', label: 'Sexta-feira', short: 'SEX' },
  { id: 'saturday', label: 'Sábado', short: 'SÁB' },
  { id: 'sunday', label: 'Domingo', short: 'DOM' },
];

const MEAL_SLOTS: { id: MealSlot; title: string; time: string }[] = [
  { id: 'breakfast', title: 'Café da Manhã', time: '08:00' },
  { id: 'lunch', title: 'Almoço Principal', time: '12:30' },
  { id: 'snack', title: 'Lanche da Tarde', time: '16:00' },
  { id: 'dinner', title: 'Jantar Conforto', time: '20:00' },
];

function adaptMockRecipesFallback(): Recipe[] {
  return MOCK_RECIPES.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    difficultyLevel:
      r.difficulty === 'Fácil'
        ? 'BEGINNER'
        : r.difficulty === 'Intermediário'
          ? 'INTERMEDIATE'
          : 'ADVANCED',
    estimatedTimeMinutes: parseInt(r.time, 10) || 20,
    servings: r.servings,
    tags: r.tags,
    imageUrl: r.imageUrl,
    ingredients: r.ingredients.map((ing) => ({ name: ing.item, quantity: ing.amount })),
    steps: r.steps.map((st, idx) => ({
      order: typeof st.stepNumber === 'number' && st.stepNumber >= 1 ? st.stepNumber : idx + 1,
      instruction: st.description,
      estimatedTimeMinutes: 5,
    })),
    nutrition: {
      calories: r.calories,
      carbs: r.nutrition.carbs,
      protein: r.nutrition.protein,
      fat: r.nutrition.fat,
      fiber: r.nutrition.fiber,
    },
  }));
}

interface MealPlannerScreenProps {
  onNavigateToRecipe?: (recipeId: string) => void;
  onNavigateToShoppingList?: () => void;
}

export const MealPlannerScreen: React.FC<MealPlannerScreenProps> = ({
  onNavigateToRecipe,
  onNavigateToShoppingList,
}) => {
  const { isGuest } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const insets = useSafeAreaInsets();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('monday');
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Modal de seleção de receita real do catálogo
  const [pickerSlot, setPickerSlot] = useState<MealSlot | null>(null);
  const [catalogRecipes, setCatalogRecipes] = useState<Recipe[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [pickerOfflineFallback, setPickerOfflineFallback] = useState(false);
  const [recipeSearch, setRecipeSearch] = useState('');
  const [isAssigningSlot, setIsAssigningSlot] = useState(false);

  // ESTADO DO MODAL DE FEEDBACK E ERRO NEO-BRUTALIST
  const [modalConfig, setModalConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttonText?: string;
    variant?: 'angry' | 'success' | 'info';
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'angry',
  });

  const showModal = (
    title: string,
    message: string,
    options?: {
      buttonText?: string;
      variant?: 'angry' | 'success' | 'info';
      secondaryButtonText?: string;
      onSecondaryPress?: () => void;
      onConfirm?: () => void;
    }
  ) => {
    setModalConfig({
      visible: true,
      title,
      message,
      buttonText: options?.buttonText || 'Entendi',
      variant: options?.variant || 'angry',
      secondaryButtonText: options?.secondaryButtonText,
      onSecondaryPress: options?.onSecondaryPress,
      onConfirm: options?.onConfirm,
    });
  };

  const dismissModal = () => {
    setModalConfig((prev) => ({
      ...prev,
      visible: false,
      onConfirm: undefined,
      onSecondaryPress: undefined,
    }));
  };

  const closeModal = () => {
    const callback = modalConfig.onConfirm;
    setModalConfig((prev) => ({
      ...prev,
      visible: false,
      onConfirm: undefined,
      onSecondaryPress: undefined,
    }));
    if (callback) callback();
  };

  const fetchPlan = async () => {
    try {
      setLoading(true);
      const data = await api.mealPlanner.getWeeklyPlan();
      setPlan(data);
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'carregar');
      showModal(
        friendly.title,
        friendly.message,
        {
          buttonText: 'Entendi',
          variant: 'angry',
          secondaryButtonText: !friendly.isAuthError ? 'Tentar Novamente' : undefined,
          onSecondaryPress: !friendly.isAuthError
            ? () => {
                setModalConfig((prev) => ({ ...prev, visible: false }));
                fetchPlan();
              }
            : undefined,
        }
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isGuest) {
      setLoading(false);
      return;
    }
    fetchPlan();
  }, [isGuest]);

  const openSlotPicker = async (slot: MealSlot) => {
    setPickerSlot(slot);
    setRecipeSearch('');
    setPickerOfflineFallback(false);
    setLoadingCatalog(true);
    try {
      const res = await api.recipes.list({ limit: 50 });
      setCatalogRecipes(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setCatalogRecipes(adaptMockRecipesFallback());
      setPickerOfflineFallback(true);
    } finally {
      setLoadingCatalog(false);
    }
  };

  const filteredCatalogRecipes = useMemo(() => {
    const query = recipeSearch.trim().toLowerCase();
    if (!query) return catalogRecipes;
    return catalogRecipes.filter((recipe) => {
      const ingredientsText = (recipe.ingredients || []).map((i) => i.name).join(' ');
      const tagsText = (recipe.tags || []).join(' ');
      return `${recipe.title} ${recipe.description || ''} ${recipe.estimatedTimeMinutes} ${tagsText} ${ingredientsText}`
        .toLowerCase()
        .includes(query);
    });
  }, [catalogRecipes, recipeSearch]);

  const handleSelectRecipeForSlot = async (recipe: Recipe) => {
    if (!pickerSlot || isAssigningSlot) return;
    try {
      setIsAssigningSlot(true);
      const updated = await api.mealPlanner.setSlot({
        dayOfWeek: selectedDay,
        slot: pickerSlot,
        recipeId: recipe.id,
      });
      setPlan(updated);
      setPickerSlot(null);
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'geral');
      showModal(friendly.title, friendly.message, {
        buttonText: friendly.buttonText,
        variant: 'angry',
      });
    } finally {
      setIsAssigningSlot(false);
    }
  };

  const handleGenerateAi = async () => {
    try {
      setIsGeneratingAi(true);
      const newPlan = await api.mealPlanner.generateAiPlan();
      setPlan(newPlan);
      showModal(
        'Cardápio Semanal Criado!',
        'Organizamos refeições equilibradas respeitando suas preferências e restrições.',
        {
          buttonText: 'Maravilha!',
          variant: 'success',
        }
      );
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'gerar-ia');
      showModal(
        friendly.title,
        friendly.message,
        {
          buttonText: friendly.buttonText,
          variant: 'angry',
        }
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleExportShopping = async () => {
    try {
      setIsExporting(true);
      const res = (await api.mealPlanner.exportToShoppingList()) as {
        addedItemsCount: number;
        recipesCount?: number;
      };
      const addedCount = typeof res?.addedItemsCount === 'number' ? res.addedItemsCount : 0;
      const recipesCount = typeof res?.recipesCount === 'number' ? res.recipesCount : undefined;

      if (recipesCount === 0) {
        showModal(
          'Nenhuma receita do catálogo planejada',
          'Adicione pelo menos uma receita do catálogo aos horários da semana antes de exportar para a Lista de Compras.',
          {
            buttonText: 'Entendi',
            variant: 'info',
          }
        );
        return;
      }

      if (addedCount === 0) {
        showModal(
          'Lista já atualizada',
          'Todos os ingredientes das receitas planejadas já estão na sua Lista de Compras ou não há novos itens para adicionar.',
          {
            buttonText: 'Ver Lista',
            secondaryButtonText: 'Ficar Aqui',
            variant: 'info',
            onSecondaryPress: dismissModal,
            onConfirm: () => {
              if (onNavigateToShoppingList) onNavigateToShoppingList();
            },
          }
        );
        return;
      }

      showModal(
        'Lista de Compras Atualizada!',
        `${addedCount} ${addedCount === 1 ? 'ingrediente do cardápio semanal foi transferido' : 'ingredientes do cardápio semanal foram transferidos'} diretamente para a sua Lista de Compras.`,
        {
          buttonText: 'Ver Lista',
          secondaryButtonText: 'Ficar Aqui',
          variant: 'success',
          onSecondaryPress: dismissModal,
          onConfirm: () => {
            if (onNavigateToShoppingList) onNavigateToShoppingList();
          },
        }
      );
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'exportar');
      showModal(
        friendly.title,
        friendly.message,
        {
          buttonText: friendly.buttonText,
          variant: 'angry',
        }
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleRemoveSlot = async (slot: MealSlot) => {
    try {
      const updated = await api.mealPlanner.removeSlot({ dayOfWeek: selectedDay, slot });
      setPlan(updated);
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'remover');
      showModal(
        friendly.title,
        friendly.message,
        {
          buttonText: friendly.buttonText,
          variant: 'angry',
        }
      );
    }
  };

  const currentDayPlan = plan ? plan[selectedDay] : null;
  const activePickerSlotMeta = MEAL_SLOTS.find((s) => s.id === pickerSlot);
  const activeDayLabel = DAYS_OF_WEEK.find((d) => d.id === selectedDay)?.label;

  if (isGuest) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: a11yColors.background }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
          ]}
        >
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <CalendarIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]}>
                Cardápio Semanal
              </Text>
              <Text style={[styles.headerSubtitle, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
                Modo Visitante (Sem Conta)
              </Text>
            </View>
          </View>
        </View>

        <GuestLockView
          icon={<CalendarIcon size={38} color="#EA580C" />}
          badgeText="PLANEJAMENTO SEMANAL"
          title="Cardápio Semanal Sob Medida"
          subtitle="Refeições Balanceadas & Economia de Tempo"
          description="Organize suas refeições de segunda a domingo com receitas do catálogo Tempera."
          benefits={[
            {
              title: 'Cronograma Completo dos 7 Dias',
              description: 'Planeje Café da Manhã, Almoço, Lanche e Jantar sem precisar pensar no que cozinhar a cada dia.',
            },
            {
              title: 'Sugestão Automática Inteligente',
              description: 'Sugestões balanceadas e diversificadas que respeitam suas restrições e preferências culinárias.',
            },
            {
              title: 'Exportação Direta para as Compras',
              description: 'Transfira todos os ingredientes do cardápio semanal para a lista de compras em 1 toque.',
            },
          ]}
          primaryButtonText="Desbloquear Cardápio Completo"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView testID="meal-planner-screen" style={[styles.container, { backgroundColor: a11yColors.background }]}>
      <AlertModal
        visible={modalConfig.visible}
        title={modalConfig.title}
        message={modalConfig.message}
        buttonText={modalConfig.buttonText}
        variant={modalConfig.variant}
        secondaryButtonText={modalConfig.secondaryButtonText}
        onSecondaryPress={modalConfig.onSecondaryPress}
        onDismiss={dismissModal}
        onClose={closeModal}
      />

      {/* Header Neo-Brutalist */}
      <View
        style={[
          styles.header,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <CalendarIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]}>
              Planejador Semanal
            </Text>
            <Text style={[styles.headerSubtitle, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
              Nutrição equilibrada & Zero desperdício
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + insets.bottom }]} showsVerticalScrollIndicator={false}>
        {/* Banner de Ação Rápida */}
        <View
          style={[
            styles.aiBanner,
            highContrastMode && { backgroundColor: '#16161B', borderColor: '#FED74C' },
          ]}
        >
          <View style={styles.aiBannerContent}>
            <View
              style={[
                styles.aiBadge,
                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
              ]}
            >
              <ChefHatIcon size={16} color="#0C0A09" />
              <Text style={styles.aiBadgeText}>PLANEJAMENTO RÁPIDO</Text>
            </View>
            <Text style={[styles.aiBannerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(18) }]}>
              Organize a semana em 1 toque
            </Text>
            <Text style={[styles.aiBannerDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]}>
              Escolha receitas do catálogo para cada horário ou gere uma sugestão completa com base nas suas restrições.
            </Text>
          </View>

          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[
                styles.aiButton,
                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                isGeneratingAi && styles.buttonDisabled,
              ]}
              onPress={handleGenerateAi}
              disabled={isGeneratingAi}
              activeOpacity={0.8}
            >
              {isGeneratingAi ? (
                <ActivityIndicator size="small" color="#0C0A09" />
              ) : (
                <>
                  <CalendarIcon size={16} color="#0C0A09" />
                  <Text style={styles.aiButtonText} numberOfLines={1} adjustsFontSizeToFit>
                    Sugerir Cardápio
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              testID="meal-planner-export-btn"
              style={[
                styles.exportButton,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                isExporting && styles.buttonDisabled,
              ]}
              onPress={handleExportShopping}
              disabled={isExporting}
              activeOpacity={0.8}
            >
              {isExporting ? (
                <ActivityIndicator size="small" color={a11yColors.textPrimary} />
              ) : (
                <>
                  <ShoppingCartIcon size={16} color={a11yColors.textPrimary} />
                  <Text style={[styles.exportButtonText, { color: a11yColors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                    Exportar Compras
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Carrossel Horizontal dos Dias da Semana */}
        <View style={styles.daysContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysScroll}>
            {DAYS_OF_WEEK.map((day) => {
              const isSelected = selectedDay === day.id;
              return (
                <TouchableOpacity
                  key={day.id}
                  style={[
                    styles.dayCard,
                    highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                    isSelected && styles.dayCardActive,
                    highContrastMode && isSelected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                  ]}
                  onPress={() => setSelectedDay(day.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dayShort,
                      highContrastMode && { color: a11yColors.textPrimary },
                      isSelected && styles.dayTextActive,
                      highContrastMode && isSelected && { color: '#09090B' },
                    ]}
                  >
                    {day.short}
                  </Text>
                  <Text
                    style={[
                      styles.dayLabel,
                      highContrastMode && { color: a11yColors.textSecondary },
                      isSelected && styles.dayTextActive,
                      highContrastMode && isSelected && { color: '#09090B' },
                    ]}
                  >
                    {day.id === 'saturday' || day.id === 'sunday' ? 'Fim de sem.' : 'Dia'}
                  </Text>
                  {isSelected && <View style={styles.dayActiveDot} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Lista de Refeições do Dia Selecionado */}
        <View style={styles.daySectionHeader}>
          <Text style={[styles.daySectionTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(18) }]}>
            {activeDayLabel}
          </Text>
          <Text style={[styles.daySectionBadge, highContrastMode && { color: '#09090B' }]}>4 Refeições</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: a11yColors.textSecondary }]}>Carregando plano semanal...</Text>
          </View>
        ) : (
          <View style={styles.mealSlotsContainer}>
            {MEAL_SLOTS.map((slot) => {
              const item = currentDayPlan ? currentDayPlan[slot.id] : null;
              const mealImageUri = resolveMediaUrl(item?.recipeImageUrl);

              return (
                <View
                  key={slot.id}
                  style={[
                    styles.slotCard,
                    { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                  ]}
                >
                  <View style={styles.slotHeader}>
                    <View style={styles.slotTitleRow}>
                      <Text style={[styles.slotTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(15) }]}>
                        {slot.title}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.slotTimeBadge,
                        highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46', borderWidth: 1 },
                      ]}
                    >
                      <ClockIcon size={12} color={a11yColors.textSecondary} />
                      <Text style={[styles.slotTimeText, { color: a11yColors.textSecondary }]}>{slot.time}</Text>
                    </View>
                  </View>

                  {item ? (
                    <View style={styles.mealContent}>
                      {mealImageUri ? (
                        <Image source={{ uri: mealImageUri }} style={styles.mealImage} />
                      ) : (
                        <View style={[styles.mealImage, styles.mealPlaceholder, highContrastMode && { backgroundColor: a11yColors.surfaceMuted }]}>
                          <ChefHatIcon size={24} color={a11yColors.textPrimary} />
                        </View>
                      )}

                      <View style={styles.mealDetails}>
                        <Text style={[styles.mealTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]} numberOfLines={2}>
                          {item.recipeTitle}
                        </Text>
                        {item.estimatedTimeMinutes && (
                          <Text style={[styles.mealTimeEst, { color: a11yColors.textSecondary }]}>
                            ~{item.estimatedTimeMinutes} min de preparo
                          </Text>
                        )}

                        <View style={styles.mealActionsRow}>
                          {item.recipeId && onNavigateToRecipe && (
                            <TouchableOpacity
                              style={[
                                styles.actionBtnView,
                                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                              ]}
                              onPress={() => onNavigateToRecipe(item.recipeId!)}
                              activeOpacity={0.7}
                            >
                              <Text style={styles.actionBtnViewText} numberOfLines={1}>Ver Passo a Passo</Text>
                              <ArrowRightIcon size={12} color="#0C0A09" />
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            style={[
                              styles.actionBtnDelete,
                              highContrastMode && { backgroundColor: '#2A1215', borderColor: '#F87171' },
                            ]}
                            onPress={() => handleRemoveSlot(slot.id)}
                            activeOpacity={0.7}
                          >
                            <TrashIcon size={14} color={highContrastMode ? '#FCA5A5' : '#EF4444'} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      testID={`meal-planner-slot-add-${slot.id}`}
                      style={[
                        styles.emptySlotButton,
                        highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#52525B' },
                      ]}
                      onPress={() => openSlotPicker(slot.id)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.emptyPlusCircle}>
                        <PlusIcon size={16} color="#0C0A09" />
                      </View>
                      <Text style={[styles.emptySlotText, { color: a11yColors.textPrimary }]}>Adicionar receita</Text>
                      <Text style={[styles.emptySlotSub, { color: a11yColors.textSecondary }]}>
                        Toque para escolher uma receita do catálogo
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Selecionar Receita Real para o Slot */}
      <Modal
        visible={Boolean(pickerSlot)}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerSlot(null)}
      >
        <View testID="meal-planner-picker-modal" style={styles.pickerOverlay}>
          <View
            style={[
              styles.pickerContainer,
              highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={styles.pickerHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerTitle, { color: a11yColors.textPrimary }]}>Escolher Receita</Text>
                <Text style={[styles.pickerSubtitle, { color: a11yColors.textSecondary }]}>
                  {activeDayLabel} • {activePickerSlotMeta?.title}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.pickerCloseBtn,
                  highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                ]}
                onPress={() => setPickerSlot(null)}
                hitSlop={8}
              >
                <CloseIcon size={16} color={a11yColors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.pickerSearchRow,
                highContrastMode && { backgroundColor: a11yColors.background, borderColor: a11yColors.border },
              ]}
            >
              <SearchIcon size={16} color={a11yColors.textSecondary} />
              <TextInput
                style={[styles.pickerSearchInput, { color: a11yColors.textPrimary }]}
                value={recipeSearch}
                onChangeText={setRecipeSearch}
                placeholder="Pesquisar por nome, ingrediente ou tag..."
                placeholderTextColor="#9CA3AF"
              />
              {recipeSearch.length > 0 && (
                <TouchableOpacity onPress={() => setRecipeSearch('')} hitSlop={8}>
                  <CloseIcon size={14} color={a11yColors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {pickerOfflineFallback && (
              <View style={styles.pickerOfflineBanner}>
                <Text style={styles.pickerOfflineText}>
                  Modo offline: exibindo receitas locais
                </Text>
              </View>
            )}

            <ScrollView style={styles.pickerList} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
              {loadingCatalog ? (
                <View style={styles.pickerLoadingBox}>
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                  <Text style={styles.loadingText}>Carregando receitas do catálogo...</Text>
                </View>
              ) : filteredCatalogRecipes.length === 0 ? (
                <View style={styles.pickerEmptyBox}>
                  <Text style={styles.emptySlotText}>Nenhuma receita encontrada</Text>
                  <Text style={styles.emptySlotSub}>Tente outro termo na pesquisa.</Text>
                </View>
              ) : (
                filteredCatalogRecipes.map((recipe) => {
                  const thumb = resolveMediaUrl(recipe.imageUrl);
                  return (
                    <TouchableOpacity
                      key={recipe.id}
                      testID="meal-planner-picker-item"
                      style={[
                        styles.pickerRecipeCard,
                        highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                        isAssigningSlot && styles.buttonDisabled,
                      ]}
                      onPress={() => handleSelectRecipeForSlot(recipe)}
                      disabled={isAssigningSlot}
                      activeOpacity={0.8}
                    >
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={styles.pickerThumb} />
                      ) : (
                        <View style={[styles.pickerThumb, styles.mealPlaceholder, highContrastMode && { backgroundColor: a11yColors.surface }]}>
                          <ChefHatIcon size={22} color={a11yColors.textPrimary} />
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={[styles.pickerRecipeTitle, { color: a11yColors.textPrimary }]} numberOfLines={2}>
                          {recipe.title}
                        </Text>
                        <Text style={[styles.pickerRecipeMeta, { color: a11yColors.textSecondary }]}>
                          {recipe.estimatedTimeMinutes || 20} min
                          {recipe.nutrition?.calories ? ` • ${recipe.nutrition.calories}` : ''}
                        </Text>
                        <Text style={[styles.pickerRecipeAction, highContrastMode && { color: '#FED74C' }]}>
                          {isAssigningSlot ? 'Adicionando...' : 'Adicionar ao cardápio →'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    paddingBottom: 110,
  },
  aiBanner: {
    backgroundColor: '#FFFDF9',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: 20,
  },
  aiBannerContent: {
    marginBottom: 12,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
    marginBottom: 8,
  },
  aiBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  aiBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 4,
  },
  aiBannerDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  aiButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  aiButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  exportButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  exportButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  daysContainer: {
    marginBottom: 16,
  },
  daysScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  dayCard: {
    width: 68,
    height: 72,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  dayCardActive: {
    backgroundColor: '#F57820',
    transform: [{ translateY: -2 }],
    shadowOffset: { width: 3, height: 3 },
  },
  dayShort: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  dayLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#787878',
    marginTop: 2,
  },
  dayTextActive: {
    color: '#FFFFFF',
  },
  dayActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FED74C',
    position: 'absolute',
    bottom: 6,
  },
  daySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  daySectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0C0A09',
  },
  daySectionBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0C0A09',
    backgroundColor: '#FED74C',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#787878',
  },
  mealSlotsContainer: {
    gap: 12,
  },
  slotCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  slotTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  slotTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  slotTimeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#787878',
  },
  mealContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mealImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
  },
  mealPlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealDetails: {
    flex: 1,
    gap: 4,
  },
  mealTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0C0A09',
  },
  mealTimeEst: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  mealActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  actionBtnView: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 4,
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  actionBtnViewText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  actionBtnDelete: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  emptySlotButton: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAF9',
  },
  emptyPlusCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptySlotText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0C0A09',
  },
  emptySlotSub: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.55)',
    justifyContent: 'flex-end',
  },
  pickerContainer: {
    backgroundColor: '#FFF9F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderColor: '#0C0A09',
    maxHeight: '85%',
    minHeight: '55%',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0C0A09',
  },
  pickerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#78716C',
    marginTop: 2,
  },
  pickerCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFF9F2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 14,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0C0A09',
  },
  pickerOfflineBanner: {
    marginHorizontal: 14,
    marginBottom: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pickerOfflineText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  pickerList: {
    paddingHorizontal: 14,
  },
  pickerLoadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  pickerEmptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 4,
  },
  pickerRecipeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 10,
  },
  pickerThumb: {
    width: 68,
    height: 68,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
  },
  pickerRecipeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  pickerRecipeMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#78716C',
  },
  pickerRecipeAction: {
    fontSize: 11,
    fontWeight: '900',
    color: '#D8620D',
  },
});
