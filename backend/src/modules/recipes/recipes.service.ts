import { getDb } from '../../config/firebase.js';
import { CulinaryLiteracyLevel, type UserProfile } from '../auth/auth.schema.js';
import type { CreateRecipeDTO, ListRecipesQueryDTO, Recipe, RecipeStep, UpdateRecipeDTO } from './recipes.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export interface ListRecipesResult {
  items: Recipe[];
  nextCursor: string | null;
}

export interface NextStepResult {
  finished: boolean;
  step: RecipeStep | null;
  totalSteps: number;
}

// Normaliza texto para busca por prefixo (minúsculo, sem acentuação)
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Verifica se há interseção entre dois arrays (usado no filtro de restrições/aversões)
function hasIntersection(recipeValues: string[], userValues: string[]): boolean {
  if (!recipeValues.length || !userValues.length) return false;
  const recipeSet = new Set(recipeValues.map(normalizeText));
  return userValues.some((value) => recipeSet.has(normalizeText(value)));
}

export class RecipesService {
  private collectionName = 'recipes';

  private get collection() {
    return getDb().collection(this.collectionName);
  }

  async create(dto: CreateRecipeDTO, uid: string): Promise<Recipe> {
    const now = new Date().toISOString();
    const docRef = this.collection.doc();

    const recipe: Recipe = {
      id: docRef.id,
      title: dto.title,
      titleLower: normalizeText(dto.title),
      description: dto.description,
      ingredients: dto.ingredients,
      steps: dto.steps,
      tags: dto.tags ?? [],
      allergens: dto.allergens ?? [],
      textureTags: dto.textureTags ?? [],
      difficultyLevel: dto.difficultyLevel ?? CulinaryLiteracyLevel.BEGINNER,
      estimatedTimeMinutes: dto.estimatedTimeMinutes ?? 30,
      servings: dto.servings ?? 2,
      imageUrl: dto.imageUrl,
      videoUrl: dto.videoUrl,
      nutrition: dto.nutrition,
      isOfficial: dto.isOfficial ?? true,
      authorName: dto.authorName ?? 'Tempera Oficial',
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(recipe);
    return recipe;
  }

  async getById(id: string): Promise<Recipe | null> {
    const doc = await this.collection.doc(id).get();
    if (!doc.exists) return null;
    return doc.data() as Recipe;
  }

  async update(id: string, dto: UpdateRecipeDTO): Promise<Recipe> {
    const docRef = this.collection.doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const existing = doc.data() as Recipe;
    const now = new Date().toISOString();

    const updated: Recipe = {
      ...existing,
      ...dto,
      title: dto.title ?? existing.title,
      titleLower: dto.title ? normalizeText(dto.title) : existing.titleLower,
      nutrition: dto.nutrition ? { ...existing.nutrition, ...dto.nutrition } : existing.nutrition,
      imageUrl: dto.imageUrl !== undefined ? dto.imageUrl : existing.imageUrl,
      videoUrl: dto.videoUrl !== undefined ? dto.videoUrl : existing.videoUrl,
      isOfficial: dto.isOfficial !== undefined ? dto.isOfficial : existing.isOfficial,
      authorName: dto.authorName !== undefined ? dto.authorName : existing.authorName,
      updatedAt: now,
    };

    await docRef.set(updated, { merge: true });
    return updated;
  }

  async delete(id: string): Promise<void> {
    const docRef = this.collection.doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    await docRef.delete();
  }

  /**
   * Lista/busca receitas de forma eficiente:
   * - Busca por prefixo do título via range query indexado (titleLower).
   * - Filtro por categoria/tags via array-contains-any (reduz candidatos via índice).
   * - Paginação por cursor (startAfter), evitando custo de offset.
   * - Exclusão por restrições alimentares/aversões de textura do usuário logado,
   *   aplicada em memória apenas sobre a página já reduzida pelos filtros indexados.
   */
  async list(query: ListRecipesQueryDTO, userProfile?: UserProfile | null): Promise<ListRecipesResult> {
    let ref: FirebaseFirestore.Query = this.collection.orderBy('titleLower');

    if (query.tags && query.tags.length > 0) {
      ref = ref.where('tags', 'array-contains-any', query.tags.slice(0, 10));
    }

    if (query.search) {
      const lower = normalizeText(query.search);
      ref = ref.endAt(lower + '\uf8ff');
      ref = query.cursor ? ref.startAfter(query.cursor) : ref.startAt(lower);
    } else if (query.cursor) {
      ref = ref.startAfter(query.cursor);
    }

    const pageLimit = query.limit ?? 20;
    ref = ref.limit(pageLimit);

    const snapshot = await ref.get();
    let items = snapshot.docs.map((doc) => doc.data() as Recipe);

    if (userProfile) {
      items = items.filter(
        (recipe) =>
          !hasIntersection(recipe.allergens, userProfile.dietaryRestrictions) &&
          !hasIntersection(recipe.textureTags, userProfile.textureAversions)
      );
    }

    const nextCursor = snapshot.docs.length === pageLimit ? items[items.length - 1]?.titleLower ?? null : null;

    return { items, nextCursor };
  }

  /**
   * Navegação sequencial de passos (base para comandos de voz/gestos).
   * Acesso O(n log n) apenas para ordenar os passos (n é pequeno por receita);
   * a busca do próximo passo em si é uma varredura trivial sobre esse array já ordenado.
   */
  async getNextStep(id: string, currentStep: number): Promise<NextStepResult> {
    const recipe = await this.getById(id);
    if (!recipe) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const sortedSteps = [...recipe.steps].sort((a, b) => a.order - b.order);
    const nextStep = sortedSteps.find((step) => step.order > currentStep) ?? null;

    return {
      finished: nextStep === null,
      step: nextStep,
      totalSteps: sortedSteps.length,
    };
  }
}

export const recipesService = new RecipesService();
