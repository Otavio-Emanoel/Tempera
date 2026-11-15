'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Clock, Star, Utensils, MessageSquare, Play, Hand } from 'lucide-react';
import { api } from '../../../services/api';
import type { Recipe, Review, ReviewsSummary } from '../../../types/api';

const AVAILABLE_INCLUSIVE_TAGS = [
  { id: 'LACTOSE_FREE_FRIENDLY', label: '100% Sem Lactose' },
  { id: 'GLUTEN_FREE_FRIENDLY', label: '100% Sem Glúten' },
  { id: 'SOFT_EASY_TEXTURE', label: 'Textura Suave / Macia' },
  { id: 'CRISPY_TEXTURE', label: 'Textura Crocante' },
  { id: 'CLEAR_FOR_BEGINNERS', label: 'Fácil para Iniciantes' },
  { id: 'LOW_SODIUM', label: 'Baixo Sódio' },
  { id: 'MOTOR_ACCESSIBLE', label: 'Acessibilidade Motora' },
];

interface RecipeStepsAndReviewsPanelProps {
  recipe: Recipe;
  reviewsSummary: ReviewsSummary | null;
  onOpenVideoModal: (video: { url: string; title: string }) => void;
  onReviewSubmitted: (review: Review) => void;
}

export default function RecipeStepsAndReviewsPanel({
  recipe,
  reviewsSummary,
  onOpenVideoModal,
  onReviewSubmitted,
}: RecipeStepsAndReviewsPanelProps) {
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewValidationError, setReviewValidationError] = useState<string | null>(null);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim().length < 3) {
      setReviewValidationError('O comentário deve ter no mínimo 3 caracteres.');
      return;
    }
    setReviewValidationError(null);

    setIsSubmittingReview(true);
    try {
      await api.reviews.createOrUpdate(recipe.id, {
        rating: newRating,
        comment: newComment,
        inclusiveTags: selectedTags,
      });

      // Atualizar lista local
      onReviewSubmitted({
        id: Date.now().toString(),
        recipeId: recipe.id,
        userId: 'current',
        userDisplayName: 'Você',
        rating: newRating,
        comment: newComment,
        inclusiveTags: selectedTags,
        createdAt: new Date().toISOString(),
      });

      setNewComment('');
      setSelectedTags([]);
    } catch {
      // Fallback
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="lg:col-span-2 space-y-6">
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-black text-[#0C0A09] font-display flex items-center gap-2">
            <Utensils className="w-5 h-5 text-[#F57820]" />
            <span>Modo de Preparo ({recipe.steps.length} etapas)</span>
          </h2>
          <span className="text-xs font-bold text-[#787878]">
            Aprox. {recipe.estimatedTimeMinutes} min
          </span>
        </div>

        <div className="space-y-4">
          {recipe.steps.map((step) => (
            <div
              key={step.order}
              className="bg-[#FFF9F2] neo-border-sm p-4 sm:p-5 rounded-2xl flex items-start gap-4"
            >
              <span className="w-8 h-8 rounded-xl bg-[#F57820] text-white font-black text-sm flex items-center justify-center flex-shrink-0 font-display neo-border-sm">
                {step.order}
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#0C0A09] leading-relaxed">
                  {step.instruction}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  {step.estimatedTimeMinutes && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#787878]">
                      <Clock className="w-3 h-3 text-[#F57820]" />
                      Tempo sugerido: {step.estimatedTimeMinutes} min
                    </span>
                  )}
                  {step.videoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenVideoModal({
                          url: step.videoUrl!,
                          title: `${recipe.title} — Passo ${step.order}`,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-black text-[#0C0A09] bg-[#FED74C] hover:bg-[#FDE047] neo-border-sm px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-[#0C0A09]" />
                      <span>Vídeo deste passo</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* BANNER HANDS-FREE NO FINAL DOS PASSOS */}
        <div className="mt-8 bg-[#FED74C] neo-border rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Hand className="w-8 h-8 text-[#0C0A09] flex-shrink-0" />
            <div>
              <h4 className="text-sm font-black text-[#0C0A09] font-display">
                Cozinhe sem sujar a tela!
              </h4>
              <p className="text-xs font-medium text-[#0C0A09]/80">
                O Modo Hands-Free lê as instruções em voz alta e aceita navegação por teclado e gestos.
              </p>
            </div>
          </div>

          <Link
            href={`/recipes/${recipe.id}/cook`}
            className="bg-[#0C0A09] hover:bg-[#2A2725] text-white px-5 py-3 rounded-xl neo-border font-display text-xs font-black flex-shrink-0"
          >
            Abrir Tela Cheia
          </Link>
        </div>
      </div>

      {/* SEÇÃO DE AVALIAÇÕES INCLUSIVAS */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-black text-[#0C0A09] font-display flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#F57820]" />
              <span>Avaliações & Destaques Inclusivos</span>
            </h3>
            <p className="text-xs text-[#787878] mt-0.5">
              Feedback sensorial e nutricional da nossa comunidade
            </p>
          </div>
          <div className="flex items-center gap-1 bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl font-display font-black text-sm">
            <Star className="w-4 h-4 text-[#EAB308] fill-[#EAB308]" />
            <span>{reviewsSummary?.averageRating.toFixed(1) || '5.0'}</span>
          </div>
        </div>

        {/* TAGS INCLUSIVAS MAIS CITADAS */}
        {reviewsSummary && reviewsSummary.topInclusiveTags?.length > 0 && (
          <div className="mb-6">
            <span className="text-xs font-black text-[#0C0A09] block mb-2 font-display">
              Principais Destaques Sensoriais Aprovados:
            </span>
            <div className="flex flex-wrap gap-2">
              {reviewsSummary.topInclusiveTags.map((tag) => (
                <span
                  key={tag.tag}
                  className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1"
                >
                  <span>✓</span>
                  <span>{tag.label}</span>
                  <span className="bg-white/60 px-1.5 py-0.2 rounded-md text-[10px]">
                    {tag.count}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* FORMULÁRIO DE NOVA AVALIAÇÃO */}
        <form onSubmit={handleSubmitReview} className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl mb-6 space-y-3">
          <span className="text-xs font-black text-[#0C0A09] block font-display">
            Deixe sua avaliação inclusiva sobre este prato:
          </span>

          {/* NOTA DE 1 A 5 ESTRELAS */}
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setNewRating(star)}
                className="p-1 cursor-pointer hover:scale-110 transition-transform"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= newRating ? 'text-[#EAB308] fill-[#EAB308]' : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
            <span className="text-xs font-black ml-2 text-[#0C0A09]">
              {newRating} de 5 estrelas
            </span>
          </div>

          {/* TAGS INCLUSIVAS SELECIONÁVEIS */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {AVAILABLE_INCLUSIVE_TAGS.map((tag) => {
              const isSelected = selectedTags.includes(tag.id);
              return (
                <button
                  type="button"
                  key={tag.id}
                  onClick={() => {
                    if (isSelected) {
                      setSelectedTags(selectedTags.filter((t) => t !== tag.id));
                    } else {
                      setSelectedTags([...selectedTags, tag.id]);
                    }
                  }}
                  className={`text-[10px] font-black px-2.5 py-1 rounded-lg neo-border-sm cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-white text-[#0C0A09] hover:bg-[#DCFCE7]'
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>

          <textarea
            value={newComment}
            onChange={(e) => {
              setNewComment(e.target.value);
              if (reviewValidationError) setReviewValidationError(null);
            }}
            placeholder="Compartilhe como foi a textura, digestão e praticidade da receita..."
            rows={2}
            className="w-full bg-white neo-border-sm p-3 rounded-xl text-xs font-medium text-[#0C0A09] focus:outline-none focus:ring-1 focus:ring-[#0C0A09]"
          />
          {reviewValidationError && (
            <p className="text-[11px] font-bold text-red-600">{reviewValidationError}</p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmittingReview || !newComment.trim()}
              className="bg-[#F57820] hover:bg-[#D8620D] text-white disabled:opacity-50 px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95 transition-transform"
            >
              {isSubmittingReview ? 'Publicando...' : 'Publicar Avaliação'}
            </button>
          </div>
        </form>

        {/* LISTA DE COMENTÁRIOS */}
        <div className="space-y-3">
          {reviewsSummary?.reviews?.map((review) => (
            <div key={review.id} className="border-b border-gray-100 pb-3 last:border-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black text-[#0C0A09] font-display">
                  {review.userDisplayName}
                </span>
                <div className="flex items-center gap-0.5">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" />
                  ))}
                </div>
              </div>
              <p className="text-xs text-[#4A4A4A] leading-relaxed mb-1.5">
                {review.comment}
              </p>
              <div className="flex flex-wrap gap-1">
                {review.inclusiveTags?.map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-[#FFF9F2] text-[#F57820] text-[9px] font-black px-2 py-0.5 rounded-md"
                  >
                    #{tag.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
