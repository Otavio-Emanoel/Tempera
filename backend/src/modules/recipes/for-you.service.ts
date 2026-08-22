import { getDb } from '../../config/firebase.js';
import type { UserProfile } from '../auth/auth.schema.js';
import type { ForYouQueryDTO, ForYouRecipeItem, Recipe } from './recipes.schema.js';

// Normaliza texto para comparações
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Verifica se há interseção entre dois arrays
function hasIntersection(recipeValues: string[], userValues: string[]): boolean {
  if (!recipeValues?.length || !userValues?.length) return false;
  const recipeSet = new Set(recipeValues.map(normalizeText));
  return userValues.some((value) => recipeSet.has(normalizeText(value)));
}

export type TimeOfDay = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface TimeContext {
  period: TimeOfDay;
  label: string;
  targetTags: string[];
}

export class ForYouService {
  private collectionName = 'recipes';

  private get collection() {
    return getDb().collection(this.collectionName);
  }

  /**
   * Determina o contexto de horário baseado na hora informada (ou hora atual do servidor).
   */
  getTimeContext(hour?: number): TimeContext {
    const currentHour = hour !== undefined ? hour : new Date().getHours();

    if (currentHour >= 5 && currentHour < 10.5) {
      return {
        period: 'breakfast',
        label: 'Perfeito para o seu Café da Manhã ☕',
        targetTags: ['cafe-da-manha', 'smoothie', 'panqueca', 'rapido', 'ovos', 'paes', 'frutas'],
      };
    }

    if (currentHour >= 10.5 && currentHour < 14.5) {
      return {
        period: 'lunch',
        label: 'Ideal para o seu Almoço 🍲',
        targetTags: ['almoco', 'proteico', 'prato-principal', 'refeicao-completa', 'arroz', 'feijao', 'massa', 'frango'],
      };
    }

    if (currentHour >= 14.5 && currentHour < 18) {
      return {
        period: 'snack',
        label: 'Excelente para o Lanche da Tarde 🥪',
        targetTags: ['lanche', 'snack', 'doce-saudavel', 'frutas', 'sobremesa', 'rapido'],
      };
    }

    return {
      period: 'dinner',
      label: 'Ótimo para o seu Jantar 🌙',
      targetTags: ['jantar', 'leve', 'sopa', 'rapido', 'salada', 'grelhado'],
    };
  }

  /**
   * Calcula a pontuação de afinidade de uma receita com o perfil do usuário e o momento do dia.
   */
  calculateScore(recipe: Recipe, profile?: UserProfile | null, timeContext?: TimeContext): { score: number; reason: string } {
    let score = 50;
    const reasons: string[] = [];

    const context = timeContext || this.getTimeContext();

    // 1. Fator Momento do Dia (+30 pontos)
    const matchesTime = recipe.tags.some((tag) =>
      context.targetTags.map(normalizeText).includes(normalizeText(tag))
    );
    if (matchesTime) {
      score += 30;
      reasons.push(context.label);
    }

    if (profile) {
      // 2. Fator Ingredientes Favoritos (+15 pontos por ingrediente que coincide)
      if (profile.favoriteIngredients?.length) {
        const recipeIngredientNames = recipe.ingredients.map((i) => normalizeText(i.name));
        const matchedFavorites = profile.favoriteIngredients.filter((fav) =>
          recipeIngredientNames.some((ing) => ing.includes(normalizeText(fav)))
        );

        if (matchedFavorites.length > 0) {
          score += matchedFavorites.length * 15;
          reasons.push(`Contém ${matchedFavorites[0]}, que você adora! 💛`);
        }
      }

      // 3. Fator Nível de Habilidade (+15 pontos)
      if (recipe.difficultyLevel === profile.culinaryLiteracyLevel) {
        score += 15;
        if (reasons.length === 0) {
          reasons.push('Adequado ao seu nível culinário');
        }
      }

      // 4. Fator Tempo Desejado (+15 pontos)
      if (profile.preferredCookingTime) {
        const pref = normalizeText(profile.preferredCookingTime);
        const time = recipe.estimatedTimeMinutes || 30;
        if (pref.includes('15') && time <= 20) {
          score += 15;
          reasons.push('Preparo ultra rápido ⚡');
        } else if (pref.includes('30') && time <= 35) {
          score += 15;
          reasons.push('Fica pronto em menos de 30 min ⏱️');
        }
      }
    }

    // 5. Fator Multimídia / Reels (+10 pontos para receitas com vídeo)
    const hasVideo = Boolean(recipe.videoUrl || recipe.steps.some((s) => Boolean(s.videoUrl)));
    if (hasVideo) {
      score += 10;
    }

    // 6. Fator Jitter / Dinamismo (Variação suave de -3 a +3 para nunca ficar 100% igual)
    const jitter = Math.floor(Math.random() * 7) - 3;
    score += jitter;

    const mainReason = reasons.length > 0 ? reasons[0] : 'Recomendado para você';

    return { score, reason: mainReason };
  }

  /**
   * Obtém o feed personalizado "ForYou" com receitas ranqueadas sob medida.
   */
  async getForYouFeed(
    dto: ForYouQueryDTO,
    profile?: UserProfile | null
  ): Promise<{ items: ForYouRecipeItem[]; timePeriod: TimeOfDay; timeLabel: string }> {
    const timeContext = this.getTimeContext(dto.clientHour);

    // Buscar amostra de receitas no Firestore (até 100 documentos)
    const snapshot = await this.collection.limit(100).get();
    const allRecipes = snapshot.docs.map((doc) => doc.data() as Recipe);

    // 1. Filtrar estritamente restrições alimentares e aversões de textura
    let eligible = allRecipes;
    if (profile) {
      eligible = allRecipes.filter(
        (recipe) =>
          !hasIntersection(recipe.allergens, profile.dietaryRestrictions) &&
          !hasIntersection(recipe.textureTags, profile.textureAversions)
      );
    }

    // 2. Calcular pontuação de cada receita
    const scoredItems: ForYouRecipeItem[] = eligible.map((recipe) => {
      const { score, reason } = this.calculateScore(recipe, profile, timeContext);
      return {
        ...recipe,
        matchScore: score,
        recommendationReason: reason,
      };
    });

    // 3. Ordenar por score descendente
    scoredItems.sort((a, b) => b.matchScore - a.matchScore);

    // 4. Retornar os top N itens solicitados
    const limit = dto.limit || 20;
    const items = scoredItems.slice(0, limit);

    return {
      items,
      timePeriod: timeContext.period,
      timeLabel: timeContext.label,
    };
  }
}

export const forYouService = new ForYouService();
