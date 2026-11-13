import { getDb } from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';
import type { UserProfile } from '../auth/auth.schema.js';
import {
  type CreateReviewDTO,
  type ListReviewsQueryDTO,
  type RecipeReview,
  type RecipeReviewsSummary,
  InclusiveFeedbackTag,
  INCLUSIVE_TAG_LABELS,
  normalizeInclusiveTag,
} from './reviews.schema.js';

export class ReviewsService {
  private getRecipeDoc(recipeId: string) {
    return getDb().collection('recipes').doc(recipeId);
  }

  private getReviewsCollection(recipeId: string) {
    return this.getRecipeDoc(recipeId).collection('reviews');
  }

  private normalizeReviewDoc(data: Partial<RecipeReview>): RecipeReview {
    return {
      ...(data as RecipeReview),
      userPhotoURL: data.userPhotoURL ?? null,
    };
  }

  /**
   * Recalcula a média, o total e os destaques inclusivos da receita no Firestore.
   */
  async recalculateRecipeRating(recipeId: string): Promise<{ averageRating: number; totalReviews: number; inclusiveHighlights: string[] }> {
    const recipeDocRef = this.getRecipeDoc(recipeId);
    const recipeSnap = await recipeDocRef.get();
    if (!recipeSnap.exists) {
      return { averageRating: 0, totalReviews: 0, inclusiveHighlights: [] };
    }

    const snapshot = await this.getReviewsCollection(recipeId).get();
    const reviews = snapshot.docs.map((doc) => doc.data() as RecipeReview);

    const totalReviews = reviews.length;
    let averageRating = 0;

    const tagCounts: Record<string, number> = {};

    if (totalReviews > 0) {
      const sum = reviews.reduce((acc, r) => acc + (typeof r.rating === 'number' && !Number.isNaN(r.rating) ? r.rating : 0), 0);
      averageRating = Math.round((sum / totalReviews) * 10) / 10; // 1 casa decimal (ex: 4.8)

      // Contabilizar tags inclusivas
      reviews.forEach((r) => {
        (r.inclusiveTags || []).forEach((tag) => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });
    }

    // Obter as até 3 tags inclusivas mais votadas
    const sortedTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([tag]) => INCLUSIVE_TAG_LABELS[tag as InclusiveFeedbackTag] || tag);

    // Atualizar no documento pai da receita
    await recipeDocRef.set(
      {
        averageRating,
        totalReviews,
        inclusiveHighlights: sortedTags,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return { averageRating, totalReviews, inclusiveHighlights: sortedTags };
  }

  /**
   * Cria ou atualiza a avaliação do usuário logado para uma receita específica.
   */
  async createOrUpdateReview(
    recipeId: string,
    userProfile: UserProfile,
    dto: CreateReviewDTO
  ): Promise<RecipeReview> {
    const recipeSnapshot = await this.getRecipeDoc(recipeId).get();
    if (!recipeSnapshot.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const reviewDocRef = this.getReviewsCollection(recipeId).doc(userProfile.uid);
    const existingDoc = await reviewDocRef.get();

    const now = new Date().toISOString();
    const isEditing = existingDoc.exists;
    const existingData = isEditing ? (existingDoc.data() as RecipeReview) : null;

    const review: RecipeReview = {
      id: userProfile.uid,
      recipeId,
      userId: userProfile.uid,
      userDisplayName: userProfile.displayName || 'Membro Tempera',
      userPhotoURL: userProfile.photoURL || null,
      rating: dto.rating,
      comment: dto.comment || null,
      inclusiveTags: (dto.inclusiveTags ? dto.inclusiveTags.map((t) => normalizeInclusiveTag(t)) : []) as InclusiveFeedbackTag[],
      photoUrl: dto.photoUrl || null,
      createdAt: existingData?.createdAt || now,
      updatedAt: now,
    };

    await reviewDocRef.set(review);

    // Recalcular média automaticamente
    await this.recalculateRecipeRating(recipeId);

    return review;
  }

  /**
   * Obtém o resumo com estatísticas e lista de avaliações de uma receita.
   */
  async getReviewsSummary(
    recipeId: string,
    query: ListReviewsQueryDTO
  ): Promise<RecipeReviewsSummary> {
    const recipeSnapshot = await this.getRecipeDoc(recipeId).get();
    if (!recipeSnapshot.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.RECIPE_NOT_FOUND);
    }

    const limit = query.limit || 20;
    const orderedQuery = this.getReviewsCollection(recipeId).orderBy('createdAt', 'desc');
    const snapshot = await (typeof (orderedQuery as any).get === 'function'
      ? (orderedQuery as any).get()
      : orderedQuery.limit(limit).get());

    const allReviews = snapshot.docs.map((doc: any) =>
      this.normalizeReviewDoc(doc.data() as RecipeReview)
    );
    const totalReviews = allReviews.length;

    const starsBreakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const tagCounts: Record<InclusiveFeedbackTag, number> = {
      [InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS]: 0,
      [InclusiveFeedbackTag.SOFT_EASY_TEXTURE]: 0,
      [InclusiveFeedbackTag.CRISPY_TEXTURE]: 0,
      [InclusiveFeedbackTag.LACTOSE_FREE_FRIENDLY]: 0,
      [InclusiveFeedbackTag.GLUTEN_FREE_FRIENDLY]: 0,
      [InclusiveFeedbackTag.LOW_SODIUM]: 0,
      [InclusiveFeedbackTag.MOTOR_ACCESSIBLE]: 0,
      [InclusiveFeedbackTag.QUICK_AND_EASY]: 0,
    };

    let ratingSum = 0;

    allReviews.forEach((r: RecipeReview) => {
      ratingSum += r.rating;
      const roundedStar = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      starsBreakdown[roundedStar] = (starsBreakdown[roundedStar] || 0) + 1;

      r.inclusiveTags?.forEach((tag) => {
        if (tagCounts[tag] !== undefined) {
          tagCounts[tag] += 1;
        }
      });
    });

    const averageRating = totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0;

    const topInclusiveTags = Object.entries(tagCounts)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({
        tag: tag as InclusiveFeedbackTag,
        label: INCLUSIVE_TAG_LABELS[tag as InclusiveFeedbackTag],
        count,
      }));

    return {
      recipeId,
      averageRating,
      totalReviews,
      starsBreakdown,
      topInclusiveTags,
      reviews: allReviews.slice(0, limit),
    };
  }

  /**
   * Obtém a avaliação do próprio usuário autenticado para a receita.
   */
  async getUserReview(recipeId: string, uid: string): Promise<RecipeReview | null> {
    const doc = await this.getReviewsCollection(recipeId).doc(uid).get();
    if (!doc.exists) return null;
    return this.normalizeReviewDoc(doc.data() as RecipeReview);
  }

  /**
   * Remove a avaliação do usuário (ou por um Admin) e recalcula a média.
   */
  async deleteReview(recipeId: string, targetUid: string, requesterUid: string, isAdmin: boolean): Promise<void> {
    if (targetUid !== requesterUid && !isAdmin) {
      throw AppError.forbidden('Você não tem permissão para excluir esta avaliação.', ErrorCode.AUTH_FORBIDDEN_ADMIN);
    }

    const docRef = this.getReviewsCollection(recipeId).doc(targetUid);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw AppError.notFound('Avaliação não encontrada.', ErrorCode.NOT_FOUND);
    }

    await docRef.delete();
    await this.recalculateRecipeRating(recipeId);
  }
}

export const reviewsService = new ReviewsService();
