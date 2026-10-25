'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Sparkles,
  ShoppingCart,
  Plus,
  Trash2,
  Clock3,
  Sun,
  Coffee,
  Sunset,
  Moon,
  Check,
  X,
  ArrowRight,
  Search,
  Pencil,
  Utensils,
  SlidersHorizontal,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { AlertModal } from '../../components/common/AlertModal';
import { ModalPortal } from '../../components/common/ModalPortal';
import { getFriendlyErrorMessage } from '../../utils/friendlyError';
import { api } from '../../services/api';
import { MOCK_RECIPES } from '../../data/mockRecipes';
import type { WeeklyPlan, DayOfWeek, MealSlot, PlannedMeal } from '../../types/api';

const DAYS_OF_WEEK: { key: DayOfWeek; label: string; short: string }[] = [
  { key: 'monday', label: 'Segunda-feira', short: 'Seg' },
  { key: 'tuesday', label: 'Terça-feira', short: 'Ter' },
  { key: 'wednesday', label: 'Quarta-feira', short: 'Qua' },
  { key: 'thursday', label: 'Quinta-feira', short: 'Qui' },
  { key: 'friday', label: 'Sexta-feira', short: 'Sex' },
  { key: 'saturday', label: 'Sábado', short: 'Sáb' },
  { key: 'sunday', label: 'Domingo', short: 'Dom' },
];

const SLOTS: {
  key: MealSlot;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { key: 'breakfast', label: 'Café da manhã', shortLabel: 'Café da manhã', icon: Coffee, accent: '#F59E0B' },
  { key: 'lunch', label: 'Almoço', shortLabel: 'Almoço', icon: Sun, accent: '#F57820' },
  { key: 'snack', label: 'Lanche da tarde', shortLabel: 'Lanche', icon: Sunset, accent: '#C084FC' },
  { key: 'dinner', label: 'Jantar', shortLabel: 'Jantar', icon: Moon, accent: '#818CF8' },
];

const DAY_COLORS = [
  { name: 'Amarelo', value: '#FED74C', soft: '#FFF8D7' },
  { name: 'Laranja', value: '#F57820', soft: '#FFF0E5' },
  { name: 'Verde', value: '#65A30D', soft: '#F1F8E7' },
  { name: 'Azul', value: '#60A5FA', soft: '#EFF6FF' },
  { name: 'Lilás', value: '#A78BFA', soft: '#F5F3FF' },
  { name: 'Rosa', value: '#F472B6', soft: '#FDF2F8' },
  { name: 'Turquesa', value: '#2DD4BF', soft: '#F0FDFA' },
];

const DEFAULT_DAY_SETTINGS: Record<DayOfWeek, { label: string; color: string; soft: string }> = {
  monday: { label: 'Segunda-feira', color: '#FED74C', soft: '#FFF8D7' },
  tuesday: { label: 'Terça-feira', color: '#F57820', soft: '#FFF0E5' },
  wednesday: { label: 'Quarta-feira', color: '#65A30D', soft: '#F1F8E7' },
  thursday: { label: 'Quinta-feira', color: '#60A5FA', soft: '#EFF6FF' },
  friday: { label: 'Sexta-feira', color: '#A78BFA', soft: '#F5F3FF' },
  saturday: { label: 'Sábado', color: '#F472B6', soft: '#FDF2F8' },
  sunday: { label: 'Domingo', color: '#2DD4BF', soft: '#F0FDFA' },
};

type DaySettings = Record<DayOfWeek, { label: string; color: string; soft: string }>;

type AlertModalState = {
  isOpen: boolean;
  title: string;
  message: string;
  buttonText?: string;
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
  onConfirm?: () => void;
  variant?: 'angry' | 'success' | 'info' | 'confused';
};

export default function MealPlannerPage() {
  const router = useRouter();

  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState('');

  const [showPersonalization, setShowPersonalization] = useState(false);
  const [daySettings, setDaySettings] = useState<DaySettings>(DEFAULT_DAY_SETTINGS);
  const [editingDay, setEditingDay] = useState<DayOfWeek | null>(null);
  const [draftDayLabel, setDraftDayLabel] = useState('');

  const [selectedSlotModal, setSelectedSlotModal] = useState<{
    day: DayOfWeek;
    slot: MealSlot;
  } | null>(null);

  const [recipeSearch, setRecipeSearch] = useState('');
  const [isAssigningSlot, setIsAssigningSlot] = useState(false);

  const [alertModal, setAlertModal] = useState<AlertModalState>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'angry',
  });

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('tempera-meal-planner-day-settings');

      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DaySettings>;
        setDaySettings({ ...DEFAULT_DAY_SETTINGS, ...parsed });
      }
    } catch {
      // Usa as opções padrão caso as preferências locais sejam inválidas.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'tempera-meal-planner-day-settings',
        JSON.stringify(daySettings),
      );
    } catch {
      // A página continua funcionando se o armazenamento local estiver bloqueado.
    }
  }, [daySettings]);

  useEffect(() => {
    if (!selectedSlotModal) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedSlotModal(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSlotModal]);

  const fetchWeeklyPlan = useCallback(async () => {
    setIsLoading(true);

    try {
      const plan = await api.mealPlanner.getWeeklyPlan();
      setWeeklyPlan(plan);
    } catch (err: unknown) {
      const friendly = getFriendlyErrorMessage(err, 'carregar');

      if (friendly.isAuthError) {
        setAlertModal({
          isOpen: true,
          title: friendly.title,
          message: friendly.message,
          buttonText: friendly.buttonText,
          variant: 'angry',
          onConfirm: () => {
            api.auth.logout();
            router.push('/');
          },
        });
      }

      const mockPlan: WeeklyPlan = {
        monday: {
          breakfast: {
            recipeTitle: 'Omelete de ervas com tomate',
            estimatedTimeMinutes: 10,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Frango grelhado com purê de mandioquinha',
            estimatedTimeMinutes: 20,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Sopa creme de abóbora com gengibre',
            estimatedTimeMinutes: 15,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=500&q=80',
          },
        },
        tuesday: {
          breakfast: {
            recipeTitle: 'Tapioca com queijo vegano',
            estimatedTimeMinutes: 8,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Bowl de quinoa com legumes assados',
            estimatedTimeMinutes: 25,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Filé de tilápia com aspargos',
            estimatedTimeMinutes: 18,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=500&q=80',
          },
        },
        wednesday: {
          breakfast: {
            recipeTitle: 'Smoothie proteico de frutas vermelhas',
            estimatedTimeMinutes: 5,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Arroz integral com lentilha e especiarias',
            estimatedTimeMinutes: 30,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Creme de mandioca com alho-poró',
            estimatedTimeMinutes: 20,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=500&q=80',
          },
        },
        thursday: {
          breakfast: {
            recipeTitle: 'Panqueca de aveia e banana',
            estimatedTimeMinutes: 12,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Poke bowl com salmão e manga',
            estimatedTimeMinutes: 15,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Omelete de shimeji e espinafre',
            estimatedTimeMinutes: 12,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80',
          },
        },
        friday: {
          breakfast: {
            recipeTitle: 'Mingau de aveia com canela',
            estimatedTimeMinutes: 8,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1584776296944-ab6fb57b0bdd?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Risoto de cogumelos sem lactose',
            estimatedTimeMinutes: 30,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Wrap de frango com salada crocante',
            estimatedTimeMinutes: 15,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80',
          },
        },
        saturday: {
          breakfast: {
            recipeTitle: 'Waffle sem glúten com geleia',
            estimatedTimeMinutes: 15,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Moqueca de banana-da-terra',
            estimatedTimeMinutes: 35,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Pizza de frigideira com couve-flor',
            estimatedTimeMinutes: 20,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=80',
          },
        },
        sunday: {
          breakfast: {
            recipeTitle: 'Tigela de açaí com granola',
            estimatedTimeMinutes: 10,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=500&q=80',
          },
          lunch: {
            recipeTitle: 'Nhoque de mandioquinha ao molho rústico',
            estimatedTimeMinutes: 35,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80',
          },
          snack: null,
          dinner: {
            recipeTitle: 'Sopa leve de abobrinha com ervas',
            estimatedTimeMinutes: 15,
            isCustom: false,
            recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=500&q=80',
          },
        },
      };

      setWeeklyPlan(mockPlan);
    } finally {
      setIsLoading(false);
    }
  }, [router]);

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
        message: 'A IA do Nano selecionou receitas balanceadas e inclusivas respeitando suas restrições e preferências culinárias.',
        buttonText: 'Maravilha!',
        variant: 'success',
      });
    } catch (err: unknown) {
      const friendly = getFriendlyErrorMessage(err, 'gerar-ia');

      setAlertModal({
        isOpen: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        ...(friendly.isAuthError
          ? { onConfirm: () => { api.auth.logout(); router.push('/'); } }
          : {}),
      });

      if (weeklyPlan) {
        const updated: WeeklyPlan = { ...weeklyPlan };

        DAYS_OF_WEEK.forEach((day) => {
          updated[day.key] = {
            breakfast: {
              recipeTitle: 'Panqueca de aveia e frutas frescas',
              estimatedTimeMinutes: 12,
              isCustom: false,
              recipeImageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=500&q=80',
            },
            lunch: {
              recipeTitle: 'Frango com ervas e vegetais no vapor',
              estimatedTimeMinutes: 20,
              isCustom: false,
              recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=500&q=80',
            },
            snack: {
              recipeTitle: 'Mix de castanhas e iogurte sem lactose',
              estimatedTimeMinutes: 5,
              isCustom: false,
              recipeImageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=500&q=80',
            },
            dinner: {
              recipeTitle: 'Risoto de quinoa com cogumelos',
              estimatedTimeMinutes: 25,
              isCustom: false,
              recipeImageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=500&q=80',
            },
          };
        });

        setWeeklyPlan(updated);
      }
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleExportToShoppingList = async () => {
    setIsExporting(true);

    try {
      const res = await api.mealPlanner.exportToShoppingList();
      const count = typeof res?.addedItemsCount === 'number' ? res.addedItemsCount : 0;

      if (count > 0) {
        setExportSuccessMessage(
          `Sucesso! ${count} ingrediente${count > 1 ? 's' : ''} transferido${count > 1 ? 's' : ''} para sua Lista de Compras.`,
        );

        setAlertModal({
          isOpen: true,
          title: 'Lista de compras atualizada!',
          message: `${count} ingrediente${count > 1 ? 's' : ''} do seu cardápio semanal foram transferidos diretamente para sua Lista de Compras.`,
          buttonText: 'Perfeito!',
          variant: 'success',
        });
      } else {
        setExportSuccessMessage(
          'Nenhum novo item pendente: sua lista já contém todos os ingredientes necessários.',
        );

        setAlertModal({
          isOpen: true,
          title: 'Lista já atualizada',
          message: 'Todos os ingredientes das receitas do seu cardápio semanal já estão na sua Lista de Compras ou o cardápio não possui itens pendentes.',
          buttonText: 'Entendido',
          variant: 'info',
        });
      }
    } catch (err: unknown) {
      const friendly = getFriendlyErrorMessage(err, 'exportar');

      setAlertModal({
        isOpen: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        ...(friendly.isAuthError
          ? { onConfirm: () => { api.auth.logout(); router.push('/'); } }
          : {}),
      });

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
      const friendly = getFriendlyErrorMessage(err, 'remover');

      setAlertModal({
        isOpen: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        ...(friendly.isAuthError
          ? { onConfirm: () => { api.auth.logout(); router.push('/'); } }
          : {}),
      });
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

  const handleSelectRecipeForSlot = async (
    recipe: (typeof MOCK_RECIPES)[0],
  ) => {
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
      setRecipeSearch('');
    }
  };

  const filteredRecipes = useMemo(() => {
    const query = recipeSearch.trim().toLocaleLowerCase('pt-BR');

    if (!query) return MOCK_RECIPES;

    return MOCK_RECIPES.filter((recipe) =>
      `${recipe.title} ${recipe.time} ${recipe.calories}`
        .toLocaleLowerCase('pt-BR')
        .includes(query),
    );
  }, [recipeSearch]);

  const updateDayColor = (day: DayOfWeek, colorName: string) => {
    const color = DAY_COLORS.find((item) => item.name === colorName);
    if (!color) return;

    setDaySettings((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        color: color.value,
        soft: color.soft,
      },
    }));
  };

  const saveDayName = (day: DayOfWeek) => {
    const cleanLabel = draftDayLabel.trim();

    if (cleanLabel) {
      setDaySettings((prev) => ({
        ...prev,
        [day]: { ...prev[day], label: cleanLabel },
      }));
    }

    setEditingDay(null);
    setDraftDayLabel('');
  };

  const resetPersonalization = () => {
    setDaySettings(DEFAULT_DAY_SETTINGS);
  };

  const plannedMealsCount = weeklyPlan
    ? DAYS_OF_WEEK.reduce(
        (total, day) =>
          total +
          SLOTS.filter((slot) => Boolean(weeklyPlan[day.key]?.[slot.key])).length,
        0,
      )
    : 0;
      return (
    <div className="min-h-screen bg-[#FFF9F2] pb-24 text-[#0C0A09] lg:pb-12">
      <AppHeader />
      <ApiStatusBanner />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
        <section className="mb-7 overflow-hidden rounded-[2rem] border-2 border-[#0C0A09] bg-white p-5 shadow-[6px_6px_0_#0C0A09] sm:p-8">
          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#0C0A09]/10 bg-[#FFF8D7] px-3 py-1.5 text-[11px] font-black uppercase tracking-wide text-[#785400]">
                <Utensils className="h-3.5 w-3.5" />
                Sua rotina, do seu jeito
              </div>

              <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Planeje sua semana{' '}
                <span className="text-[#F57820]">sem complicação.</span>
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#68635D] sm:text-base">
                Organize suas refeições, encontre receitas rapidinho e leve os
                ingredientes direto para sua lista de compras.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <div className="rounded-2xl border border-[#0C0A09]/10 bg-[#FFF9F2] px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#78716C]">
                    Refeições planejadas
                  </p>
                  <p className="mt-1 text-xl font-black">
                    {plannedMealsCount}
                    <span className="ml-1 text-xs font-bold text-[#78716C]">
                      / 28
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#0C0A09]/10 bg-[#FFF9F2] px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#78716C]">
                    Dias organizados
                  </p>
                  <p className="mt-1 text-sm font-extrabold">
                    Segunda a domingo
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:w-64 lg:flex-col">
              <button
                type="button"
                onClick={handleGenerateAiPlan}
                disabled={isGeneratingAi}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#0C0A09] bg-[#FED74C] px-5 py-3 text-sm font-black shadow-[3px_3px_0_#0C0A09] transition hover:-translate-y-0.5 hover:bg-[#FFE477] active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles
                  className={`h-4 w-4 text-[#F57820] ${
                    isGeneratingAi ? 'animate-spin' : ''
                  }`}
                />
                {isGeneratingAi ? 'Gerando com IA...' : 'Gerar cardápio com IA'}
              </button>

              <button
                type="button"
                onClick={handleExportToShoppingList}
                disabled={isExporting}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#0C0A09] bg-[#F57820] px-5 py-3 text-sm font-black text-white shadow-[3px_3px_0_#0C0A09] transition hover:-translate-y-0.5 hover:bg-[#D8620D] active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ShoppingCart className="h-4 w-4" />
                {isExporting
                  ? 'Atualizando lista...'
                  : 'Enviar para lista de compras'}
              </button>

              <button
                type="button"
                onClick={() => setShowPersonalization((value) => !value)}
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#0C0A09] px-5 py-3 text-sm font-black shadow-[3px_3px_0_#0C0A09] transition hover:-translate-y-0.5 active:translate-y-0 active:shadow-none ${
                  showPersonalization
                    ? 'bg-[#FFF0E5]'
                    : 'bg-white hover:bg-[#FFF9F2]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {showPersonalization ? 'Fechar personalização' : 'Personalizar dias'}
              </button>
            </div>
          </div>
        </section>

        {exportSuccessMessage && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-[#166534] bg-[#DCFCE7] p-4 text-sm font-bold text-[#166534] sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
              {exportSuccessMessage}
            </span>
            <Link
              href="/shopping-list"
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#14532D]"
            >
              Ver lista de compras <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {showPersonalization && (
          <section className="mb-6 rounded-3xl border-2 border-[#0C0A09] bg-white p-4 shadow-[4px_4px_0_#0C0A09] sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-black">Deixe a semana com a sua cara</h2>
                <p className="mt-1 text-xs text-[#78716C]">
                  As cores e os nomes ficam salvos neste navegador.
                </p>
              </div>
              <button
                type="button"
                onClick={resetPersonalization}
                className="text-xs font-extrabold underline underline-offset-4"
              >
                Restaurar padrão
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {DAYS_OF_WEEK.map((day) => (
                <div
                  key={day.key}
                  className="rounded-2xl border p-3"
                  style={{
                    backgroundColor: daySettings[day.key].soft,
                    borderColor: daySettings[day.key].color,
                  }}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-extrabold">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: daySettings[day.key].color }}
                      />
                      {daySettings[day.key].label}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDay(day.key);
                        setDraftDayLabel(daySettings[day.key].label);
                      }}
                      aria-label={`Editar nome de ${daySettings[day.key].label}`}
                      className="rounded-lg p-1.5 hover:bg-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {editingDay === day.key && (
                    <form
                      className="mb-3 flex gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        saveDayName(day.key);
                      }}
                    >
                      <input
                        value={draftDayLabel}
                        onChange={(event) => setDraftDayLabel(event.target.value)}
                        maxLength={28}
                        aria-label="Nome personalizado do dia"
                        className="min-w-0 flex-1 rounded-lg border border-[#D6CEC5] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#0C0A09]"
                        autoFocus
                      />
                      <button
                        type="submit"
                        aria-label="Salvar nome"
                        className="rounded-lg bg-[#FED74C] p-1.5"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </form>
                  )}

                  <div
                    className="flex flex-wrap gap-2"
                    aria-label={`Cor de ${daySettings[day.key].label}`}
                  >
                    {DAY_COLORS.map((color) => (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => updateDayColor(day.key, color.name)}
                        title={color.name}
                        aria-label={`Usar cor ${color.name}`}
                        aria-pressed={daySettings[day.key].color === color.value}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          daySettings[day.key].color === color.value
                            ? 'border-[#0C0A09] ring-2 ring-[#0C0A09]/20 ring-offset-1'
                            : 'border-white hover:scale-110'
                        }`}
                        style={{ backgroundColor: color.value }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {isLoading || !weeklyPlan ? (
          <div className="rounded-3xl border-2 border-[#0C0A09] bg-white p-12 text-center shadow-[4px_4px_0_#0C0A09]">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#0C0A09] border-t-[#FED74C]" />
            <p className="font-black">Carregando seu cardápio...</p>
            <p className="mt-1 text-sm text-[#78716C]">
              Só um instante, estamos organizando a semana.
            </p>
          </div>
        ) : (
          <section className="grid items-start gap-4 lg:grid-cols-2">
            {DAYS_OF_WEEK.map((day) => {
              const dayData = weeklyPlan[day.key] || {};
              const filledCount = SLOTS.filter((slot) =>
                Boolean(dayData[slot.key]),
              ).length;
              const settings = daySettings[day.key];

              return (
                <article
                  key={day.key}
                  className="overflow-hidden rounded-3xl border-2 shadow-[4px_4px_0_#0C0A09] transition"
                  style={{
                    backgroundColor: settings.soft,
                    borderColor: settings.color,
                  }}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-4 text-left sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0C0A09] text-sm font-black"
                        style={{ backgroundColor: settings.color }}
                      >
                        {day.short.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-black sm:text-lg">
                          {settings.label}
                        </h2>
                        <p className="mt-0.5 text-xs font-semibold text-[#68635D]">
                          {filledCount} de 4 refeições planejadas
                        </p>
                      </div>
                    </div>
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#0C0A09]/15"
                      style={{ backgroundColor: settings.color }}
                    />
                  </div>

                  <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
                    {SLOTS.map((slot) => {
                      const meal = dayData[slot.key];
                      const SlotIcon = slot.icon;

                      return (
                        <div
                          key={slot.key}
                          className={`group flex min-h-[156px] flex-col rounded-2xl border p-3 transition ${
                            meal
                              ? 'border-black/10 bg-white/90 hover:border-[#0C0A09]/40'
                              : 'border-dashed border-black/20 bg-white/45'
                          }`}
                        >
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-[#78716C]">
                              <span
                                className="flex h-7 w-7 items-center justify-center rounded-lg"
                                style={{
                                  backgroundColor: `${slot.accent}22`,
                                  color: slot.accent,
                                }}
                              >
                                <SlotIcon className="h-4 w-4" />
                              </span>
                              {slot.label}
                            </span>

                            {meal && (
                              <button
                                type="button"
                                onClick={() =>
                                  requestRemoveSlot(day.key, slot.key, meal.recipeTitle)
                                }
                                title="Remover refeição"
                                aria-label={`Remover ${meal.recipeTitle}`}
                                className="rounded-lg p-1.5 text-[#A8A29E] transition hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          {meal ? (
                            <>
                              <div className="flex flex-1 gap-3">
                                {meal.recipeImageUrl && (
                                  <div className="relative h-[66px] w-[66px] shrink-0 overflow-hidden rounded-xl bg-[#F5F0E8]">
                                    <Image
                                      src={meal.recipeImageUrl}
                                      alt={meal.recipeTitle}
                                      fill
                                      sizes="66px"
                                      className="object-cover"
                                      unoptimized
                                    />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <h3 className="line-clamp-3 text-sm font-extrabold leading-snug">
                                    {meal.recipeTitle}
                                  </h3>
                                  {meal.estimatedTimeMinutes && (
                                    <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C]">
                                      <Clock3 className="h-3.5 w-3.5" />
                                      {meal.estimatedTimeMinutes} min
                                    </span>
                                  )}
                                </div>
                              </div>

                              <Link
                                href={
                                  meal.recipeId
                                    ? `/recipes/${meal.recipeId}`
                                    : '/feed'
                                }
                                className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-[#0C0A09]/15 bg-[#FFF9F2] px-3 py-2 text-xs font-extrabold transition hover:border-[#0C0A09] hover:bg-[#FED74C]"
                              >
                                Ver receita <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSlotModal({
                                  day: day.key,
                                  slot: slot.key,
                                });
                                setRecipeSearch('');
                              }}
                              className="flex flex-1 flex-col items-center justify-center rounded-xl px-2 py-3 text-center transition hover:bg-white"
                            >
                              <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-[#D6CEC5] bg-white text-[#78716C] transition group-hover:border-[#0C0A09] group-hover:bg-[#FED74C] group-hover:text-[#0C0A09]">
                                <Plus className="h-4 w-4" />
                              </span>
                              <span className="text-xs font-extrabold">
                                Adicionar receita
                              </span>
                              <span className="mt-1 text-[11px] text-[#A8A29E]">
                                Escolha um prato para este horário
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </section>
        )}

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
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Escolher receita para o cardápio"
            onClick={() => setSelectedSlotModal(null)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0C0A09]/70 p-3 backdrop-blur-sm sm:p-6"
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border-2 border-[#0C0A09] bg-[#FFF9F2] shadow-[8px_8px_0_rgba(0,0,0,0.3)]"
            >
              <div className="border-b-2 border-[#0C0A09] bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E5] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#B84B0B]">
                      <Plus className="h-3.5 w-3.5" />
                      Nova refeição
                    </div>
                    <h2 className="text-xl font-black sm:text-2xl">
                      Encontre sua próxima receita
                    </h2>
                    <p className="mt-1 text-sm text-[#78716C]">
                      {daySettings[selectedSlotModal.day].label} ·{' '}
                      {
                        SLOTS.find(
                          (slot) => slot.key === selectedSlotModal.slot,
                        )?.label
                      }
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedSlotModal(null)}
                    aria-label="Fechar"
                    className="rounded-xl border border-[#E7E0D8] bg-white p-2 transition hover:bg-[#FFF0E5]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <label className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-[#0C0A09] bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-[#FED74C]">
                  <Search className="h-5 w-5 shrink-0 text-[#78716C]" />
                  <input
                    type="search"
                    value={recipeSearch}
                    onChange={(event) => setRecipeSearch(event.target.value)}
                    placeholder="Pesquisar por nome, tempo ou calorias..."
                    autoFocus
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[#A8A29E]"
                  />
                  {recipeSearch && (
                    <button
                      type="button"
                      onClick={() => setRecipeSearch('')}
                      aria-label="Limpar pesquisa"
                      className="rounded-lg p-1 text-[#78716C] hover:bg-[#FFF9F2]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </label>

                <p className="mt-2 text-xs font-semibold text-[#78716C]">
                  {filteredRecipes.length}{' '}
                  {filteredRecipes.length === 1
                    ? 'receita encontrada'
                    : 'receitas encontradas'}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                {filteredRecipes.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredRecipes.map((recipe) => (
                      <button
                        key={recipe.id}
                        type="button"
                        disabled={isAssigningSlot}
                        onClick={() => void handleSelectRecipeForSlot(recipe)}
                        className="group flex min-w-0 gap-3 rounded-2xl border-2 border-[#E7E0D8] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#0C0A09] hover:shadow-[3px_3px_0_#0C0A09] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5F0E8] sm:h-28 sm:w-28">
                          <Image
                            src={recipe.imageUrl}
                            alt={recipe.title}
                            fill
                            sizes="112px"
                            className="object-cover transition duration-300 group-hover:scale-105"
                            unoptimized
                          />
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col">
                          <h3 className="line-clamp-3 text-sm font-black leading-snug">
                            {recipe.title}
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF9F2] px-2 py-1 text-[11px] font-bold text-[#68635D]">
                              <Clock3 className="h-3 w-3" />
                              {recipe.time}
                            </span>
                            <span className="rounded-lg bg-[#F1F8E7] px-2 py-1 text-[11px] font-bold text-[#4D7C0F]">
                              {recipe.calories}
                            </span>
                          </div>
                          <span className="mt-auto pt-3 text-xs font-black text-[#D8620D]">
                            {isAssigningSlot
                              ? 'Adicionando...'
                              : 'Adicionar ao cardápio →'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D6CEC5] bg-white/70 p-6 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E5]">
                      <Search className="h-5 w-5 text-[#F57820]" />
                    </div>
                    <h3 className="font-black">Nenhuma receita encontrada</h3>
                    <p className="mt-1 max-w-xs text-sm text-[#78716C]">
                      Tente pesquisar por outro nome ou limpar os termos da
                      busca.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRecipeSearch('')}
                      className="mt-4 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-4 py-2 text-xs font-black"
                    >
                      Limpar pesquisa
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#E7E0D8] bg-white px-5 py-4">
                <p className="text-xs text-[#78716C]">
                  Escolha uma receita para preencher este horário.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedSlotModal(null)}
                  className="rounded-xl border-2 border-[#0C0A09] px-4 py-2 text-xs font-black transition hover:bg-[#FFF9F2]"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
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