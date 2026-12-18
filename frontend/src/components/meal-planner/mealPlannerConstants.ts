import type { ComponentType } from 'react';
import { Coffee, Moon, Sun, Sunset } from 'lucide-react';
import { getFriendlyErrorMessage } from '../../utils/friendlyError';
import type { DayOfWeek, MealSlot, WeeklyPlan } from '../../types/api';

export interface DayOption {
  key: DayOfWeek;
  label: string;
  short: string;
}

export interface SlotOption {
  key: MealSlot;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
  accent: string;
}

export interface DayColorOption {
  name: string;
  value: string;
  soft: string;
}

export interface DaySetting {
  label: string;
  color: string;
  soft: string;
}

export type DaySettings = Record<DayOfWeek, DaySetting>;

export interface SlotModalState {
  day: DayOfWeek;
  slot: MealSlot;
}

export interface AlertModalState {
  isOpen: boolean;
  title: string;
  message: string;
  buttonText?: string;
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
  onConfirm?: () => void;
  variant?: 'angry' | 'success' | 'info' | 'confused';
}

export const INITIAL_ALERT_MODAL_STATE: AlertModalState = {
  isOpen: false,
  title: '',
  message: '',
  variant: 'angry',
};

const DAY_SETTINGS_STORAGE_KEY = 'tempera-meal-planner-day-settings';

export const DAYS_OF_WEEK: DayOption[] = [
  { key: 'monday', label: 'Segunda-feira', short: 'Seg' },
  { key: 'tuesday', label: 'Terça-feira', short: 'Ter' },
  { key: 'wednesday', label: 'Quarta-feira', short: 'Qua' },
  { key: 'thursday', label: 'Quinta-feira', short: 'Qui' },
  { key: 'friday', label: 'Sexta-feira', short: 'Sex' },
  { key: 'saturday', label: 'Sábado', short: 'Sáb' },
  { key: 'sunday', label: 'Domingo', short: 'Dom' },
];

export const SLOTS: SlotOption[] = [
  { key: 'breakfast', label: 'Café da manhã', shortLabel: 'Café da manhã', icon: Coffee, accent: '#F59E0B' },
  { key: 'lunch', label: 'Almoço', shortLabel: 'Almoço', icon: Sun, accent: '#F57820' },
  { key: 'snack', label: 'Lanche da tarde', shortLabel: 'Lanche', icon: Sunset, accent: '#C084FC' },
  { key: 'dinner', label: 'Jantar', shortLabel: 'Jantar', icon: Moon, accent: '#818CF8' },
];

export const DAY_COLORS: DayColorOption[] = [
  { name: 'Amarelo', value: '#FED74C', soft: '#FFF8D7' },
  { name: 'Laranja', value: '#F57820', soft: '#FFF0E5' },
  { name: 'Verde', value: '#65A30D', soft: '#F1F8E7' },
  { name: 'Azul', value: '#60A5FA', soft: '#EFF6FF' },
  { name: 'Lilás', value: '#A78BFA', soft: '#F5F3FF' },
  { name: 'Rosa', value: '#F472B6', soft: '#FDF2F8' },
  { name: 'Turquesa', value: '#2DD4BF', soft: '#F0FDFA' },
];

export const DEFAULT_DAY_SETTINGS: DaySettings = {
  monday: { label: 'Segunda-feira', color: '#FED74C', soft: '#FFF8D7' },
  tuesday: { label: 'Terça-feira', color: '#F57820', soft: '#FFF0E5' },
  wednesday: { label: 'Quarta-feira', color: '#65A30D', soft: '#F1F8E7' },
  thursday: { label: 'Quinta-feira', color: '#60A5FA', soft: '#EFF6FF' },
  friday: { label: 'Sexta-feira', color: '#A78BFA', soft: '#F5F3FF' },
  saturday: { label: 'Sábado', color: '#F472B6', soft: '#FDF2F8' },
  sunday: { label: 'Domingo', color: '#2DD4BF', soft: '#F0FDFA' },
};

export const EMPTY_WEEKLY_PLAN: WeeklyPlan = {
  monday: { breakfast: null, lunch: null, snack: null, dinner: null },
  tuesday: { breakfast: null, lunch: null, snack: null, dinner: null },
  wednesday: { breakfast: null, lunch: null, snack: null, dinner: null },
  thursday: { breakfast: null, lunch: null, snack: null, dinner: null },
  friday: { breakfast: null, lunch: null, snack: null, dinner: null },
  saturday: { breakfast: null, lunch: null, snack: null, dinner: null },
  sunday: { breakfast: null, lunch: null, snack: null, dinner: null },
};

export const MOCK_WEEKLY_PLAN: WeeklyPlan = {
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

export function buildAiFallbackPlan(currentPlan: WeeklyPlan): WeeklyPlan {
  const updated: WeeklyPlan = { ...currentPlan };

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

  return updated;
}

export function readSavedDaySettings(): DaySettings | null {
  try {
    const saved = window.localStorage.getItem(DAY_SETTINGS_STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved) as Partial<DaySettings>;
      return { ...DEFAULT_DAY_SETTINGS, ...parsed };
    }
  } catch {
    // Usa as opções padrão caso as preferências locais sejam inválidas.
  }

  return null;
}

export function persistDaySettings(daySettings: DaySettings): void {
  try {
    window.localStorage.setItem(
      DAY_SETTINGS_STORAGE_KEY,
      JSON.stringify(daySettings),
    );
  } catch {
    // A página continua funcionando se o armazenamento local estiver bloqueado.
  }
}

export function countPlannedMeals(weeklyPlan: WeeklyPlan | null): number {
  if (!weeklyPlan) return 0;

  return DAYS_OF_WEEK.reduce(
    (total, day) =>
      total +
      SLOTS.filter((slot) => Boolean(weeklyPlan[day.key]?.[slot.key])).length,
    0,
  );
}

export function createFriendlyErrorAlert(
  err: unknown,
  context: Parameters<typeof getFriendlyErrorMessage>[1],
  onAuthExpired: () => void,
): { isAuthError: boolean; alert: AlertModalState } {
  const friendly = getFriendlyErrorMessage(err, context);

  return {
    isAuthError: friendly.isAuthError,
    alert: {
      isOpen: true,
      title: friendly.title,
      message: friendly.message,
      buttonText: friendly.buttonText,
      variant: 'angry',
      ...(friendly.isAuthError ? { onConfirm: onAuthExpired } : {}),
    },
  };
}

export function getExportSuccessFeedback(count: number): {
  banner: string;
  alert: AlertModalState;
} {
  if (count > 0) {
    return {
      banner: `Sucesso! ${count} ingrediente${count > 1 ? 's' : ''} transferido${count > 1 ? 's' : ''} para sua Lista de Compras.`,
      alert: {
        isOpen: true,
        title: 'Lista de compras atualizada!',
        message: `${count} ingrediente${count > 1 ? 's' : ''} do seu cardápio semanal foram transferidos diretamente para sua Lista de Compras.`,
        buttonText: 'Perfeito!',
        variant: 'success',
      },
    };
  }

  return {
    banner:
      'Nenhum novo item pendente: sua lista já contém todos os ingredientes necessários.',
    alert: {
      isOpen: true,
      title: 'Lista já atualizada',
      message:
        'Todos os ingredientes das receitas do seu cardápio semanal já estão na sua Lista de Compras ou o cardápio não possui itens pendentes.',
      buttonText: 'Entendido',
      variant: 'info',
    },
  };
}
