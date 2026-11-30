import { getDb } from '../../config/firebase.js';
import { CulinaryLiteracyLevel, type UserProfile } from '../auth/auth.schema.js';
import type { CreateRecipeDTO, ListRecipesQueryDTO, Recipe, RecipeStep, UpdateRecipeDTO } from './recipes.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export interface ListRecipesResult {
  items: Recipe[];
  nextCursor: string | null;
}

export interface MatchedRecipeItem extends Recipe {
  matchedIngredients: string[];
  missingIngredients: string[];
  matchPercentage: number;
  matchedCount: number;
}

export interface MatchRecipesResult {
  matchedFromDatabase: true;
  searchedIngredients: string[];
  items: MatchedRecipeItem[];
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

  /**
   * Cria uma nova receita no sistema.
   * Regra de segurança: Apenas administradores podem criar receitas com selo oficial (isOfficial: true).
   */
  async create(
    dto: CreateRecipeDTO,
    uid: string,
    isAdmin: boolean = false,
    authorDisplayName?: string | null
  ): Promise<Recipe> {
    const now = new Date().toISOString();
    const docRef = this.collection.doc();

    const isOfficial = isAdmin ? (dto.isOfficial ?? true) : false;
    const authorName = isAdmin
      ? (dto.authorName ?? 'Tempera Oficial')
      : (authorDisplayName || 'Membro Tempera');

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
      imageUrl: dto.imageUrl ?? null,
      images: dto.images ?? [],
      videoUrl: dto.videoUrl ?? null,
      videos: dto.videos ?? [],
      ...(dto.nutrition ? { nutrition: dto.nutrition } : {}),
      isOfficial,
      authorName,
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(recipe);
    return recipe;
  }

  async getById(id: string, requesterUid?: string): Promise<Recipe | null> {
    const doc = await this.collection.doc(id).get();
    if (doc.exists) return doc.data() as Recipe;

    // Se não encontrou no catálogo global, busca no histórico de IA do usuário
    if (requesterUid) {
      try {
        const aiDoc = await getDb()
          .collection('users')
          .doc(requesterUid)
          .collection('ai_recipes')
          .doc(id)
          .get();

        if (aiDoc.exists) {
          const aiData = aiDoc.data() as any;
          const adapted = this.mapAiRecipeToRecipe(aiData, requesterUid);
          await this.collection.doc(id).set(adapted).catch(() => {});
          return adapted;
        }
      } catch (err) {
        console.warn('Erro ao buscar receita de IA por usuário:', err);
      }
    }

    // Busca alternativa em collectionGroup('ai_recipes') caso seja acessada diretamente por ID
    try {
      const groupSnap = await getDb()
        .collectionGroup('ai_recipes')
        .where('id', '==', id)
        .limit(1)
        .get();

      if (!groupSnap.empty) {
        const aiData = groupSnap.docs[0].data() as any;
        const adapted = this.mapAiRecipeToRecipe(aiData, requesterUid);
        await this.collection.doc(id).set(adapted).catch(() => {});
        return adapted;
      }
    } catch {
      // Ignora erro se índice collectionGroup não estiver configurado no Firestore
    }

    return null;
  }

  private mapAiRecipeToRecipe(data: any, requesterUid?: string): Recipe {
    const now = new Date().toISOString();
    return {
      id: data.id,
      title: data.title || 'Receita Personalizada da IA',
      titleLower: normalizeText(data.title || ''),
      description: data.description || 'Receita personalizada criada pelo Chef Nano com IA.',
      ingredients: (data.ingredients || []).map((i: any) => ({
        name: i.name,
        quantity: i.quantity || 'A gosto',
      })),
      steps: (data.steps || []).map((s: any, idx: number) => ({
        order: typeof s.order === 'number' && s.order > 0 && !(data.steps || []).some((item: any) => item?.order === 0)
          ? s.order
          : idx + 1,
        instruction: s.instruction,
        estimatedTimeMinutes: s.estimatedTimeMinutes || 5,
      })),
      tags: data.tags || ['IA Tempera', 'Geladeira Inteligente'],
      allergens: [],
      textureTags: [],
      difficultyLevel: data.difficultyLevel || CulinaryLiteracyLevel.BEGINNER,
      estimatedTimeMinutes: data.estimatedTimeMinutes || 20,
      servings: 2,
      imageUrl: data.imageUrl || null,
      images: data.images || [],
      videoUrl: data.videoUrl || null,
      videos: data.videos || [],
      nutrition: data.nutrition,
      isOfficial: false,
      authorName: 'Chef Nano (IA)',
      createdBy: data.createdBy || requesterUid || '',
      createdAt: data.createdAt || now,
      updatedAt: data.updatedAt || now,
    };
  }

  /**
   * Atualiza uma receita existente.
   * Regra de segurança (Broken Access Control):
   * Usuários normais só podem editar receitas criadas por eles mesmos (createdBy === requesterUid).
   * Administradores têm permissão para moderar e editar qualquer receita.
   */
  async update(
    id: string,
    dto: UpdateRecipeDTO,
    requesterUid: string,
    isAdmin: boolean = false
  ): Promise<Recipe> {
    const docRef = this.collection.doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const existing = doc.data() as Recipe;

    if (!isAdmin && existing.createdBy !== requesterUid) {
      throw AppError.forbidden(
        'Acesso negado. Você só tem permissão para editar as receitas criadas por você.',
        ErrorCode.AUTH_FORBIDDEN_ADMIN
      );
    }

    const now = new Date().toISOString();

    const updated: Recipe = {
      ...existing,
      ...dto,
      title: dto.title ?? existing.title,
      titleLower: dto.title ? normalizeText(dto.title) : existing.titleLower,
      nutrition: dto.nutrition ? { ...existing.nutrition, ...dto.nutrition } : existing.nutrition,
      imageUrl: dto.imageUrl !== undefined ? dto.imageUrl : existing.imageUrl,
      images: dto.images !== undefined ? dto.images : (existing.images ?? []),
      videoUrl: dto.videoUrl !== undefined ? dto.videoUrl : existing.videoUrl,
      videos: dto.videos !== undefined ? dto.videos : (existing.videos ?? []),
      isOfficial: isAdmin ? (dto.isOfficial !== undefined ? dto.isOfficial : existing.isOfficial) : existing.isOfficial,
      authorName: isAdmin ? (dto.authorName !== undefined ? dto.authorName : existing.authorName) : existing.authorName,
      updatedAt: now,
    };

    await docRef.set(updated, { merge: true });
    return updated;
  }

  private async cleanupUserRecipeRefs(uid: string, recipeId: string): Promise<void> {
    try {
      const db = getDb();
      if (!db || typeof db.collection !== 'function') return;
      const userDocRef = db.collection('users').doc(uid);
      if (typeof (userDocRef as any)?.collection !== 'function') return;

      await Promise.all([
        (userDocRef as any).collection('favorites').doc(recipeId).delete().catch(() => {}),
        (userDocRef as any).collection('ai_recipes').doc(recipeId).delete().catch(() => {}),
      ]);
    } catch {
      // Limpeza best-effort de referências auxiliares do usuário
    }
  }

  /**
   * Remove uma receita do sistema.
   * Regra de segurança: Apenas o criador da receita ou administradores podem excluí-la.
   */
  async delete(id: string, requesterUid: string, isAdmin: boolean = false): Promise<void> {
    const docRef = this.collection.doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      try {
        const db = getDb();
        if (db && typeof db.collection === 'function') {
          const userDocRef = db.collection('users').doc(requesterUid);
          if (typeof (userDocRef as any)?.collection === 'function') {
            const aiDocRef = (userDocRef as any).collection('ai_recipes').doc(id);
            const aiDoc = await aiDocRef.get();
            if (aiDoc.exists) {
              await this.cleanupUserRecipeRefs(requesterUid, id);
              return;
            }
          }
        }
      } catch {
        // Segue para erro 404 padrão
      }
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const existing = doc.data() as Recipe;

    if (!isAdmin && existing.createdBy !== requesterUid) {
      throw AppError.forbidden(
        'Acesso negado. Você só tem permissão para excluir as receitas criadas por você.',
        ErrorCode.AUTH_FORBIDDEN_ADMIN
      );
    }

    // Exclusão em cascata da subcoleção reviews antes de excluir o documento raiz
    if (typeof (docRef as any).collection === 'function') {
      const reviewsSnap = await (docRef as any).collection('reviews').get();
      if (reviewsSnap?.docs?.length > 0) {
        const db = getDb();
        if (typeof db.batch === 'function') {
          const batch = db.batch();
          reviewsSnap.docs.forEach((revDoc: any) => batch.delete(revDoc.ref));
          await batch.commit();
        } else {
          await Promise.all(reviewsSnap.docs.map((revDoc: any) => revDoc.ref.delete()));
        }
      }
    }

    await docRef.delete();

    const uidsToClean = Array.from(
      new Set([requesterUid, existing.createdBy].filter((uid): uid is string => Boolean(uid)))
    );
    await Promise.all(uidsToClean.map((uid) => this.cleanupUserRecipeRefs(uid, id)));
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

    const lastDoc = snapshot.docs[snapshot.docs.length - 1];
    const nextCursor = snapshot.docs.length === pageLimit && lastDoc ? (lastDoc.data() as Recipe).titleLower ?? null : null;

    return { items, nextCursor };
  }

  /**
   * Lista as receitas criadas por um usuário específico (mais recentes primeiro).
   */
  async listByCreator(uid: string, limit: number = 50): Promise<Recipe[]> {
    let items: Recipe[] = [];
    try {
      const snapshot = await this.collection
        .where('createdBy', '==', uid)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();
      items = snapshot.docs.map((doc) => doc.data() as Recipe);
    } catch {
      const snapshot = await this.collection.where('createdBy', '==', uid).limit(limit).get();
      items = snapshot.docs
        .map((doc) => doc.data() as Recipe)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
    return items;
  }

  /**
   * Busca receitas reais cadastradas no banco de dados que contenham os ingredientes informados.
   */
  async matchByIngredients(
    ingredients: string[],
    userProfile?: UserProfile | null,
    limit: number = 10
  ): Promise<MatchRecipesResult> {
    const cleanedSearched = Array.from(
      new Set(ingredients.map((item) => item.trim()).filter(Boolean))
    );

    const normalizeToken = (val: string) => {
      const norm = normalizeText(val)
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return norm.length > 3 && norm.endsWith('s') ? norm.slice(0, -1) : norm;
    };

    const searchedPairs = cleanedSearched.map((raw) => ({
      raw,
      norm: normalizeToken(raw),
    }));

    const snapshot = await this.collection.limit(120).get();
    let recipes = snapshot.docs.map((doc) => doc.data() as Recipe);

    if (userProfile) {
      recipes = recipes.filter(
        (recipe) =>
          !hasIntersection(recipe.allergens, userProfile.dietaryRestrictions) &&
          !hasIntersection(recipe.textureTags, userProfile.textureAversions)
      );
    }

    const matches: MatchedRecipeItem[] = [];

    for (const recipe of recipes) {
      const recipeIngredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
      if (recipeIngredients.length === 0) continue;

      const matchedIngredients: string[] = [];
      const missingIngredients: string[] = [];

      for (const ing of recipeIngredients) {
        const ingNorm = normalizeToken(ing.name || '');
        if (!ingNorm) continue;
        const isMatched = searchedPairs.some(
          ({ norm }) => norm && (ingNorm.includes(norm) || norm.includes(ingNorm))
        );
        if (isMatched) {
          matchedIngredients.push(ing.name);
        } else {
          missingIngredients.push(ing.name);
        }
      }

      if (matchedIngredients.length === 0) continue;

      const matchedCount = matchedIngredients.length;
      const matchPercentage = Math.round((matchedCount / recipeIngredients.length) * 100);

      matches.push({
        ...recipe,
        matchedIngredients,
        missingIngredients,
        matchPercentage,
        matchedCount,
      });
    }

    const difficultyRank: Record<string, number> = {
      [CulinaryLiteracyLevel.BEGINNER]: 1,
      [CulinaryLiteracyLevel.INTERMEDIATE]: 2,
      [CulinaryLiteracyLevel.ADVANCED]: 3,
    };

    matches.sort((a, b) => {
      const missingDiff = a.missingIngredients.length - b.missingIngredients.length;
      if (missingDiff !== 0) return missingDiff;
      if (b.matchPercentage !== a.matchPercentage) return b.matchPercentage - a.matchPercentage;
      if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
      const diffRank =
        (difficultyRank[a.difficultyLevel] ?? 2) - (difficultyRank[b.difficultyLevel] ?? 2);
      if (diffRank !== 0) return diffRank;
      const timeDiff = (a.estimatedTimeMinutes ?? 30) - (b.estimatedTimeMinutes ?? 30);
      if (timeDiff !== 0) return timeDiff;
      return (b.averageRating ?? 0) - (a.averageRating ?? 0);
    });

    return {
      matchedFromDatabase: true,
      searchedIngredients: cleanedSearched,
      items: matches.slice(0, limit),
    };
  }

  /**
   * Navegação sequencial de passos (base para comandos de voz/gestos).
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
