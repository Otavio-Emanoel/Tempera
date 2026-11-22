import { getDb } from '../../config/firebase.js';
import { recipesService } from '../recipes/recipes.service.js';
import { forYouService } from '../recipes/for-you.service.js';
import { shoppingListService } from '../shopping-list/shopping-list.service.js';
import type { UserProfile } from '../auth/auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';
import {
  DayOfWeek,
  MealSlot,
  type PlannedMeal,
  type WeeklyMealPlan,
  type SetMealSlotDTO,
  type RemoveMealSlotDTO,
} from './meal-planner.schema.js';

export function createEmptyWeeklyPlan(): WeeklyMealPlan {
  const days = Object.values(DayOfWeek);
  const plan = {} as WeeklyMealPlan;

  days.forEach((day) => {
    plan[day] = {
      [MealSlot.BREAKFAST]: null,
      [MealSlot.LUNCH]: null,
      [MealSlot.SNACK]: null,
      [MealSlot.DINNER]: null,
    };
  });

  return plan;
}

export class MealPlannerService {
  private getPlannerDoc(uid: string) {
    return getDb().collection('users').doc(uid).collection('meal_planner').doc('current_week');
  }

  /**
   * Obtém o plano semanal do usuário (com slots vazios inicializados).
   */
  async getWeeklyPlan(uid: string): Promise<WeeklyMealPlan> {
    const doc = await this.getPlannerDoc(uid).get();
    const emptyPlan = createEmptyWeeklyPlan();

    if (!doc.exists) {
      return emptyPlan;
    }

    const savedPlan = doc.data() as Partial<WeeklyMealPlan>;

    // Mesclar plano salvo com estrutura padrão completa
    Object.values(DayOfWeek).forEach((day) => {
      if (savedPlan[day]) {
        emptyPlan[day] = {
          ...emptyPlan[day],
          ...savedPlan[day],
        };
      }
    });

    return emptyPlan;
  }

  /**
   * Agenda uma receita ou prato customizado em um dia e refeição específicos.
   */
  async setSlot(uid: string, dto: SetMealSlotDTO): Promise<WeeklyMealPlan> {
    let meal: PlannedMeal;
    const now = new Date().toISOString();

    if (dto.recipeId) {
      const recipe = await recipesService.getById(dto.recipeId, uid);
      if (!recipe) {
        throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
      }

      meal = {
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        recipeImageUrl: recipe.imageUrl || null,
        estimatedTimeMinutes: recipe.estimatedTimeMinutes || null,
        isCustom: false,
        notes: dto.notes || null,
        updatedAt: now,
      };
    } else {
      meal = {
        recipeId: null,
        recipeTitle: dto.customTitle!,
        recipeImageUrl: null,
        estimatedTimeMinutes: null,
        isCustom: true,
        notes: dto.notes || null,
        updatedAt: now,
      };
    }

    const currentPlan = await this.getWeeklyPlan(uid);
    currentPlan[dto.dayOfWeek][dto.slot] = meal;

    await this.getPlannerDoc(uid).set(currentPlan);
    return currentPlan;
  }

  /**
   * Remove uma refeição agendada de um slot específico.
   */
  async removeSlot(uid: string, dto: RemoveMealSlotDTO): Promise<WeeklyMealPlan> {
    const currentPlan = await this.getWeeklyPlan(uid);
    currentPlan[dto.dayOfWeek][dto.slot] = null;

    await this.getPlannerDoc(uid).set(currentPlan);
    return currentPlan;
  }

  /**
   * Gera um cardápio semanal inclusivo inteligente baseado no perfil de saúde e preferências.
   */
  async generateAiPlan(uid: string, profile: UserProfile): Promise<WeeklyMealPlan> {
    // Buscar pool de receitas elegíveis pelo ForYou (seguras contra alérgenos)
    const feed = await forYouService.getForYouFeed({ limit: 50 }, profile);
    const recipes = feed.items;

    const breakfastList = recipes.filter((r) =>
      (r.tags || []).some((t) => ['cafe-da-manha', 'café da manhã', 'panqueca', 'smoothie', 'rapido', 'rápido', 'ovos', 'frutas'].includes(t.toLowerCase()))
    );
    const lunchList = recipes.filter((r) =>
      (r.tags || []).some((t) => ['almoco', 'almoço', 'proteico', 'prato-principal', 'refeicao-completa', 'arroz', 'feijao', 'feijão', 'frango'].includes(t.toLowerCase()))
    );
    const dinnerList = recipes.filter((r) =>
      (r.tags || []).some((t) => ['jantar', 'leve', 'sopa', 'salada', 'grelhado'].includes(t.toLowerCase()))
    );
    const snackList = recipes.filter((r) =>
      (r.tags || []).some((t) => ['lanche', 'snack', 'sobremesa', 'frutas', 'rapido', 'rápido', 'smoothie', 'suco', 'doce'].includes(t.toLowerCase()))
    );

    const plan = createEmptyWeeklyPlan();
    const now = new Date().toISOString();
    const days = Object.values(DayOfWeek);

    days.forEach((day, index) => {
      const bRecipe = breakfastList[index % (breakfastList.length || 1)] || recipes[index % (recipes.length || 1)];
      const lRecipe = lunchList[index % (lunchList.length || 1)] || recipes[(index + 1) % (recipes.length || 1)];
      const sRecipe = snackList[index % (snackList.length || 1)] || recipes[(index + 3) % (recipes.length || 1)];
      const dRecipe = dinnerList[index % (dinnerList.length || 1)] || recipes[(index + 2) % (recipes.length || 1)];

      if (bRecipe) {
        plan[day][MealSlot.BREAKFAST] = {
          recipeId: bRecipe.id,
          recipeTitle: bRecipe.title,
          recipeImageUrl: bRecipe.imageUrl || null,
          estimatedTimeMinutes: bRecipe.estimatedTimeMinutes || null,
          isCustom: false,
          notes: 'Sugestão Inteligente Tempera',
          updatedAt: now,
        };
      }

      if (lRecipe) {
        plan[day][MealSlot.LUNCH] = {
          recipeId: lRecipe.id,
          recipeTitle: lRecipe.title,
          recipeImageUrl: lRecipe.imageUrl || null,
          estimatedTimeMinutes: lRecipe.estimatedTimeMinutes || null,
          isCustom: false,
          notes: 'Sugestão Inteligente Tempera',
          updatedAt: now,
        };
      }

      if (sRecipe) {
        plan[day][MealSlot.SNACK] = {
          recipeId: sRecipe.id,
          recipeTitle: sRecipe.title,
          recipeImageUrl: sRecipe.imageUrl || null,
          estimatedTimeMinutes: sRecipe.estimatedTimeMinutes || null,
          isCustom: false,
          notes: 'Sugestão Inteligente Tempera',
          updatedAt: now,
        };
      }

      if (dRecipe) {
        plan[day][MealSlot.DINNER] = {
          recipeId: dRecipe.id,
          recipeTitle: dRecipe.title,
          recipeImageUrl: dRecipe.imageUrl || null,
          estimatedTimeMinutes: dRecipe.estimatedTimeMinutes || null,
          isCustom: false,
          notes: 'Sugestão Inteligente Tempera',
          updatedAt: now,
        };
      }
    });

    await this.getPlannerDoc(uid).set(plan);
    return plan;
  }

  /**
   * Exporta todos os ingredientes do plano semanal diretamente para a Lista de Compras.
   */
  async exportToShoppingList(uid: string): Promise<{ addedItemsCount: number; recipesCount: number }> {
    const plan = await this.getWeeklyPlan(uid);
    const recipeIds = new Set<string>();

    Object.values(plan).forEach((dayPlan) => {
      Object.values(dayPlan).forEach((slotMeal) => {
        if (slotMeal?.recipeId) {
          recipeIds.add(slotMeal.recipeId);
        }
      });
    });

    let totalAdded = 0;

    for (const recipeId of recipeIds) {
      try {
        const added = await shoppingListService.addRecipeIngredients(uid, { recipeId });
        totalAdded += added.length;
      } catch {
        // Se alguma receita foi deletada, ignora e prossegue
      }
    }

    return {
      addedItemsCount: totalAdded,
      recipesCount: recipeIds.size,
    };
  }
}

export const mealPlannerService = new MealPlannerService();
