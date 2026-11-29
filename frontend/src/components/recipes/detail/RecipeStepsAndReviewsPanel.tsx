'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Clock, Star, Utensils, MessageSquare, Play, Pencil, Trash2, Check, X } from 'lucide-react';
import { api } from '../../../services/api';
import { ensureAuthenticatedSession } from '../../../services/authSession';
import type { Recipe, Review, ReviewsSummary, UserProfile } from '../../../types/api';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import {
  formatInclusiveTagLabel,
  getStoredUser,
} from '../../../utils/recipeFormatting';

function ReviewerAvatar({
  photoURL,
  displayName,
}: {
  photoURL?: string | null;
  displayName: string;
}) {
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = resolveMediaUrl(photoURL);
  const initial = (displayName || 'C').trim().charAt(0).toUpperCase() || 'C';

  if (resolvedUrl && !hasError) {
    return (
      <img
        src={resolvedUrl}
        alt={displayName}
        onError={() => setHasError(true)}
        className="w-10 h-10 rounded-full object-cover neo-border-sm flex-shrink-0 bg-[#FFF9F2]"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-10 h-10 rounded-full bg-[#FED74C] text-[#0C0A09] neo-border-sm flex items-center justify-center font-display font-black text-sm flex-shrink-0"
    >
      {initial}
    </div>
  );
}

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
  onReviewSubmitted: (review: Review) => void | Promise<void>;
  onReviewDeleted: (review: Review) => void | Promise<void>;
}

export default function RecipeStepsAndReviewsPanel({
  recipe,
  reviewsSummary,
  onOpenVideoModal,
  onReviewSubmitted,
  onReviewDeleted,
}: RecipeStepsAndReviewsPanelProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewValidationError, setReviewValidationError] = useState<string | null>(null);

  // Estados de edição inline e confirmação de exclusão
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editComment, setEditComment] = useState<string>('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [isDeletingReviewId, setIsDeletingReviewId] = useState<string | null>(null);
  const [reviewActionError, setReviewActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadCurrentUser = async () => {
      const user = await ensureAuthenticatedSession();
      if (!active) return;
      setCurrentUser(user);
    };

    void loadCurrentUser();

    return () => {
      active = false;
    };
  }, []);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const sessionUser = await ensureAuthenticatedSession();
    if (!sessionUser) {
      setReviewValidationError('Entre na sua conta para publicar sua avaliação.');
      return;
    }
    if (newComment.trim().length < 3) {
      setReviewValidationError('O comentário deve ter no mínimo 3 caracteres.');
      return;
    }
    setReviewValidationError(null);

    setIsSubmittingReview(true);
    try {
      const savedReview = await api.reviews.createOrUpdate(recipe.id, {
        rating: newRating,
        comment: newComment.trim(),
        inclusiveTags: selectedTags,
      });

      const activeUser = currentUser || getStoredUser();
      await onReviewSubmitted({
        ...savedReview,
        userId: savedReview.userId || activeUser?.uid || savedReview.id,
        userPhotoURL: savedReview.userPhotoURL ?? activeUser?.photoURL ?? null,
        userDisplayName: savedReview.userDisplayName || activeUser?.displayName || 'Você',
      });

      setNewComment('');
      setSelectedTags([]);
    } catch (err: unknown) {
      setReviewValidationError(
        sanitizeErrorMessage(
          err,
          'Não foi possível publicar sua avaliação agora.',
          'avaliar'
        )
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const startEditingReview = (review: Review) => {
    setConfirmDeleteReviewId(null);
    setReviewActionError(null);
    setEditError(null);
    setEditingReviewId(review.id);
    setEditRating(review.rating || 5);
    setEditComment(review.comment || '');
    setEditTags(review.inclusiveTags || []);
  };

  const cancelEditingReview = () => {
    setEditingReviewId(null);
    setEditError(null);
  };

  const handleSaveEditedReview = async (review: Review) => {
    if (editComment.trim().length > 0 && editComment.trim().length < 3) {
      setEditError('O comentário deve ter no mínimo 3 caracteres.');
      return;
    }
    setEditError(null);
    setIsSavingEdit(true);
    try {
      const targetUserId = review.userId || review.id;
      const updated = await api.reviews.update(recipe.id, targetUserId, {
        rating: editRating,
        comment: editComment.trim(),
        inclusiveTags: editTags,
      });

      await onReviewSubmitted({
        ...review,
        ...updated,
        rating: updated.rating ?? editRating,
        comment: updated.comment !== undefined ? updated.comment : editComment.trim(),
        inclusiveTags: updated.inclusiveTags ?? editTags,
      });
      setEditingReviewId(null);
    } catch (err: unknown) {
      setEditError(
        sanitizeErrorMessage(
          err,
          'Não foi possível salvar a edição da avaliação.',
          'avaliar'
        )
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteReview = async (review: Review) => {
    setReviewActionError(null);
    setIsDeletingReviewId(review.id);
    try {
      const targetUserId = review.userId || review.id;
      await api.reviews.delete(recipe.id, targetUserId);
      setConfirmDeleteReviewId(null);
      if (editingReviewId === review.id) setEditingReviewId(null);
      await onReviewDeleted(review);
    } catch (err: unknown) {
      setReviewActionError(
        sanitizeErrorMessage(
          err,
          'Não foi possível excluir a avaliação agora.',
          'avaliar'
        )
      );
    } finally {
      setIsDeletingReviewId(null);
    }
  };

  const canManageReview = (review: Review): boolean => {
    if (!currentUser) return false;
    return currentUser.role === 'ADMIN' || review.userId === currentUser.uid;
  };

  return (
    <div className="lg:col-span-2 space-y-6">
      {/* MODO DE PREPARO */}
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
          {recipe.steps.map((step, index) => {
            const stepNumber = index + 1;
            return (
              <div
                key={`${index}-${step.order}`}
                className="bg-[#FFF9F2] neo-border-sm p-4 sm:p-5 rounded-2xl flex items-start gap-4"
              >
                <span className="w-8 h-8 rounded-xl bg-[#F57820] text-white font-black text-sm flex items-center justify-center flex-shrink-0 font-display neo-border-sm">
                  {stepNumber}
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
                            title: `${recipe.title} — Passo ${stepNumber}`,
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
            );
          })}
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
            <span>
              {reviewsSummary && reviewsSummary.totalReviews > 0 && reviewsSummary.averageRating > 0
                ? reviewsSummary.averageRating.toFixed(1)
                : 'Sem nota'}
            </span>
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
                  <span>{tag.label || formatInclusiveTagLabel(tag.tag)}</span>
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

        {reviewActionError && (
          <div role="alert" className="mb-4 rounded-xl border-2 border-[#0C0A09] bg-[#FEE2E2] px-4 py-2.5 text-xs font-black text-[#B91C1C]">
            {reviewActionError}
          </div>
        )}

        {/* LISTA DE AVALIAÇÕES PUBLICADAS */}
        <div className="space-y-4">
          {reviewsSummary?.reviews && reviewsSummary.reviews.length > 0 ? (
            reviewsSummary.reviews.map((review) => {
              const isEditing = editingReviewId === review.id;
              const isConfirmingDelete = confirmDeleteReviewId === review.id;
              const manageable = canManageReview(review);
              const dishPhoto = resolveMediaUrl(review.photoUrl);
              const wasEdited =
                Boolean(review.updatedAt && review.createdAt && review.updatedAt !== review.createdAt);

              return (
                <article
                  key={review.id}
                  className="bg-[#FFF9F2] neo-border neo-shadow-sm rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ReviewerAvatar
                        photoURL={review.userPhotoURL}
                        displayName={review.userDisplayName}
                      />
                      <div className="min-w-0">
                        <span className="text-sm font-black text-[#0C0A09] font-display block truncate">
                          {review.userDisplayName || 'Cozinheiro Tempera'}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-[#787878]">
                          {review.createdAt && (
                            <span>
                              {new Date(review.createdAt).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          )}
                          {wasEdited && (
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-black text-[#55514C] border border-[#0C0A09]/15">
                              editado
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center gap-1 rounded-xl bg-[#FED74C] neo-border-sm px-2.5 py-1">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= review.rating
                                  ? 'text-[#0C0A09] fill-[#F57820]'
                                  : 'text-[#0C0A09]/25'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-black text-[#0C0A09] ml-0.5">
                          {Number(review.rating).toFixed(1)}
                        </span>
                      </div>

                      {manageable && !isEditing && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditingReview(review)}
                            aria-label={`Editar avaliação de ${review.userDisplayName}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-white hover:bg-[#FED74C] neo-border-sm px-2.5 py-1.5 text-[11px] font-black text-[#0C0A09] cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteReviewId(isConfirmingDelete ? null : review.id)}
                            aria-label={`Excluir avaliação de ${review.userDisplayName}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] neo-border-sm px-2.5 py-1.5 text-[11px] font-black text-[#DC2626] cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isConfirmingDelete && (
                    <div className="rounded-xl border-2 border-[#0C0A09] bg-[#FEE2E2] p-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-black text-[#991B1B]">
                        Tem certeza que deseja excluir esta avaliação?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReviewId(null)}
                          disabled={isDeletingReviewId === review.id}
                          className="rounded-lg bg-white neo-border-sm px-3 py-1 text-[11px] font-black text-[#0C0A09] cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(review)}
                          disabled={isDeletingReviewId === review.id}
                          className="rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] neo-border-sm px-3 py-1 text-[11px] font-black text-white cursor-pointer disabled:opacity-60"
                        >
                          {isDeletingReviewId === review.id ? 'Excluindo...' : 'Sim, excluir'}
                        </button>
                      </div>
                    </div>
                  )}

                  {isEditing ? (
                    <div
                      role="region"
                      aria-label="Editar avaliação"
                      className="rounded-xl border-2 border-[#0C0A09] bg-white p-3.5 space-y-3"
                    >
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setEditRating(star)}
                            className="p-1 cursor-pointer hover:scale-110 transition-transform"
                            aria-label={`Nota ${star} estrelas`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= editRating ? 'text-[#EAB308] fill-[#EAB308]' : 'text-gray-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-black ml-2 text-[#0C0A09]">
                          {editRating} de 5 estrelas
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {AVAILABLE_INCLUSIVE_TAGS.map((tag) => {
                          const isSelected = editTags.includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() =>
                                setEditTags((prev) =>
                                  isSelected ? prev.filter((t) => t !== tag.id) : [...prev, tag.id]
                                )
                              }
                              className={`text-[10px] font-black px-2.5 py-1 rounded-lg neo-border-sm cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-[#16A34A] text-white'
                                  : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#DCFCE7]'
                              }`}
                            >
                              {tag.label}
                            </button>
                          );
                        })}
                      </div>

                      <textarea
                        value={editComment}
                        onChange={(e) => {
                          setEditComment(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        rows={2}
                        placeholder="Atualize seu comentário..."
                        className="w-full bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl text-xs font-medium text-[#0C0A09] focus:outline-none focus:ring-1 focus:ring-[#0C0A09]"
                      />
                      {editError && <p className="text-[11px] font-bold text-red-600">{editError}</p>}

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEditingReview}
                          disabled={isSavingEdit}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#FFF9F2] neo-border-sm px-3 py-1.5 text-xs font-black text-[#0C0A09] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancelar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditedReview(review)}
                          disabled={isSavingEdit}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#16A34A] hover:bg-[#15803D] neo-border-sm px-3.5 py-1.5 text-xs font-black text-white cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSavingEdit ? 'Salvando...' : 'Salvar Alterações'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {review.comment && (
                        <div className="bg-white neo-border-sm rounded-xl p-3.5">
                          <p className="text-xs sm:text-sm font-medium text-[#0C0A09] leading-relaxed">
                            {review.comment}
                          </p>
                        </div>
                      )}

                      {dishPhoto && (
                        <div className="relative h-44 w-full sm:w-64 overflow-hidden rounded-xl neo-border-sm bg-white">
                          <Image
                            src={dishPhoto}
                            alt={`Foto do prato preparada por ${review.userDisplayName}`}
                            fill
                            className="object-cover"
                            referrerPolicy="no-referrer"
                            unoptimized
                          />
                        </div>
                      )}

                      {review.inclusiveTags && review.inclusiveTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {review.inclusiveTags.map((tag, idx) => (
                            <span
                              key={`${tag}-${idx}`}
                              className="bg-[#DCFCE7] text-[#15803D] neo-border-sm text-[10px] font-black px-2.5 py-0.5 rounded-lg"
                            >
                              ✓ {formatInclusiveTagLabel(tag)}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-[#0C0A09]/25 bg-[#FFF9F2] p-6 text-center">
              <p className="font-display text-xs font-black text-[#55514C]">
                Ainda não há avaliações publicadas. Seja a primeira pessoa a avaliar!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
