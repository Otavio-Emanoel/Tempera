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
