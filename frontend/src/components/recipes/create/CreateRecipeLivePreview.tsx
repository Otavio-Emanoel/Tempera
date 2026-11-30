'use client';

import React from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Award,
  Carrot,
  Check,
  ChefHat,
  Clock,
  CookingPot,
  Users,
  Video,
} from 'lucide-react';
import type { Nutrition } from '../../../types/api';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import {
  calculateCreationGamificationPreview,
  parseRecipeTagsInput,
} from '../../../utils/recipeFormatting';

export const RECIPE_COVER_TEMPLATES = [
  {
    id: 'salgado',
    label: 'Prato Salgado',
    url: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'massa',
    label: 'Massa & Risoto',
    url: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'bowl',
    label: 'Bowl & Salada',
    url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'sopa',
    label: 'Sopa & Caldo',
    url: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'doce',
    label: 'Doce & Bolo',
    url: 'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=900&q=80',
  },
] as const;

export const DEFAULT_RECIPE_COVER_IMAGE = RECIPE_COVER_TEMPLATES[2].url;

/**
 * Verifica se a receita possui ao menos uma mídia (foto de capa, galeria, vídeo principal/extra ou vídeo em algum passo).
 */
export function hasRecipeMedia(params: {
  imageUrl?: string | null;
  galleryImages?: string[];
  videoUrl?: string | null;
  extraVideos?: string[];
  steps?: Array<{ videoUrl?: string | null }>;
}): boolean {
  const hasCover = Boolean(params.imageUrl && params.imageUrl.trim());
  const hasGallery = Boolean(params.galleryImages?.some((url) => Boolean(url?.trim())));
  const hasMainVideo = Boolean(params.videoUrl && params.videoUrl.trim());
  const hasExtraVideos = Boolean(params.extraVideos?.some((url) => Boolean(url?.trim())));
  const hasStepVideos = Boolean(params.steps?.some((step) => Boolean(step.videoUrl?.trim())));
  return hasCover || hasGallery || hasMainVideo || hasExtraVideos || hasStepVideos;
}

export const CREATION_STEPS = [
  { title: 'Receita', detail: 'O essencial', icon: ChefHat },
  { title: 'Ingredientes', detail: 'Sua lista', icon: Carrot },
  { title: 'Preparo', detail: 'Passo a passo', icon: CookingPot },
] as const;

interface CreateRecipeStepHeaderProps {
  currentStep: number;
  onStepSelect: (step: number) => void;
  onBack: () => void;
  mode?: 'create' | 'edit';
  rightAction?: React.ReactNode;
}

/**
 * Cabeçalho da página de criação/edição de receita com botão de retorno e barra de progresso em 3 etapas.
 */
export function CreateRecipeStepHeader({
  currentStep,
  onStepSelect,
  onBack,
  mode = 'create',
  rightAction,
}: CreateRecipeStepHeaderProps) {
  const isEdit = mode === 'edit';

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-black text-[#55514C] transition hover:text-[#F57820] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </button>
        {rightAction}
      </div>

      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] shadow-[3px_3px_0_#0C0A09]">
              <ChefHat className="h-5 w-5 text-[#0C0A09]" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#D8620D]">
                {isEdit ? 'Edição da receita' : 'Caderno da comunidade'}
              </p>
              <h1 className="font-display text-2xl font-black text-[#0C0A09] sm:text-3xl">
                {isEdit ? 'Editar receita' : 'Nova receita'}
              </h1>
            </div>
          </div>
          <p className="mt-3 max-w-xl text-sm font-medium text-[#68645E]">
            {isEdit
              ? 'Atualize os ingredientes, etapas, mídia ou dados nutricionais da sua receita.'
              : 'Da sua cozinha para a comunidade Tempera.'}
          </p>
        </div>
        <div className="flex items-center gap-3 self-start rounded-xl border border-[#0C0A09]/10 bg-white px-4 py-3 sm:self-auto">
          <span className="text-xs font-bold text-[#4A4640]">
            Etapa {currentStep} <span className="text-[#99938A]">/ 3</span>
          </span>
        </div>
      </div>

      <nav aria-label={isEdit ? 'Progresso da edição' : 'Progresso da criação'} className="relative mb-7 grid grid-cols-3">
        <div className="absolute left-[16.66%] right-[16.66%] top-5 h-1 rounded-full bg-[#E7E1D7]">
          <div
            className="h-full rounded-full bg-[#F57820] transition-[width] duration-500 ease-out"
            style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
          />
        </div>
        {CREATION_STEPS.map((item, index) => {
          const stepNumber = index + 1;
          const StepIcon = item.icon;
          const isComplete = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          return (
            <button
              key={item.title}
              type="button"
              disabled={!isEdit && stepNumber >= currentStep}
              onClick={() => onStepSelect(stepNumber)}
              aria-current={isCurrent ? 'step' : undefined}
              className="group relative z-10 flex flex-col items-center gap-2 disabled:cursor-default cursor-pointer"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                  isComplete
                    ? 'border-[#0C0A09] bg-[#0C0A09] text-white'
                    : isCurrent
                      ? 'border-[#0C0A09] bg-[#FED74C] text-[#0C0A09] shadow-[0_0_0_5px_#FFF9F2]'
                      : 'border-[#D8D1C7] bg-[#FFF9F2] text-[#9A9389]'
                }`}
              >
                {isComplete ? <Check className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
              </span>
              <span
                className={`text-center text-[11px] font-black sm:text-xs ${
                  isCurrent ? 'text-[#0C0A09]' : isComplete ? 'text-[#4A4640]' : 'text-[#9A9389]'
                }`}
              >
                {item.title}
                <span className="hidden font-medium sm:block">{item.detail}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

interface CreateRecipeLivePreviewProps {
  title: string;
  description: string;
  imageUrl: string;
  videoUrl: string;
  estimatedTimeMinutes: number;
  servings: number;
  ingredientsCount: number;
  stepsCount: number;
  tagsInput?: string;
  nutrition?: Partial<Nutrition>;
  mode?: 'create' | 'edit';
}

/**
 * Barra lateral fixa com pré-visualização em tempo real do cartão da receita, tags limpas e pontos previstos.
 */
export default function CreateRecipeLivePreview({
  title,
  description,
  imageUrl,
  videoUrl,
  estimatedTimeMinutes,
  servings,
  ingredientsCount,
  stepsCount,
  tagsInput = '',
  nutrition,
  mode = 'create',
}: CreateRecipeLivePreviewProps) {
  const previewImage = resolveMediaUrl(imageUrl.trim());
  const resolvedPreviewVideo = resolveMediaUrl(videoUrl.trim());
  const previewTags = parseRecipeTagsInput(tagsInput).slice(0, 4);
  const gamificationPreview = calculateCreationGamificationPreview(nutrition);

  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <section className="overflow-hidden rounded-2xl border-2 border-[#0C0A09] bg-white shadow-[4px_4px_0_#0C0A09]">
        <div className="relative aspect-4/3 bg-[#FED74C]/35 flex flex-col items-center justify-center">
          {previewImage ? (
            <Image
              src={previewImage}
              alt={title ? `Prévia de ${title}` : 'Prévia da receita'}
              fill
              sizes="(max-width: 1024px) 100vw, 300px"
              className="object-cover"
              referrerPolicy="no-referrer"
              unoptimized
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1.5 text-[#0C0A09]/70 px-4 text-center">
              <ChefHat className="h-9 w-9 text-[#F57820]" />
              <span className="text-[11px] font-black font-display">Sem foto de capa</span>
              <span className="text-[10px] font-medium text-[#787878]">Envie uma foto ou escolha um modelo</span>
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-md border border-white/70 bg-white/90 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-[#0C0A09]">
            Prévia
          </span>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#D8620D]">Sua receita</p>
          <h3 className="mt-1 line-clamp-2 font-display text-lg font-black text-[#0C0A09]">
            {title || 'O nome aparece aqui'}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs font-medium text-[#787878]">
            {description || 'Uma breve descrição dá o tom do prato.'}
          </p>
          {previewTags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {previewTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-[#0C0A09]/15 bg-[#FFF9F2] px-2 py-0.5 text-[10px] font-black text-[#D8620D]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[#0C0A09]/10 pt-3">
            <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF1E0] px-2 py-1 text-[10px] font-bold text-[#7A411B]">
              <Clock className="h-3 w-3" />
              {estimatedTimeMinutes} min
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#E7F0E8] px-2 py-1 text-[10px] font-bold text-[#416B4D]">
              <Users className="h-3 w-3" />
              {servings} porções
            </span>
            {resolvedPreviewVideo && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FED74C] px-2 py-1 text-[10px] font-black text-[#0C0A09]">
                <Video className="h-3 w-3" />
                Com vídeo
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#0C0A09]/10 bg-white p-3.5">
          <p className="text-[10px] font-bold text-[#787878]">Ingredientes</p>
          <p className="mt-1 font-display text-xl font-black text-[#0C0A09]">{ingredientsCount}</p>
        </div>
        <div className="rounded-xl border border-[#0C0A09]/10 bg-white p-3.5">
          <p className="text-[10px] font-bold text-[#787878]">Passos</p>
          <p className="mt-1 font-display text-xl font-black text-[#0C0A09]">{stepsCount}</p>
        </div>
      </div>

      {mode === 'create' && (
        <div className="rounded-2xl border-2 border-[#0C0A09] bg-[#FED74C] p-4 shadow-[3px_3px_0_#0C0A09] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <Award className="h-4 w-4 text-[#D8620D]" />
              <span>Pontos ao publicar</span>
            </span>
            <span className="rounded-lg bg-[#0C0A09] px-2 py-0.5 text-xs font-black text-[#FED74C]">
              +{gamificationPreview.totalPoints} pts
            </span>
          </div>
          <p className="text-[11px] font-bold text-[#0C0A09]/80">
            Nutrição preenchida: {gamificationPreview.filledCount}/5 campos
          </p>
        </div>
      )}
    </aside>
  );
}
