import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import {
  CalendarIcon,
  SparklesIcon,
  ShoppingCartIcon,
  ClockIcon,
  TrashIcon,
  PlusIcon,
  ArrowRightIcon,
  ChefHatIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { WeeklyPlan, DayOfWeek, MealSlot } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { AlertModal } from '../../../components/common/AlertModal';
import { getFriendlyErrorMessage } from '../../../utils/friendlyError';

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

interface MealPlannerScreenProps {
  onNavigateToRecipe?: (recipeId: string) => void;
  onNavigateToShoppingList?: () => void;
}

export const MealPlannerScreen: React.FC<MealPlannerScreenProps> = ({
  onNavigateToRecipe,
  onNavigateToShoppingList,
}) => {
  const { isGuest } = useAuth();
  const insets = useSafeAreaInsets();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('monday');
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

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

  const closeModal = () => {
    const callback = modalConfig.onConfirm;
    setModalConfig((prev) => ({ ...prev, visible: false }));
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

  const handleGenerateAi = async () => {
    try {
      setIsGeneratingAi(true);
      const newPlan = await api.mealPlanner.generateAiPlan();
      setPlan(newPlan);
      showModal(
        'Cardápio Semanal Criado!',
        'A IA do Chef Nano organizou refeições equilibradas respeitando suas preferências e restrições.',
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
      const res = await api.mealPlanner.exportToShoppingList();
      showModal(
        'Lista de Compras Atualizada!',
        `${res.addedItemsCount} ingredientes do cardápio semanal foram transferidos diretamente para a sua Lista de Compras.`,
        {
          buttonText: 'Ver Lista',
          secondaryButtonText: 'Ficar Aqui',
          variant: 'success',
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

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <CalendarIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Cardápio Semanal</Text>
              <Text style={styles.headerSubtitle}>Modo Visitante (Sem Conta)</Text>
            </View>
          </View>
        </View>

        <GuestLockView
          icon={<CalendarIcon size={38} color="#EA580C" />}
          badgeText="PLANEJAMENTO SEMANAL"
          title="Cardápio Semanal Sob Medida"
          subtitle="Refeições Balanceadas & Economia de Tempo"
          description="Organize suas refeições de segunda a domingo com a ajuda da Inteligência Artificial do Tempera."
          benefits={[
            {
              title: 'Cronograma Completo dos 7 Dias',
              description: 'Planeje Café da Manhã, Almoço, Lanche e Jantar sem precisar pensar no que cozinhar a cada dia.',
            },
            {
              title: 'Geração Automática com IA',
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
    <SafeAreaView style={styles.container}>
      <AlertModal
        visible={modalConfig.visible}
        title={modalConfig.title}
        message={modalConfig.message}
        buttonText={modalConfig.buttonText}
        variant={modalConfig.variant}
        secondaryButtonText={modalConfig.secondaryButtonText}
        onSecondaryPress={modalConfig.onSecondaryPress}
        onClose={closeModal}
      />

      {/* Header Neo-Brutalist */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <CalendarIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Planejador Semanal</Text>
            <Text style={styles.headerSubtitle}>Nutrição equilibrada & Zero desperdício</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + insets.bottom }]} showsVerticalScrollIndicator={false}>
        {/* Banner IA de Ação Rápida */}
        <View style={styles.aiBanner}>
          <View style={styles.aiBannerContent}>
            <View style={styles.aiBadge}>
              <SparklesIcon size={16} color="#0C0A09" />
              <Text style={styles.aiBadgeText}>IA ASSISTIVA NANO</Text>
            </View>
            <Text style={styles.aiBannerTitle}>Organize a semana em 1 toque</Text>
            <Text style={styles.aiBannerDesc}>
              A IA seleciona receitas que combinam com suas restrições e reaproveitam ingredientes.
            </Text>
          </View>

          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[styles.aiButton, isGeneratingAi && styles.buttonDisabled]}
              onPress={handleGenerateAi}
              disabled={isGeneratingAi}
              activeOpacity={0.8}
            >
              {isGeneratingAi ? (
                <ActivityIndicator size="small" color="#0C0A09" />
              ) : (
                <>
                  <SparklesIcon size={16} color="#0C0A09" />
                  <Text style={styles.aiButtonText} numberOfLines={1} adjustsFontSizeToFit>
                    Preencher com IA
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.exportButton, isExporting && styles.buttonDisabled]}
              onPress={handleExportShopping}
              disabled={isExporting}
              activeOpacity={0.8}
            >
              {isExporting ? (
                <ActivityIndicator size="small" color="#0C0A09" />
              ) : (
                <>
                  <ShoppingCartIcon size={16} color="#0C0A09" />
                  <Text style={styles.exportButtonText} numberOfLines={1} adjustsFontSizeToFit>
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
                  style={[styles.dayCard, isSelected && styles.dayCardActive]}
                  onPress={() => setSelectedDay(day.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayShort, isSelected && styles.dayTextActive]}>{day.short}</Text>
                  <Text style={[styles.dayLabel, isSelected && styles.dayTextActive]}>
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
          <Text style={styles.daySectionTitle}>
            {DAYS_OF_WEEK.find((d) => d.id === selectedDay)?.label}
          </Text>
          <Text style={styles.daySectionBadge}>4 Refeições</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Carregando plano semanal...</Text>
          </View>
        ) : (
          <View style={styles.mealSlotsContainer}>
            {MEAL_SLOTS.map((slot) => {
              const item = currentDayPlan ? currentDayPlan[slot.id] : null;

              return (
                <View key={slot.id} style={styles.slotCard}>
                  <View style={styles.slotHeader}>
                    <View style={styles.slotTitleRow}>
                      <Text style={styles.slotTitle}>{slot.title}</Text>
                    </View>
                    <View style={styles.slotTimeBadge}>
                      <ClockIcon size={12} color="#787878" />
                      <Text style={styles.slotTimeText}>{slot.time}</Text>
                    </View>
                  </View>

                  {item ? (
                    <View style={styles.mealContent}>
                      {item.recipeImageUrl ? (
                        <Image source={{ uri: item.recipeImageUrl }} style={styles.mealImage} />
                      ) : (
                        <View style={[styles.mealImage, styles.mealPlaceholder]}>
                          <ChefHatIcon size={24} color="#0C0A09" />
                        </View>
                      )}

                      <View style={styles.mealDetails}>
                        <Text style={styles.mealTitle} numberOfLines={2}>
                          {item.recipeTitle}
                        </Text>
                        {item.estimatedTimeMinutes && (
                          <Text style={styles.mealTimeEst}>~{item.estimatedTimeMinutes} min de preparo</Text>
                        )}

                        <View style={styles.mealActionsRow}>
                          {item.recipeId && onNavigateToRecipe && (
                            <TouchableOpacity
                              style={styles.actionBtnView}
                              onPress={() => onNavigateToRecipe(item.recipeId!)}
                              activeOpacity={0.7}
                            >
                              <Text style={styles.actionBtnViewText} numberOfLines={1}>Ver Passo a Passo</Text>
                              <ArrowRightIcon size={12} color="#0C0A09" />
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            style={styles.actionBtnDelete}
                            onPress={() => handleRemoveSlot(slot.id)}
                            activeOpacity={0.7}
                          >
                            <TrashIcon size={14} color="#EF4444" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.emptySlotButton}
                      onPress={handleGenerateAi}
                      activeOpacity={0.8}
                    >
                      <View style={styles.emptyPlusCircle}>
                        <PlusIcon size={16} color="#0C0A09" />
                      </View>
                      <Text style={styles.emptySlotText}>Nenhuma receita agendada</Text>
                      <Text style={styles.emptySlotSub}>Toque para planejar com o Nano</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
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
  slotEmoji: {
    fontSize: 16,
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
});
