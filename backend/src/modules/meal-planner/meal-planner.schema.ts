import { z } from 'zod';
import { sanitizeText } from '../auth/auth.schema.js';

export enum DayOfWeek {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday',
}

export enum MealSlot {
  BREAKFAST = 'breakfast',
  LUNCH = 'lunch',
  SNACK = 'snack',
  DINNER = 'dinner',
}

export interface PlannedMeal {
  recipeId?: string | null;
  recipeTitle: string;
  recipeImageUrl?: string | null;
  estimatedTimeMinutes?: number | null;
  isCustom: boolean;
  notes?: string | null;
  updatedAt: string;
}

export type DayPlan = Record<MealSlot, PlannedMeal | null>;
export type WeeklyMealPlan = Record<DayOfWeek, DayPlan>;

export const setMealSlotSchema = z.object({
  dayOfWeek: z.nativeEnum(DayOfWeek),
  slot: z.nativeEnum(MealSlot),
  recipeId: z.string().optional(),
  customTitle: z.string().max(100).transform(sanitizeText).optional(),
  notes: z.string().max(500).transform(sanitizeText).optional(),
}).refine((data) => data.recipeId || data.customTitle, {
  message: 'Informe um recipeId ou um customTitle para a refeição',
});

export type SetMealSlotDTO = z.input<typeof setMealSlotSchema>;

export const removeMealSlotSchema = z.object({
  dayOfWeek: z.nativeEnum(DayOfWeek),
  slot: z.nativeEnum(MealSlot),
});

export type RemoveMealSlotDTO = z.input<typeof removeMealSlotSchema>;
