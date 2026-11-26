'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  Flame,
  Star,
  Utensils,
  ChefHat,
  Heart,
  Share2,
  Play,
  Trash2,
  Pencil,
} from 'lucide-react';
import AlertModal from '../../common/AlertModal';
import RecipeMediaCarousel from '../RecipeMediaCarousel';
import { api } from '../../../services/api';
import { ensureAuthenticatedSession } from '../../../services/authSession';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import type { Recipe, UserProfile } from '../../../types/api';
import { formatRecipeTags } from '../../../utils/recipeFormatting';

interface RecipeDetailHeroProps {
  recipe: Recipe;
  ratingLabel: string;
  onOpenVideoModal: (video: { url: string; title: string }) => void;
}

export default function RecipeDetailHero({
  recipe,
  ratingLabel,
  onOpenVideoModal,
}: RecipeDetailHeroProps) {
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [isTogglingFavorite, setIsTogglingFavorite] = useState<boolean>(false);
  const [favoriteFeedback, setFavoriteFeedback] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string>('');

  const primaryVideoUrl = recipe.videoUrl || recipe.videos?.[0] || null;
  const formattedTags = formatRecipeTags(recipe.tags);

  useEffect(() => {
    let active = true;

    const loadAuthAndFavorite = async () => {
      const user = await ensureAuthenticatedSession();
      if (!active) return;

      if (!user) {
        setIsFavorite(false);
        setCurrentUser(null);
        return;
      }

      setCurrentUser(user);

      try {
        const res = await api.favorites.getStatus(recipe.id);
        if (active) setIsFavorite(Boolean(res.isFavorite));
      } catch {
        // Ignora erro ao consultar favorito
      }
    };

    void loadAuthAndFavorite();

    return () => {
      active = false;
    };
  }, [recipe.id]);

  const handleToggleFavorite = async () => {
    if (isTogglingFavorite) return;

    const sessionUser = await ensureAuthenticatedSession();
    if (!sessionUser) {
      setFavoriteFeedback('Entre na sua conta para salvar receitas em Pratos Salvos.');
      setTimeout(() => setFavoriteFeedback(''), 3500);
      return;
    }

    const previousState = isFavorite;
    const optimisticNext = !previousState;
    setIsFavorite(optimisticNext);
    setIsTogglingFavorite(true);

    try {
      const res = await api.favorites.toggle(recipe.id);
      setIsFavorite(Boolean(res.isFavorite));
      setFavoriteFeedback(
        res.isFavorite ? 'Salvo em Pratos Salvos!' : 'Removido de Pratos Salvos.'
      );
    } catch {
      setIsFavorite(previousState);
      setFavoriteFeedback('Não foi possível atualizar os favoritos agora.');
    } finally {
      setIsTogglingFavorite(false);
      setTimeout(() => setFavoriteFeedback(''), 3000);
    }
  };

  const handleBack = () => {
    router.push('/feed');
  };

  const canManageRecipe = Boolean(
    currentUser &&
      (currentUser.role === 'ADMIN' ||
        (recipe.createdBy && recipe.createdBy === currentUser.uid))
  );

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await api.recipes.delete(recipe.id);
      setShowDeleteConfirm(false);
      router.replace('/feed');
    } catch (err: unknown) {
      setShowDeleteConfirm(false);
      setDeleteError(
        sanitizeErrorMessage(
          err,
          'Não foi possível excluir esta receita agora.',
          'receita'
        )
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const difficultyLabel =
    recipe.difficultyLevel === 'BEGINNER'
      ? 'Iniciante'
      : recipe.difficultyLevel === 'ADVANCED'
        ? 'Avançado'
        : 'Intermediário';

  return (
    <>
      {/* BOTÃO VOLTAR & AÇÕES */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-2 bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Feed</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {canManageRecipe && (
            <>
              <Link
                href={`/recipes/${recipe.id}/edit`}
                aria-label="Editar Receita"
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#FED74C] hover:bg-[#FDE047] text-[#0C0A09] neo-border-sm neo-shadow-sm font-display text-xs font-black transition-transform active:scale-95"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Editar Receita</span>
              </Link>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isDeleting}
                aria-label="Excluir Receita"
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626] neo-border-sm neo-shadow-sm font-display text-xs font-black cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir Receita</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={isTogglingFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? 'Remover dos Pratos Salvos' : 'Salvar receita'}
            className="w-10 h-10 rounded-xl bg-white hover:bg-[#FFF9F2] neo-border-sm neo-shadow-sm flex items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
            title={isFavorite ? 'Salvo em Pratos Salvos' : 'Salvar receita'}
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? 'text-[#DC2626] fill-[#DC2626]' : 'text-[#0C0A09]'
              }`}
            />
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: recipe.title, url: window.location.href });
              }
            }}
            className="w-10 h-10 rounded-xl bg-white hover:bg-[#FFF9F2] neo-border-sm neo-shadow-sm flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            title="Compartilhar"
          >
            <Share2 className="w-4 h-4 text-[#0C0A09]" />
          </button>
        </div>
      </div>

      {favoriteFeedback && (
        <div className="mb-4 bg-[#FED74C] text-[#0C0A09] neo-border-sm px-4 py-2 rounded-xl text-xs font-black font-display flex items-center justify-between gap-3">
          <span>{favoriteFeedback}</span>
          <Link href="/history" className="underline underline-offset-2 text-[#0C0A09]">
            Ver Pratos Salvos
          </Link>
        </div>
      )}

      {deleteError && (
        <div className="mb-4 bg-[#FEE2E2] text-[#991B1B] neo-border-sm px-4 py-2 rounded-xl text-xs font-black font-display flex items-center justify-between gap-3">
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={() => setDeleteError('')}
            className="underline underline-offset-2 text-[#991B1B] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* HERO CARD DA RECEITA COM CARROSSEL DESLIZÁVEL (FOTOS E VÍDEOS) */}
      <div className="bg-white neo-border neo-shadow-lg rounded-3xl overflow-hidden mb-8">
        <RecipeMediaCarousel
          title={recipe.title}
          imageUrl={recipe.imageUrl}
          images={recipe.images}
          videoUrl={recipe.videoUrl}
          videos={recipe.videos}
          steps={recipe.steps}
          onOpenVideoModal={onOpenVideoModal}
        />

        <div className="p-6 sm:p-8 bg-white border-t-2 border-[#0C0A09]">
          <div className="flex flex-wrap gap-2 mb-3">
            {formattedTags.map((tag) => (
              <span
                key={tag}
                className="bg-[#FED74C] text-[#0C0A09] neo-border-sm px-2.5 py-0.5 rounded-md text-[11px] font-black font-display"
              >
                {tag}
              </span>
            ))}
            {recipe.country && (
              <span className="bg-[#FFF9F2] text-[#0C0A09] neo-border-sm px-2.5 py-0.5 rounded-md text-[11px] font-black font-display">
                {recipe.country}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-black font-display text-[#0C0A09] leading-tight mb-2">
            {recipe.title}
          </h1>

          <p className="text-[#4A4A4A] text-xs sm:text-sm font-medium max-w-3xl leading-relaxed">
            {recipe.description}
          </p>
          {recipe.sourceUrl && (
            <a
              href={recipe.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-[#F57820] text-xs font-black underline underline-offset-2 mt-2"
            >
              Consultar receita de referência
            </a>
          )}
        </div>

        {/* BARRA DE METADADOS RÁPIDOS */}
        <div className="p-4 sm:p-6 bg-[#FFF9F2] neo-border-t flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs font-black text-[#0C0A09]">
            <span className="flex items-center gap-1.5 bg-white neo-border-sm px-3 py-1.5 rounded-xl">
              <Clock className="w-4 h-4 text-[#F57820]" />
              <span>{recipe.estimatedTimeMinutes} minutos</span>
            </span>

            <span className="flex items-center gap-1.5 bg-white neo-border-sm px-3 py-1.5 rounded-xl">
              <Flame className="w-4 h-4 text-[#DC2626]" />
              <span>{recipe.nutrition?.calories || '350 kcal'}</span>
            </span>

            <span className="flex items-center gap-1.5 bg-white neo-border-sm px-3 py-1.5 rounded-xl">
              <Star className="w-4 h-4 text-[#EAB308] fill-[#EAB308]" />
              <span>{ratingLabel}</span>
            </span>

            <span className="flex items-center gap-1.5 bg-white neo-border-sm px-3 py-1.5 rounded-xl">
              <Utensils className="w-4 h-4 text-[#16A34A]" />
              <span>Nível: {difficultyLabel}</span>
            </span>

            {/* BOTÃO ASSISTIR VÍDEO DO PRATO */}
            {primaryVideoUrl && (
              <button
                type="button"
                onClick={() => onOpenVideoModal({ url: primaryVideoUrl, title: recipe.title })}
                className="flex items-center gap-1.5 bg-[#FED74C] hover:bg-[#FDE047] text-[#0C0A09] neo-border-sm px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#0C0A09]" />
                <span>Assistir Vídeo</span>
              </button>
            )}
          </div>

          {/* CTA DIRETO PARA MODO COZINHA */}
          <Link
            href={`/recipes/${recipe.id}/cook`}
            className="bg-[#F57820] hover:bg-[#D8620D] text-white px-6 py-3.5 rounded-2xl neo-border neo-shadow-sm font-display text-sm font-black flex items-center gap-2 active:scale-95 transition-transform"
          >
            <ChefHat className="w-5 h-5" />
            <span>Cozinhar</span>
          </Link>
        </div>
      </div>

      <AlertModal
        isOpen={showDeleteConfirm}
        variant="confused"
        title="Excluir receita?"
        message={`Tem certeza que deseja excluir "${recipe.title}"? Essa ação não pode ser desfeita.`}
        secondaryButtonText="Cancelar"
        onSecondaryPress={() => {
          if (!isDeleting) setShowDeleteConfirm(false);
        }}
        buttonText={isDeleting ? 'Excluindo...' : 'Sim, excluir'}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!isDeleting) setShowDeleteConfirm(false);
        }}
      />
    </>
  );
}
