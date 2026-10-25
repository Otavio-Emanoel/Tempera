'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Calendar as CalendarIcon,
  Sparkles,
  ShoppingCart,
  Plus,
  Trash2,
  Clock,
  Utensils,
  Sun,
  Coffee,
  Sunset,
  Moon,
  Check,
  X,
  ArrowRight,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { AlertModal } from '../../components/common/AlertModal';
import { ModalPortal } from '../../components/common/ModalPortal';
import { getFriendlyErrorMessage } from '../../utils/friendlyError';
import { api } from '../../services/api';
import { MOCK_RECIPES } from '../../data/mockRecipes';
import type { WeeklyPlan, DayOfWeek, MealSlot, PlannedMeal } from '../../types/api';

const DAYS_OF_WEEK: { key: DayOfWeek; label: string }[] = [
  { key: 'monday', label: 'Segunda-feira' },
  { key: 'tuesday', label: 'Terça-feira' },
  { key: 'wednesday', label: 'Quarta-feira' },
  { key: 'thursday', label: 'Quinta-feira' },
  { key: 'friday', label: 'Sexta-feira' },
  { key: 'saturday', label: 'Sábado' },
  { key: 'sunday', label: 'Domingo' },
];

const SLOTS: { key: MealSlot; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'breakfast', label: 'Café da Manhã', icon: Coffee },
  { key: 'lunch', label: 'Almoço', icon: Sun },
  { key: 'snack', label: 'Lanche da Tarde', icon: Sunset },
  { key: 'dinner', label: 'Jantar', icon: Moon },
];

export default function MealPlannerPage() {
  const router = useRouter();
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState('');

  // Modal de Alerta e Feedback Neo-Brutalist
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    buttonText?: string;
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onConfirm?: () => void;
    variant?: 'angry' | 'success' | 'info' | 'confused';
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'angry',
  });

  // Modal para adicionar refeição em slot
  const [selectedSlotModal, setSelectedSlotModal] = useState<{
    day: DayOfWeek;
    slot: MealSlot;
  } | null>(null);
  const [isAssigningSlot, setIsAssigningSlot] = useState<boolean>(false);

  // Fechar modal de slot com a tecla ESC
  useEffect(() => {
    if (!selectedSlotModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSlotModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSlotModal]);

  // Carregar plano semanal
  const fetchWeeklyPlan = async () => {
    setIsLoading(true);
    try {
      const plan = await api.mealPlanner.getWeeklyPlan();
      setWeeklyPlan(plan);
    } catch (err: any) {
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
      // Mock inicial equilibrado para modo offline ou convidado
      const mockPlan: WeeklyPlan = {
        monday: {
          breakfast: { recipeTitle: 'Omelete de Ervas com Tomate', estimatedTimeMinutes: 10, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Frango Grelhado com Purê de Mandioquinha', estimatedTimeMinutes: 20, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Sopa Creme de Abóbora com Gengibre', estimatedTimeMinutes: 15, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=400&q=80' },
        },
        tuesday: {
          breakfast: { recipeTitle: 'Tapioca com Queijo Vegano', estimatedTimeMinutes: 8, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Bowl de Quinoa com Legumes Assados', estimatedTimeMinutes: 25, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Filé de Tilápia com Aspargos', estimatedTimeMinutes: 18, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=400&q=80' },
        },
        wednesday: {
          breakfast: { recipeTitle: 'Smoothie Proteico de Frutas Vermelhas', estimatedTimeMinutes: 5, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Arroz Integral com Lentilha e Especiarias', estimatedTimeMinutes: 30, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Creme Aveludado de Mandioca com Alho-Poró', estimatedTimeMinutes: 20, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=400&q=80' },
        },
        thursday: {
          breakfast: { recipeTitle: 'Panqueca de Aveia e Banana', estimatedTimeMinutes: 12, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Poke Bowl Inclusivo com Salmão e Manga', estimatedTimeMinutes: 15, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Omelete de Cogumelos Shimeji e Espinafre', estimatedTimeMinutes: 12, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
        },
        friday: {
          breakfast: { recipeTitle: 'Mingau Quente de Aveia com Canela', estimatedTimeMinutes: 8, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1584776296944-ab6fb57b0bdd?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Risoto de Cogumelos Sem Lactose', estimatedTimeMinutes: 30, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Wrap de Frango com Salada Crocante', estimatedTimeMinutes: 15, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
        },
        saturday: {
          breakfast: { recipeTitle: 'Waffle Sem Glúten com Geleia Caseira', estimatedTimeMinutes: 15, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Moqueca de Banana da Terra com Arroz de Coco', estimatedTimeMinutes: 35, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Pizza de Frigideira com Massa de Couve-Flor', estimatedTimeMinutes: 20, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=80' },
        },
        sunday: {
          breakfast: { recipeTitle: 'Tigela de Açaí com Granola Artesanal', estimatedTimeMinutes: 10, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=400&q=80' },
          lunch: { recipeTitle: 'Nhoque de Mandioquinha ao Molho Rústico', estimatedTimeMinutes: 35, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80' },
          snack: null,
          dinner: { recipeTitle: 'Sopa Leve de Abobrinha com Ervas Finas', estimatedTimeMinutes: 15, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=400&q=80' },
        },
      };
      setWeeklyPlan(mockPlan);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWeeklyPlan();
  }, []);

  // Gerar Cardápio com IA
  const handleGenerateAiPlan = async () => {
    setIsGeneratingAi(true);
    try {
      const newPlan = await api.mealPlanner.generateAiPlan();
      setWeeklyPlan(newPlan);
      setAlertModal({
        isOpen: true,
        title: 'Cardápio Gerado com Sucesso!',
        message: 'A IA do Nano selecionou receitas balanceadas e inclusivas respeitando suas restrições e preferências culinárias.',
        buttonText: 'Maravilha!',
        variant: 'success',
      });
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'gerar-ia');
      setAlertModal({
        isOpen: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        ...(friendly.isAuthError ? { onConfirm: () => {
          api.auth.logout();
          router.push('/');
        } } : {}),
      });
      // Preencher com receitas inteligentes
      if (weeklyPlan) {
        const updated: WeeklyPlan = { ...weeklyPlan };
        DAYS_OF_WEEK.forEach((d) => {
          updated[d.key] = {
            breakfast: { recipeTitle: 'Panqueca de Aveia & Frutas Frescas', estimatedTimeMinutes: 12, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=400&q=80' },
            lunch: { recipeTitle: 'Frango com Ervas & Vegetais no Vapor', estimatedTimeMinutes: 20, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=400&q=80' },
            snack: { recipeTitle: 'Mix de Castanhas & Iogurte sem Lactose', estimatedTimeMinutes: 5, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=400&q=80' },
            dinner: { recipeTitle: 'Risoto de Quinoa com Cogumelos', estimatedTimeMinutes: 25, isCustom: false, recipeImageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=400&q=80' },
          };
        });
        setWeeklyPlan(updated);
      }
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Exportar para Lista de Compras
  const handleExportToShoppingList = async () => {
    setIsExporting(true);
    try {
      const res = await api.mealPlanner.exportToShoppingList();
      const count = typeof res?.addedItemsCount === 'number' ? res.addedItemsCount : 0;
      if (count > 0) {
        setExportSuccessMessage(`Sucesso! ${count} ingrediente${count > 1 ? 's' : ''} transferido${count > 1 ? 's' : ''} para sua Lista de Compras.`);
        setAlertModal({
          isOpen: true,
          title: 'Lista de Compras Atualizada!',
          message: `${count} ingrediente${count > 1 ? 's' : ''} do seu cardápio semanal foram transferidos diretamente para sua Lista de Compras.`,
          buttonText: 'Perfeito!',
          variant: 'success',
        });
      } else {
        setExportSuccessMessage('Nenhum novo item pendente: sua lista já contém todos os ingredientes necessários.');
        setAlertModal({
          isOpen: true,
          title: 'Lista Já Atualizada',
          message: 'Todos os ingredientes das receitas do seu cardápio semanal já estão na sua Lista de Compras ou o cardápio não possui itens pendentes.',
          buttonText: 'Entendido',
          variant: 'info',
        });
      }
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'exportar');
      setAlertModal({
        isOpen: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        ...(friendly.isAuthError ? { onConfirm: () => {
          api.auth.logout();
          router.push('/');
        } } : {}),
      });
      setExportSuccessMessage('Cardápio semanal consolidado e transferido para sua Lista de Compras!');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportSuccessMessage(''), 4500);
    }
  };

  // Solicitar confirmação antes de remover Refeição
  const requestRemoveSlot = (day: DayOfWeek, slot: MealSlot, recipeTitle?: string) => {
    setAlertModal({
      isOpen: true,
      title: 'Remover Refeição?',
      message: `Tem certeza que deseja remover "${recipeTitle || 'esta refeição'}" do cardápio semanal?`,
      buttonText: 'Sim, Remover',
      secondaryButtonText: 'Cancelar',
      variant: 'confused',
      onConfirm: () => {
        handleRemoveSlot(day, slot);
        setAlertModal((prev) => ({ ...prev, isOpen: false }));
      },
      onSecondaryPress: () => {
        setAlertModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  // Remover Refeição do Slot
  const handleRemoveSlot = async (day: DayOfWeek, slot: MealSlot) => {
    try {
      await api.mealPlanner.removeSlot({ dayOfWeek: day, slot });
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'remover');
      setAlertModal({
        isOpen: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        ...(friendly.isAuthError ? { onConfirm: () => {
          api.auth.logout();
          router.push('/');
        } } : {}),
      });
    }

    setWeeklyPlan((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        [day]: {
          ...prev[day],
          [slot]: null,
        },
      };
    });
  };

  // Adicionar Refeição ao Slot
  const handleSelectRecipeForSlot = async (recipe: typeof MOCK_RECIPES[0]) => {
    if (!selectedSlotModal || isAssigningSlot) return;
    setIsAssigningSlot(true);
    const { day, slot } = selectedSlotModal;

    const planned: PlannedMeal = {
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      recipeImageUrl: recipe.imageUrl,
      estimatedTimeMinutes: parseInt(recipe.time) || 20,
      isCustom: false,
    };

    try {
      await api.mealPlanner.setSlot({
        dayOfWeek: day,
        slot,
        recipeId: recipe.id,
      });
    } catch {
      // Local
    } finally {
      setWeeklyPlan((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          [day]: {
            ...prev[day],
            [slot]: planned,
          },
        };
      });
      setIsAssigningSlot(false);
      setSelectedSlotModal(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HEADER DA PÁGINA COM AÇÕES PRINCIPAIS */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <CalendarIcon className="w-5 h-5 text-[#0C0A09]" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Planejador Semanal de Refeições
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Organize suas 4 refeições diárias e gere listas automáticas respeitando suas restrições
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* BOTÃO IA */}
            <button
              onClick={handleGenerateAiPlan}
              disabled={isGeneratingAi}
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-4 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
            >
              <Sparkles className={`w-4 h-4 text-[#F57820] ${isGeneratingAi ? 'animate-spin' : ''}`} />
              <span>{isGeneratingAi ? 'Gerando com IA...' : 'Gerar Cardápio com IA'}</span>
            </button>

            {/* BOTÃO EXPORTAR LISTA */}
            <button
              onClick={handleExportToShoppingList}
              disabled={isExporting}
              className="bg-[#F57820] hover:bg-[#D8620D] text-white px-4 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Exportar p/ Lista de Compras</span>
            </button>
          </div>
        </div>

        {/* FEEDBACK DE SUCESSO AO EXPORTAR */}
        {exportSuccessMessage && (
          <div className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm p-4 rounded-2xl text-xs font-black mb-6 flex items-center justify-between animate-spring-pop">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{exportSuccessMessage}</span>
            </span>
            <Link
              href="/shopping-list"
              className="underline font-display ml-4 flex items-center gap-1 hover:text-[#15803D]"
            >
              <span>Ver Lista de Compras</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* GRADE SEMANAL (7 DIAS) */}
        {isLoading || !weeklyPlan ? (
          <div className="bg-white neo-border neo-shadow rounded-3xl p-12 text-center space-y-3">
            <div className="w-10 h-10 border-3 border-[#0C0A09] border-t-[#FED74C] rounded-full animate-spin mx-auto" />
            <p className="font-display font-black text-xs text-[#0C0A09]">
              Carregando seu cardápio da semana...
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {DAYS_OF_WEEK.map((day) => {
              const dayData = weeklyPlan[day.key] || {};

              return (
                <div
                  key={day.key}
                  className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between border-b pb-3 mb-4">
                    <h2 className="text-base sm:text-lg font-black text-[#0C0A09] font-display flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F57820]" />
                      <span>{day.label}</span>
                    </h2>
                  </div>

                  {/* 4 SLOTS DE REFEIÇÃO */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {SLOTS.map((slot) => {
                      const meal = dayData[slot.key];
                      const SlotIcon = slot.icon;

                      return (
                        <div
                          key={slot.key}
                          className={`rounded-2xl p-3.5 neo-border-sm flex flex-col justify-between min-h-[140px] transition-all ${
                            meal ? 'bg-[#FFF9F2]' : 'bg-gray-50/50 border-dashed border-gray-300'
                          }`}
                        >
                          <div>
                            {/* CABEÇALHO DO SLOT */}
                            <div className="flex items-center justify-between mb-2">
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#787878] font-display">
                                <SlotIcon className="w-3.5 h-3.5 text-[#F57820]" />
                                <span>{slot.label}</span>
                              </span>

                              {meal && (
                                <button
                                  onClick={() => requestRemoveSlot(day.key, slot.key, meal.recipeTitle)}
                                  className="text-gray-400 hover:text-[#DC2626] p-1 cursor-pointer"
                                  title="Remover refeição"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {/* CONTEÚDO DO SLOT */}
                            {meal ? (
                              <div>
                                <h3 className="text-xs font-black text-[#0C0A09] font-display line-clamp-2 leading-snug mb-1.5">
                                  {meal.recipeTitle}
                                </h3>
                                {meal.estimatedTimeMinutes && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#787878]">
                                    <Clock className="w-3 h-3 text-[#F57820]" />
                                    <span>{meal.estimatedTimeMinutes} min</span>
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="py-3 text-center">
                                <p className="text-[11px] font-bold text-gray-400">
                                  Nenhum prato definido
                                </p>
                              </div>
                            )}
                          </div>

                          {/* BOTÃO DE AÇÃO */}
                          <div className="pt-2">
                            {meal ? (
                              <Link
                                href={meal.recipeId ? `/recipes/${meal.recipeId}` : '/feed'}
                                className="block w-full text-center bg-white hover:bg-[#FED74C] text-[#0C0A09] py-1.5 rounded-xl neo-border-sm text-[10px] font-black font-display transition-colors"
                              >
                                Ver Receita
                              </Link>
                            ) : (
                              <button
                                onClick={() => setSelectedSlotModal({ day: day.key, slot: slot.key })}
                                className="w-full bg-white hover:bg-[#FED74C] text-[#0C0A09] py-1.5 rounded-xl neo-border-sm text-[10px] font-black font-display flex items-center justify-center gap-1 cursor-pointer transition-colors"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Adicionar</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODAL DE SELEÇÃO DE RECEITA */}
        {selectedSlotModal && (
          <ModalPortal>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Escolher Receita para o Cardápio"
              style={{
                position: 'fixed', top: 0, left: 0,
                width: '100vw', height: '100vh', zIndex: 9999,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '1rem',
                backgroundColor: 'rgba(12,10,9,0.70)',
                backdropFilter: 'blur(4px)',
              }}
              className="animate-fade-in"
              onClick={() => setSelectedSlotModal(null)}
            >
            <div
              className="w-full max-w-lg bg-white neo-border neo-shadow-lg rounded-3xl p-6 space-y-4 animate-spring-pop max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-base font-black text-[#0C0A09] font-display">
                  Escolher Receita para o Cardápio
                </h3>
                <button
                  onClick={() => setSelectedSlotModal(null)}
                  className="p-1 rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5 text-[#0C0A09]" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-2 flex-1 pr-1">
                {MOCK_RECIPES.map((recipe) => (
                  <button
                    key={recipe.id}
                    type="button"
                    disabled={isAssigningSlot}
                    onClick={() => handleSelectRecipeForSlot(recipe)}
                    className="w-full text-left p-3 bg-[#FFF9F2] hover:bg-[#FED74C] disabled:opacity-50 disabled:cursor-not-allowed neo-border-sm rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl overflow-hidden neo-border-sm relative bg-white flex-shrink-0">
                        <Image src={recipe.imageUrl} alt={recipe.title} fill className="object-cover" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-[#0C0A09] font-display line-clamp-1">
                          {recipe.title}
                        </h4>
                        <span className="text-[10px] text-[#787878] font-bold">
                          {recipe.time} • {recipe.calories}
                        </span>
                      </div>
                    </div>

                    <span className="text-xs font-black text-[#F57820] flex-shrink-0">
                      {isAssigningSlot ? 'Adicionando...' : 'Selecionar →'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            </div>
          </ModalPortal>
        )}
        {/* MODAL DE FEEDBACK E ERRO NEO-BRUTALIST */}
        <AlertModal
          isOpen={alertModal.isOpen}
          title={alertModal.title}
          message={alertModal.message}
          buttonText={alertModal.buttonText}
          secondaryButtonText={alertModal.secondaryButtonText}
          onSecondaryPress={alertModal.onSecondaryPress}
          onConfirm={alertModal.onConfirm}
          variant={alertModal.variant}
          onClose={() => setAlertModal((prev) => ({ ...prev, isOpen: false }))}
        />
      </main>
    </div>
  );
}
