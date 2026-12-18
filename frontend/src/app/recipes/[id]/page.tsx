'use client';

import React, { useState, useEffect, use, useMemo } from 'react';
import AppHeader from '../../../components/layout/AppHeader';
import ApiStatusBanner from '../../../components/layout/ApiStatusBanner';
import RecipeVideoModal from '../../../components/recipes/RecipeVideoModal';
import RecipeDetailHero from '../../../components/recipes/detail/RecipeDetailHero';
import RecipeIngredientsPanel from '../../../components/recipes/detail/RecipeIngredientsPanel';
import RecipeStepsAndReviewsPanel from '../../../components/recipes/detail/RecipeStepsAndReviewsPanel';
import { api } from '../../../services/api';
import { useSessionGate } from '../../../hooks/useSessionGate';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import type { Recipe, Review, ReviewsSummary } from '../../../types/api';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

interface PageProps {
  params: Promise<{ id: string }>;
}

function computeUpdatedReviewsSummary(
  prev: ReviewsSummary | null,
  newReview: Review,
  recipeId: string
): ReviewsSummary {
  const baseReviews = prev?.reviews || [];
  const prevTotal = prev?.totalReviews ?? baseReviews.length;
  const prevAverage = Number(prev?.averageRating) || 0;
  const newRating = Number(newReview.rating) || 0;

  const existingIndex = baseReviews.findIndex(
    (review) =>
      (newReview.userId && review.userId === newReview.userId) ||
      review.id === newReview.id
  );

  const nextReviews =
    existingIndex >= 0
      ? baseReviews.map((review, index) => (index === existingIndex ? newReview : review))
      : [newReview, ...baseReviews];

  let nextTotal = prevTotal;
  let nextAverage = newRating;

  if (existingIndex >= 0 && prevTotal > 0) {
    const oldRating = Number(baseReviews[existingIndex].rating) || 0;
    const adjustedSum = prevAverage * prevTotal - oldRating + newRating;
    nextTotal = prevTotal;
    nextAverage = Math.round((adjustedSum / prevTotal) * 10) / 10;
  } else {
    nextTotal = prevTotal + 1;
    const adjustedSum = prevAverage * prevTotal + newRating;
    nextAverage = nextTotal > 0 ? Math.round((adjustedSum / nextTotal) * 10) / 10 : 0;
  }

  return {
    recipeId,
    averageRating: nextAverage,
    totalReviews: nextTotal,
    starsBreakdown: prev?.starsBreakdown || {},
    topInclusiveTags: prev?.topInclusiveTags || [],
    reviews: nextReviews,
  };
}

function computeDeletedReviewsSummary(
  prev: ReviewsSummary | null,
  deletedReview: Review,
  recipeId: string
): ReviewsSummary {
  const baseReviews = prev?.reviews || [];
  const nextReviews = baseReviews.filter(
    (review) =>
      review.id !== deletedReview.id &&
      (!deletedReview.userId || review.userId !== deletedReview.userId)
  );
  const prevTotal = prev?.totalReviews ?? baseReviews.length;
  const prevAverage = Number(prev?.averageRating) || 0;
  const nextTotal = Math.max(0, prevTotal - 1);

  let nextAverage = 0;
  if (nextReviews.length > 0 && nextTotal === nextReviews.length) {
    const sum = nextReviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    nextAverage = Math.round((sum / nextTotal) * 10) / 10;
  } else if (nextTotal > 0) {
    const adjustedSum = Math.max(0, prevAverage * prevTotal - (Number(deletedReview.rating) || 0));
    nextAverage = Math.round((adjustedSum / nextTotal) * 10) / 10;
  }

  return {
    recipeId,
    averageRating: nextAverage,
    totalReviews: nextTotal,
    starsBreakdown: prev?.starsBreakdown || {},
    topInclusiveTags: prev?.topInclusiveTags || [],
    reviews: nextReviews,
  };
}

export default function RecipeDetailPage({ params }: PageProps) {
  const gate = useSessionGate('guest-or-auth');
  const resolvedParams = use(params);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [reviewsSummary, setReviewsSummary] = useState<ReviewsSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeVideo, setActiveVideo] = useState<{ url: string; title: string } | null>(null);

  const allImages = useMemo(() => {
    if (!recipe) return [];
    const list = [recipe.imageUrl, ...(recipe.images || [])]
      .map((url) => resolveMediaUrl(url))
      .filter((url): url is string => Boolean(url && url.trim().length > 0));
    return Array.from(new Set(list));
  }, [recipe]);

  const summaryCount = reviewsSummary?.totalReviews ?? 0;
  const summaryAverage = Number(reviewsSummary?.averageRating) || 0;
  const recipeCount = recipe?.totalReviews ?? 0;
  const recipeAverage = Number(recipe?.averageRating) || 0;

  const ratingLabel =
    reviewsSummary !== null
      ? summaryCount > 0 && summaryAverage > 0
        ? `${summaryAverage.toFixed(1)} (${summaryCount} ${summaryCount === 1 ? 'avaliação' : 'avaliações'})`
        : 'Sem avaliações'
      : recipeCount > 0 && recipeAverage > 0
        ? `${recipeAverage.toFixed(1)} (${recipeCount} ${recipeCount === 1 ? 'avaliação' : 'avaliações'})`
        : 'Sem avaliações';

  useEffect(() => {
    const loadRecipeData = async () => {
      setIsLoading(true);
      try {
        const data = await api.recipes.getById(resolvedParams.id);
        setRecipe(data);
      } catch {
        const mockItem = MOCK_RECIPES.find((r) => r.id === resolvedParams.id) || MOCK_RECIPES[0];
        const adapted: Recipe = {
          id: mockItem.id,
          title: mockItem.title,
          description: mockItem.description,
          country: mockItem.country,
          sourceUrl: mockItem.sourceUrl,
          difficultyLevel: mockItem.difficulty === 'Fácil' ? 'BEGINNER' : 'INTERMEDIATE',
          estimatedTimeMinutes: parseInt(mockItem.time) || 25,
          servings: mockItem.servings || 2,
          imageUrl: mockItem.imageUrl,
          images: mockItem.images || [],
          videoUrl: mockItem.videoUrl,
          videos: mockItem.videos || [],
          tags: mockItem.tags,
          isOfficial: true,
          authorName: mockItem.author.name,
          nutrition: {
            calories: mockItem.calories,
            carbs: mockItem.nutrition.carbs,
            protein: mockItem.nutrition.protein,
            fat: mockItem.nutrition.fat,
            fiber: mockItem.nutrition.fiber,
          },
          ingredients: mockItem.ingredients.map((i) => ({ name: i.item, quantity: i.amount })),
          steps: mockItem.steps.map((s) => ({
            order: s.stepNumber,
            instruction: s.description,
            estimatedTimeMinutes: 5,
          })),
        };
        setRecipe(adapted);
      }

      try {
        const reviews = await api.reviews.getSummary(resolvedParams.id);
        setReviewsSummary(reviews);
      } catch {
        const mockItem = MOCK_RECIPES.find((item) => item.id === resolvedParams.id) || MOCK_RECIPES[0];
        setReviewsSummary({
          recipeId: resolvedParams.id,
          averageRating: mockItem.rating,
          totalReviews: mockItem.reviewsCount,
          starsBreakdown: mockItem.rating > 0 ? { [Math.round(mockItem.rating)]: mockItem.reviewsCount } : {},
          topInclusiveTags: [],
          reviews: [],
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (gate.status !== 'authenticated' && gate.status !== 'guest') return;
    loadRecipeData();
  }, [resolvedParams.id, gate.status]);

  const handleReviewSubmitted = async (newReview: Review) => {
    const optimisticSummary = computeUpdatedReviewsSummary(
      reviewsSummary,
      newReview,
      resolvedParams.id
    );
    setReviewsSummary(optimisticSummary);
    setRecipe((prev) =>
      prev
        ? {
            ...prev,
            averageRating: optimisticSummary.averageRating,
            totalReviews: optimisticSummary.totalReviews,
          }
        : prev
    );

    try {
      const freshSummary = await api.reviews.getSummary(resolvedParams.id);
      setReviewsSummary(freshSummary);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              averageRating: freshSummary.averageRating,
              totalReviews: freshSummary.totalReviews,
            }
          : prev
      );
    } catch {
      // Mantém atualização otimista caso a sincronização imediata falhe
    }
  };

  const handleReviewDeleted = async (deletedReview: Review) => {
    const optimisticSummary = computeDeletedReviewsSummary(
      reviewsSummary,
      deletedReview,
      resolvedParams.id
    );
    setReviewsSummary(optimisticSummary);
    setRecipe((prev) =>
      prev
        ? {
            ...prev,
            averageRating: optimisticSummary.averageRating,
            totalReviews: optimisticSummary.totalReviews,
          }
        : prev
    );

    try {
      const freshSummary = await api.reviews.getSummary(resolvedParams.id);
      setReviewsSummary(freshSummary);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              averageRating: freshSummary.averageRating,
              totalReviews: freshSummary.totalReviews,
            }
          : prev
      );
    } catch {
      // Mantém atualização otimista caso a sincronização imediata falhe
    }
  };

  if (gate.status === 'checking' || gate.status === 'unauthenticated' || isLoading || !recipe) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex flex-col">
        <AppHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-[#0C0A09] border-t-[#FED74C] rounded-full animate-spin mx-auto" />
            <p className="font-display font-black text-sm text-[#0C0A09]">
              Preparando a receita...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        <RecipeDetailHero
          key={`hero-${recipe.id}`}
          recipe={recipe}
          ratingLabel={ratingLabel}
          onOpenVideoModal={(video) => setActiveVideo(video)}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <RecipeIngredientsPanel key={`ingredients-${recipe.id}`} recipe={recipe} />

          <RecipeStepsAndReviewsPanel
            key={`steps-${recipe.id}`}
            recipe={recipe}
            reviewsSummary={reviewsSummary}
            onOpenVideoModal={(video) => setActiveVideo(video)}
            onReviewSubmitted={handleReviewSubmitted}
            onReviewDeleted={handleReviewDeleted}
          />
        </div>
      </main>

      <RecipeVideoModal
        isOpen={Boolean(activeVideo)}
        videoUrl={activeVideo?.url}
        title={activeVideo?.title || recipe.title}
        posterUrl={allImages[0] || recipe.imageUrl}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}
