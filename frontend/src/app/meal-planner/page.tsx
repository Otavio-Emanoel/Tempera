'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Utensils } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { AlertModal } from '../../components/common/AlertModal';
import MealPlannerHeroSection from '../../components/meal-planner/MealPlannerHeroSection';
import DayPersonalizationPanel from '../../components/meal-planner/DayPersonalizationPanel';
import WeeklyDayGrid from '../../components/meal-planner/WeeklyDayGrid';
import SlotRecipePickerModal from '../../components/meal-planner/SlotRecipePickerModal';
import {
  buildAiFallbackPlan,
  countPlannedMeals,
  createFriendlyErrorAlert,
  DEFAULT_DAY_SETTINGS,
  getExportSuccessFeedback,
  INITIAL_ALERT_MODAL_STATE,
  MOCK_WEEKLY_PLAN,
  persistDaySettings,
  readSavedDaySettings,
  type AlertModalState,
  type DaySettings,
  type SlotModalState,
} from '../../components/meal-planner/mealPlannerConstants';
import { api } from '../../services/api';
import type { RecipeItem } from '../../data/mockRecipes';
import type {
  DayOfWeek,
  MealSlot,
  PlannedMeal,
  WeeklyPlan,
} from '../../types/api';

export default function MealPlannerPage() {
  const router = useRouter();

  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState('');

  const [showPersonalization, setShowPersonalization] = useState(false);
  const [daySettings, setDaySettings] = useState<DaySettings>(
    DEFAULT_DAY_SETTINGS,
  );

  const [selectedSlotModal, setSelectedSlotModal] =
    useState<SlotModalState | null>(null);
  const [isAssigningSlot, setIsAssigningSlot] = useState(false);
  const [alertModal, setAlertModal] = useState<AlertModalState>(
    INITIAL_ALERT_MODAL_STATE,
  );

  useEffect(() => {
    const saved = readSavedDaySettings();
    if (saved) setDaySettings(saved);
  }, []);

  useEffect(() => {
    persistDaySettings(daySettings);
  }, [daySettings]);

  const openFriendlyErrorModal = useCallback(
    (
      err: unknown,
      context: Parameters<typeof createFriendlyErrorAlert>[1],
      onlyAuth = false,
    ) => {
      const { isAuthError, alert } = createFriendlyErrorAlert(
        err,
        context,
        () => {
          api.auth.logout();
          router.push('/');
        },
      );
      if (onlyAuth && !isAuthError) return;
      setAlertModal(alert);
    },
    [router],
  );

  const fetchWeeklyPlan = useCallback(async () => {
    setIsLoading(true);

    try {
      const plan = await api.mealPlanner.getWeeklyPlan();
      setWeeklyPlan(plan);
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'carregar', true);
      setWeeklyPlan(MOCK_WEEKLY_PLAN);
    } finally {
      setIsLoading(false);
    }
  }, [openFriendlyErrorModal]);

  useEffect(() => {
    void fetchWeeklyPlan();
  }, [fetchWeeklyPlan]);

  const handleGenerateAiPlan = async () => {
    setIsGeneratingAi(true);

    try {
      const newPlan = await api.mealPlanner.generateAiPlan();
      setWeeklyPlan(newPlan);

      setAlertModal({
        isOpen: true,
        title: 'Cardápio gerado com sucesso!',
        message:
          'A IA do Nano selecionou receitas balanceadas e inclusivas respeitando suas restrições e preferências culinárias.',
        buttonText: 'Maravilha!',
        variant: 'success',
      });
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'gerar-ia');

      if (weeklyPlan) {
        setWeeklyPlan(buildAiFallbackPlan(weeklyPlan));
      }
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleExportToShoppingList = async () => {
    setIsExporting(true);

    try {
      const res = await api.mealPlanner.exportToShoppingList();
      const count =
        typeof res?.addedItemsCount === 'number' ? res.addedItemsCount : 0;
      const feedback = getExportSuccessFeedback(count);
      setExportSuccessMessage(feedback.banner);
      setAlertModal(feedback.alert);
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'exportar');

      setExportSuccessMessage(
        'Cardápio semanal consolidado e transferido para sua Lista de Compras!',
      );
    } finally {
      setIsExporting(false);
      window.setTimeout(() => setExportSuccessMessage(''), 4500);
    }
  };

  const handleRemoveSlot = async (day: DayOfWeek, slot: MealSlot) => {
    try {
      await api.mealPlanner.removeSlot({ dayOfWeek: day, slot });
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'remover');
    }

    setWeeklyPlan((prev) => {
      if (!prev) return null;
      return { ...prev, [day]: { ...prev[day], [slot]: null } };
    });
  };

  const requestRemoveSlot = (
    day: DayOfWeek,
    slot: MealSlot,
    recipeTitle?: string,
  ) => {
    setAlertModal({
      isOpen: true,
      title: 'Remover refeição?',
      message: `Tem certeza que deseja remover "${recipeTitle || 'esta refeição'}" do cardápio semanal?`,
      buttonText: 'Sim, remover',
      secondaryButtonText: 'Cancelar',
      variant: 'confused',
      onConfirm: () => {
        void handleRemoveSlot(day, slot);
        setAlertModal((prev) => ({ ...prev, isOpen: false }));
      },
      onSecondaryPress: () =>
        setAlertModal((prev) => ({ ...prev, isOpen: false })),
    });
  };

  const handleSelectRecipeForSlot = async (recipe: RecipeItem) => {
    if (!selectedSlotModal || isAssigningSlot) return;

    setIsAssigningSlot(true);
    const { day, slot } = selectedSlotModal;

    const planned: PlannedMeal = {
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      recipeImageUrl: recipe.imageUrl,
      estimatedTimeMinutes: parseInt(recipe.time, 10) || 20,
      isCustom: false,
    };

    try {
      await api.mealPlanner.setSlot({
        dayOfWeek: day,
        slot,
        recipeId: recipe.id,
      });
    } catch {
      // Mantém o comportamento local existente para modo offline/convidado.
    } finally {
      setWeeklyPlan((prev) => {
        if (!prev) return null;
        return { ...prev, [day]: { ...prev[day], [slot]: planned } };
      });

      setIsAssigningSlot(false);
      setSelectedSlotModal(null);
    }
  };

  const openSlotModal = useCallback((day: DayOfWeek, slot: MealSlot) => {
    setSelectedSlotModal({ day, slot });
  }, []);

  const closeSlotModal = useCallback(() => {
    setSelectedSlotModal(null);
  }, []);

  const plannedMealsCount = countPlannedMeals(weeklyPlan);

  return (
    <div className="min-h-screen bg-[#FFF9F2] pb-24 text-[#0C0A09] lg:pb-12">
      <AppHeader />
      <ApiStatusBanner />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
        <MealPlannerHeroSection
          plannedMealsCount={plannedMealsCount}
          isGeneratingAi={isGeneratingAi}
          isExporting={isExporting}
          showPersonalization={showPersonalization}
          exportSuccessMessage={exportSuccessMessage}
          onGenerateAiPlan={handleGenerateAiPlan}
          onExportToShoppingList={handleExportToShoppingList}
          onTogglePersonalization={() =>
            setShowPersonalization((value) => !value)
          }
        />

        <DayPersonalizationPanel
          isOpen={showPersonalization}
          daySettings={daySettings}
          onChangeDaySettings={setDaySettings}
        />

        <WeeklyDayGrid
          weeklyPlan={weeklyPlan}
          isLoading={isLoading}
          daySettings={daySettings}
          onRequestRemoveSlot={requestRemoveSlot}
          onOpenSlotPicker={openSlotModal}
        />

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#E7E0D8] bg-white/70 p-4 text-xs leading-5 text-[#78716C]">
          <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-[#F57820]" />
          <p>
            <strong className="text-[#44403C]">Dica:</strong> você pode
            personalizar os nomes e as cores dos dias. A aparência é salva no
            navegador; as refeições e a lista de compras continuam usando as
            integrações atuais do Tempera.
          </p>
        </div>
      </main>

      {selectedSlotModal && (
        <SlotRecipePickerModal
          selectedSlot={selectedSlotModal}
          daySettings={daySettings}
          isAssigningSlot={isAssigningSlot}
          onSelectRecipe={handleSelectRecipeForSlot}
          onClose={closeSlotModal}
        />
      )}

      <AlertModal
        isOpen={alertModal.isOpen}
        title={alertModal.title}
        message={alertModal.message}
        buttonText={alertModal.buttonText}
        secondaryButtonText={alertModal.secondaryButtonText}
        onSecondaryPress={alertModal.onSecondaryPress}
        onConfirm={alertModal.onConfirm}
        variant={alertModal.variant}
        onClose={() =>
          setAlertModal((prev) => ({ ...prev, isOpen: false }))
        }
      />
    </div>
  );
}
