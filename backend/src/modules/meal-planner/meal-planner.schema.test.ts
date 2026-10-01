import { describe, it, expect } from 'vitest';
import {
  setMealSlotSchema,
  removeMealSlotSchema,
  DayOfWeek,
  MealSlot,
} from './meal-planner.schema.js';

describe('Meal Planner Schema (setMealSlotSchema & removeMealSlotSchema)', () => {
  describe('setMealSlotSchema', () => {
    it('deve aceitar uma refeição com recipeId existente', () => {
      const input = {
        dayOfWeek: DayOfWeek.MONDAY,
        slot: MealSlot.LUNCH,
        recipeId: 'rec_pasta_bolognese_123',
      };
      const result = setMealSlotSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.dayOfWeek).toBe(DayOfWeek.MONDAY);
        expect(result.data.slot).toBe(MealSlot.LUNCH);
        expect(result.data.recipeId).toBe('rec_pasta_bolognese_123');
      }
    });

    it('deve aceitar uma refeição customizada com customTitle e sanitizar tags HTML', () => {
      const input = {
        dayOfWeek: DayOfWeek.FRIDAY,
        slot: MealSlot.DINNER,
        customTitle: 'Pizza de Sexta <b>Especial</b>',
        notes: '<script>alert("xss")</script>Sem cebola por favor',
      };
      const result = setMealSlotSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.customTitle).not.toContain('<b>');
        expect(result.data.notes).not.toContain('<script>');
        expect(result.data.notes).toContain('Sem cebola por favor');
      }
    });

    it('deve rejeitar se nem recipeId nem customTitle forem informados', () => {
      const input = {
        dayOfWeek: DayOfWeek.WEDNESDAY,
        slot: MealSlot.BREAKFAST,
      };
      const result = setMealSlotSchema.safeParse(input);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('Informe um recipeId ou um customTitle');
      }
    });

    it('deve rejeitar dias da semana ou slots inválidos', () => {
      const invalidDay = {
        dayOfWeek: 'funday',
        slot: MealSlot.LUNCH,
        customTitle: 'Almoço',
      };
      expect(setMealSlotSchema.safeParse(invalidDay).success).toBe(false);

      const invalidSlot = {
        dayOfWeek: DayOfWeek.MONDAY,
        slot: 'midnight_snack',
        customTitle: 'Lanche',
      };
      expect(setMealSlotSchema.safeParse(invalidSlot).success).toBe(false);
    });
  });

  describe('removeMealSlotSchema', () => {
    it('deve validar parâmetros de remoção corretamente', () => {
      const valid = {
        dayOfWeek: DayOfWeek.SUNDAY,
        slot: MealSlot.DINNER,
      };
      const result = removeMealSlotSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('deve rejeitar remoção com valores inválidos', () => {
      const invalid = {
        dayOfWeek: 'ontem',
        slot: 'sobremesa',
      };
      const result = removeMealSlotSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });
});
