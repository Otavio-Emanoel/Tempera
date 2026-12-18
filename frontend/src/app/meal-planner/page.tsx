'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Info, Utensils, X } from 'lucide-react';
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
  EMPTY_WEEKLY_PLAN,
  getExportSuccessFeedback,
  INITIAL_ALERT_MODAL_STATE,
  persistDaySettings,
  readSavedDaySettings,
  type AlertModalState,
  type DaySettings,
  type SlotModalState,
} from '../../components/meal-planner/mealPlannerConstants';
import { api } from '../../services/api';
import { ensureAuthenticatedSession } from '../../services/authSession';
import { useSessionGate } from '../../hooks/useSessionGate';
import { getFriendlyErrorMessage } from '../../utils/friendlyError';
import type {
  DayOfWeek,
  MealSlot,
  PlannedMeal,
  Recipe,
  WeeklyPlan,
} from '../../types/api';

export default function MealPlannerPage() {
  const router = useRouter();
  const gate = useSessionGate('guest-or-auth');

  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState('');
  const [exportErrorMessage, setExportErrorMessage] = useState('');
  const [exportInfoMessage, setExportInfoMessage] = useState('');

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
          router.push('/login');
        },
      );
      if (onlyAuth && !isAuthError) return;
      setAlertModal(alert);
    },
    [router],
  );

  const fetchWeeklyPlan = useCallback(async () => {
    setIsLoading(true);

    const sessionUser = await ensureAuthenticatedSession();
    setIsAuthenticated(Boolean(sessionUser));
    if (!sessionUser) {
      setWeeklyPlan(EMPTY_WEEKLY_PLAN);
      setIsLoading(false);
      return;
    }

    try {
      const plan = await api.mealPlanner.getWeeklyPlan();
      setWeeklyPlan(plan);
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'carregar', true);
      setWeeklyPlan(EMPTY_WEEKLY_PLAN);
    } finally {
      setIsLoading(false);
    }
  }, [openFriendlyErrorModal]);

  useEffect(() => {
    if (gate.status !== 'authenticated' && gate.status !== 'guest') return;
    void fetchWeeklyPlan();
  }, [fetchWeeklyPlan, gate.status]);

  const handleGenerateAiPlan = async () => {
    setIsGeneratingAi(true);

    try {
      const newPlan = await api.mealPlanner.generateAiPlan();
      setWeeklyPlan(newPlan);

      setAlertModal({
        isOpen: true,
        title: 'Cardápio gerado com sucesso!',
        message:
          'O Tempera selecionou receitas balanceadas e inclusivas respeitando suas restrições e preferências culinárias.',
        buttonText: 'Maravilha!',
        variant: 'success',
      });
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'gerar-ia');

      const sessionUser = await ensureAuthenticatedSession();
      if (!sessionUser && weeklyPlan) {
        setWeeklyPlan(buildAiFallbackPlan(weeklyPlan));
      }
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleExportToShoppingList = async () => {
    setExportSuccessMessage('');
    setExportErrorMessage('');
    setExportInfoMessage('');

    const sessionUser = await ensureAuthenticatedSession();
    setIsAuthenticated(Boolean(sessionUser));
    if (!sessionUser) {
      const loginPrompt =
        'Faça login em sua conta para exportar os ingredientes do cardápio semanal para sua Lista de Compras.';
      setExportErrorMessage(loginPrompt);
      setAlertModal({
        isOpen: true,
        title: 'Entre na sua conta',
        message: loginPrompt,
        buttonText: 'Fazer Login',
        secondaryButtonText: 'Agora não',
        variant: 'info',
        onConfirm: () => router.push('/login'),
        onSecondaryPress: () =>
          setAlertModal((prev) => ({ ...prev, isOpen: false })),
      });
      return;
    }

    setIsExporting(true);

    try {
      const res = await api.mealPlanner.exportToShoppingList();
      const count =
        typeof res?.addedItemsCount === 'number' ? res.addedItemsCount : 0;
      const recipesCount =
        typeof res?.recipesCount === 'number' ? res.recipesCount : 0;

      if (recipesCount === 0) {
        const noRecipesMsg =
          'Nenhuma receita do catálogo foi encontrada no seu cardápio semanal. Adicione receitas do catálogo nos horários antes de exportar.';
        setExportInfoMessage(noRecipesMsg);
        setAlertModal({
          isOpen: true,
          title: 'Nenhuma receita do catálogo planejada',
          message: noRecipesMsg,
          buttonText: 'Entendido',
          variant: 'info',
        });
        return;
      }

      if (count === 0) {
        const feedback = getExportSuccessFeedback(0);
        setExportInfoMessage(feedback.banner);
        setAlertModal(feedback.alert);
        return;
      }

      try {
        const summary = await api.shoppingList.getSummary();
        const pendingCount = (summary.items || []).filter((item) => !item.checked).length;
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('tempera_unread_notifications', String(pendingCount));
          window.dispatchEvent(new CustomEvent('notifications-updated', { detail: pendingCount }));
        }
      } catch {
        // Ignora falha silenciosa na atualização do badge do cabeçalho
      }

      const feedback = getExportSuccessFeedback(count);
      setExportSuccessMessage(feedback.banner);
      setAlertModal(feedback.alert);
    } catch (err: unknown) {
      const friendly = getFriendlyErrorMessage(err, 'exportar');
      setExportSuccessMessage('');
      setExportErrorMessage(friendly.message);
      openFriendlyErrorModal(err, 'exportar');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRemoveSlot = async (day: DayOfWeek, slot: MealSlot) => {
    const sessionUser = await ensureAuthenticatedSession();
    setIsAuthenticated(Boolean(sessionUser));
    if (!sessionUser) {
      setWeeklyPlan((prev) => {
        if (!prev) return null;
        return { ...prev, [day]: { ...prev[day], [slot]: null } };
      });
      return;
    }

    try {
      const updatedPlan = await api.mealPlanner.removeSlot({ dayOfWeek: day, slot });
      setWeeklyPlan(updatedPlan);
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'remover');
    }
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

  const handleSelectRecipeForSlot = async (recipe: Recipe) => {
    if (!selectedSlotModal || isAssigningSlot) return;

    setIsAssigningSlot(true);
    const { day, slot } = selectedSlotModal;

    const planned: PlannedMeal = {
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      recipeImageUrl: recipe.imageUrl || null,
      estimatedTimeMinutes: recipe.estimatedTimeMinutes || 20,
      isCustom: false,
    };

    const sessionUser = await ensureAuthenticatedSession();
    setIsAuthenticated(Boolean(sessionUser));
    if (!sessionUser) {
      setWeeklyPlan((prev) => {
        if (!prev) return null;
        return { ...prev, [day]: { ...prev[day], [slot]: planned } };
      });
      setIsAssigningSlot(false);
      setSelectedSlotModal(null);
      return;
    }

    try {
      const updatedPlan = await api.mealPlanner.setSlot({
        dayOfWeek: day,
        slot,
        recipeId: recipe.id,
      });
      setWeeklyPlan(updatedPlan);
      setSelectedSlotModal(null);
    } catch (err: unknown) {
      openFriendlyErrorModal(err, 'geral');
    } finally {
      setIsAssigningSlot(false);
    }
  };

  const openSlotModal = useCallback((day: DayOfWeek, slot: MealSlot) => {
    setSelectedSlotModal({ day, slot });
  }, []);

  const closeSlotModal = useCallback(() => {
    setSelectedSlotModal(null);
  }, []);

  const plannedMealsCount = countPlannedMeals(weeklyPlan);

  if (gate.status === 'checking' || gate.status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin" />
      </div>
    );
  }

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

        {exportErrorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-3 rounded-2xl border-2 border-[#DC2626] bg-[#FEE2E2] p-4 text-sm font-bold text-[#991B1B]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p>{exportErrorMessage}</p>
                {!isAuthenticated && (
                  <Link
                    href="/login"
                    className="mt-1 inline-block text-xs font-black underline underline-offset-4 text-[#0C0A09]"
                  >
                    Ir para login →
                  </Link>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setExportErrorMessage('')}
              aria-label="Fechar erro de exportação"
              className="rounded-lg p-1 text-[#991B1B] hover:bg-white/50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {exportInfoMessage && (
          <div
            role="status"
            className="mb-5 flex items-start justify-between gap-3 rounded-2xl border-2 border-[#0C0A09] bg-[#FEF08A] p-4 text-sm font-bold text-[#0C0A09]"
          >
            <span className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              {exportInfoMessage}
            </span>
            <button
              type="button"
              onClick={() => setExportInfoMessage('')}
              aria-label="Fechar aviso"
              className="rounded-lg p-1 hover:bg-white/50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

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
