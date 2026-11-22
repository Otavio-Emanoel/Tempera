import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReviewsService } from './reviews.service.js';
import { InclusiveFeedbackTag } from './reviews.schema.js';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../auth/auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

describe('ReviewsService (Avaliações e Feedbacks Inclusivos)', () => {
  let reviewsService: ReviewsService;
  let mockReviewDoc: any;
  let mockReviewsCollection: any;
  let mockRecipeDoc: any;
  let mockRecipesCollection: any;
  let mockDb: any;

  const mockUser: UserProfile = {
    uid: 'user-review-123',
    email: 'chef@tempera.com.br',
    displayName: 'Chef Maria',
    photoURL: 'https://images.tempera.com/avatar.png',
    birthDate: null,
    role: UserRole.USER,
    culinaryLiteracyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    diseases: [],
    diets: [],
    dietaryRestrictions: [],
    textureAversions: [],
    favoriteIngredients: [],
    completedRecipesCount: 5,
    achievements: [],
    accessibilitySettings: {
      voiceControlEnabled: false,
      gestureControlEnabled: false,
      highContrastMode: false,
      largeFont: false,
    },
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    reviewsService = new ReviewsService();

    mockReviewDoc = {
      id: 'user-review-123',
      exists: true,
      data: vi.fn().mockReturnValue({
        id: 'user-review-123',
        recipeId: 'recipe-456',
        userId: 'user-review-123',
        userDisplayName: 'Chef Maria',
        userPhotoURL: 'https://images.tempera.com/avatar.png',
        rating: 5,
        comment: 'Excelente receita!',
        inclusiveTags: [InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS],
        photoUrl: null,
        createdAt: '2026-08-20T00:00:00Z',
        updatedAt: '2026-08-20T00:00:00Z',
      }),
      set: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      get: vi.fn(),
    };
    mockReviewDoc.get.mockResolvedValue(mockReviewDoc);

    mockReviewsCollection = {
      doc: vi.fn().mockReturnValue(mockReviewDoc),
      orderBy: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({
          get: vi.fn().mockResolvedValue({
            docs: [mockReviewDoc],
          }),
        }),
      }),
      get: vi.fn().mockResolvedValue({
        docs: [mockReviewDoc],
      }),
    };

    mockRecipeDoc = {
      id: 'recipe-456',
      exists: true,
      data: vi.fn().mockReturnValue({
        id: 'recipe-456',
        title: 'Moqueca Vegana',
      }),
      set: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue({
        exists: true,
        data: () => ({ id: 'recipe-456', title: 'Moqueca Vegana' }),
      }),
      collection: vi.fn().mockReturnValue(mockReviewsCollection),
    };

    mockRecipesCollection = {
      doc: vi.fn().mockReturnValue(mockRecipeDoc),
    };

    mockDb = {
      collection: vi.fn((name: string) => {
        if (name === 'recipes') return mockRecipesCollection;
        return { doc: vi.fn() };
      }),
    };

    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('createOrUpdateReview', () => {
    it('deve cadastrar uma avaliação e atualizar a média da receita no Firestore', async () => {
      const review = await reviewsService.createOrUpdateReview('recipe-456', mockUser, {
        rating: 5,
        comment: 'Fácil de fazer e muito gostosa!',
        inclusiveTags: [
          InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS,
          InclusiveFeedbackTag.SOFT_EASY_TEXTURE,
        ],
      });

      expect(review.userId).toBe('user-review-123');
      expect(review.rating).toBe(5);
      expect(review.inclusiveTags).toContain(InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS);
      expect(mockReviewDoc.set).toHaveBeenCalled();
      expect(mockRecipeDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          averageRating: 5,
          totalReviews: 1,
        }),
        { merge: true }
      );
    });

    it('deve lançar 404 se a receita não existir', async () => {
      mockRecipeDoc.get.mockResolvedValue({ exists: false });

      await expect(
        reviewsService.createOrUpdateReview('non-existent', mockUser, { rating: 5 })
      ).rejects.toThrow(AppError);
    });
  });

  describe('recalculateRecipeRating', () => {
    it('deve calcular corretamente a média com múltiplas avaliações (ex: 4 e 5 = 4.5)', async () => {
      const review1 = {
        data: () => ({ rating: 4, inclusiveTags: [InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS] }),
      };
      const review2 = {
        data: () => ({
          rating: 5,
          inclusiveTags: [
            InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS,
            InclusiveFeedbackTag.LACTOSE_FREE_FRIENDLY,
          ],
        }),
      };

      mockReviewsCollection.get.mockResolvedValue({
        docs: [review1, review2],
      });

      const result = await reviewsService.recalculateRecipeRating('recipe-456');

      expect(result.averageRating).toBe(4.5);
      expect(result.totalReviews).toBe(2);
      expect(result.inclusiveHighlights.length).toBeGreaterThan(0);
      expect(mockRecipeDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          averageRating: 4.5,
          totalReviews: 2,
        }),
        { merge: true }
      );
    });
  });

  describe('getReviewsSummary', () => {
    it('deve retornar resumo com distribuição de estrelas e tags mais votadas', async () => {
      const summary = await reviewsService.getReviewsSummary('recipe-456', { limit: 10 });

      expect(summary.recipeId).toBe('recipe-456');
      expect(summary.averageRating).toBe(5);
      expect(summary.starsBreakdown[5]).toBe(1);
      expect(summary.topInclusiveTags).toHaveLength(1);
      expect(summary.topInclusiveTags[0].tag).toBe(InclusiveFeedbackTag.CLEAR_FOR_BEGINNERS);
    });

    it('deve calcular estatísticas sobre todas as avaliações mesmo quando limit truncar a lista e normalizar userPhotoURL', async () => {
      const docs = [
        { data: () => ({ id: 'u1', recipeId: 'recipe-456', userId: 'u1', userDisplayName: 'A', rating: 5, inclusiveTags: [], comment: null, photoUrl: null, createdAt: '2026-08-03T00:00:00Z', updatedAt: '2026-08-03T00:00:00Z' }) },
        { data: () => ({ id: 'u2', recipeId: 'recipe-456', userId: 'u2', userDisplayName: 'B', userPhotoURL: undefined, rating: 3, inclusiveTags: [], comment: null, photoUrl: null, createdAt: '2026-08-02T00:00:00Z', updatedAt: '2026-08-02T00:00:00Z' }) },
        { data: () => ({ id: 'u3', recipeId: 'recipe-456', userId: 'u3', userDisplayName: 'C', userPhotoURL: 'https://cdn.tempera.com/u3.png', rating: 4, inclusiveTags: [], comment: null, photoUrl: null, createdAt: '2026-08-01T00:00:00Z', updatedAt: '2026-08-01T00:00:00Z' }) },
      ];

      mockReviewsCollection.orderBy.mockReturnValueOnce({
        get: vi.fn().mockResolvedValue({ docs }),
      });

      const summary = await reviewsService.getReviewsSummary('recipe-456', { limit: 2 });

      expect(summary.totalReviews).toBe(3);
      expect(summary.averageRating).toBe(4);
      expect(summary.reviews).toHaveLength(2);
      expect(summary.reviews[0].userPhotoURL).toBeNull();
      expect(summary.reviews[1].userPhotoURL).toBeNull();
    });

    it('deve hidratar userPhotoURL do perfil do usuário, converter URLs internas do emulador e coagir notas numéricas', async () => {
      const docs = [
        {
          data: () => ({
            id: 'u1',
            recipeId: 'recipe-456',
            userId: 'u1',
            userDisplayName: 'Antigo Nome',
            userPhotoURL: null,
            rating: '5',
            inclusiveTags: [],
            comment: 'Ótimo!',
            photoUrl: null,
            createdAt: '2026-08-03T00:00:00Z',
            updatedAt: '2026-08-03T00:00:00Z',
          }),
        },
        {
          data: () => ({
            id: 'u2',
            recipeId: 'recipe-456',
            userId: 'u2',
            userDisplayName: 'Ana',
            userPhotoURL: 'http://firebase-emulator:9199/v0/b/tempera.appspot.com/o/tempera%2Favatars%2Fana.webp?alt=media',
            rating: 4,
            inclusiveTags: [],
            comment: 'Bom!',
            photoUrl: null,
            createdAt: '2026-08-02T00:00:00Z',
            updatedAt: '2026-08-02T00:00:00Z',
          }),
        },
      ];

      mockReviewsCollection.orderBy.mockReturnValueOnce({
        get: vi.fn().mockResolvedValue({ docs }),
      });

      const originalCollectionImpl = mockDb.collection.getMockImplementation();
      mockDb.collection.mockImplementation((name: string) => {
        if (name === 'users') {
          return {
            doc: (uid: string) => ({
              get: vi.fn().mockResolvedValue(
                uid === 'u1'
                  ? {
                      exists: true,
                      data: () => ({
                        displayName: 'Otavio',
                        photoURL: '/api/media/tempera/avatars/otavio.webp',
                      }),
                    }
                  : { exists: false }
              ),
            }),
          };
        }
        return originalCollectionImpl ? originalCollectionImpl(name) : { doc: vi.fn() };
      });

      const summary = await reviewsService.getReviewsSummary('recipe-456', { limit: 10 });

      expect(summary.totalReviews).toBe(2);
      expect(summary.averageRating).toBe(4.5);
      expect(summary.reviews[0].userPhotoURL).toBe('/api/media/tempera/avatars/otavio.webp');
      expect(summary.reviews[0].userDisplayName).toBe('Otavio');
      expect(summary.reviews[1].userPhotoURL).toBe('/api/media/tempera/avatars/ana.webp');
    });
  });

  describe('getUserReview', () => {
    it('deve retornar a avaliação do usuário quando encontrada', async () => {
      const result = await reviewsService.getUserReview('recipe-456', 'user-review-123');
      expect(result).not.toBeNull();
      expect(result?.rating).toBe(5);
    });

    it('deve retornar null quando o usuário ainda não avaliou', async () => {
      mockReviewDoc.get.mockResolvedValue({ exists: false });
      const result = await reviewsService.getUserReview('recipe-456', 'other-user');
      expect(result).toBeNull();
    });
  });

  describe('deleteReview', () => {
    it('deve permitir que o próprio autor exclua sua avaliação', async () => {
      await reviewsService.deleteReview(
        'recipe-456',
        'user-review-123',
        'user-review-123',
        false
      );

      expect(mockReviewDoc.delete).toHaveBeenCalled();
    });

    it('deve permitir que um ADMIN exclua avaliação de qualquer usuário', async () => {
      await reviewsService.deleteReview(
        'recipe-456',
        'user-review-123',
        'admin-user',
        true
      );

      expect(mockReviewDoc.delete).toHaveBeenCalled();
    });

    it('deve bloquear usuário comum tentando excluir avaliação de outro usuário', async () => {
      await expect(
        reviewsService.deleteReview(
          'recipe-456',
          'user-review-123',
          'user-invasor',
          false
        )
      ).rejects.toThrow(AppError);
    });
  });

  describe('updateReview', () => {
    it('deve permitir ao autor atualizar sua avaliação e recalcular a média', async () => {
      const updated = await reviewsService.updateReview(
        'recipe-456',
        'user-review-123',
        'user-review-123',
        false,
        { rating: 4, comment: 'Ficou ainda melhor com menos sal.' }
      );

      expect(mockReviewDoc.set).toHaveBeenCalled();
      expect(updated.rating).toBe(4);
      expect(updated.comment).toBe('Ficou ainda melhor com menos sal.');
    });

    it('deve permitir a um ADMIN editar qualquer avaliação', async () => {
      const updated = await reviewsService.updateReview(
        'recipe-456',
        'user-review-123',
        'admin-99',
        true,
        { comment: 'Comentário moderado pela equipe.' }
      );

      expect(mockReviewDoc.set).toHaveBeenCalled();
      expect(updated.comment).toBe('Comentário moderado pela equipe.');
    });

    it('deve impedir outro usuário comum de editar avaliação alheia', async () => {
      await expect(
        reviewsService.updateReview('recipe-456', 'user-review-123', 'user-invasor', false, {
          rating: 1,
        })
      ).rejects.toThrow(AppError);
    });
  });
});
