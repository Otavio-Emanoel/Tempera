'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Award,
  Clock,
  Flame,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { api } from '../../../services/api';
import type { DifficultyLevel, Nutrition } from '../../../types/api';
import { extractYouTubeVideoId, resolveMediaUrl } from '../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import {
  calculateCreationGamificationPreview,
  formatRecipeTags,
  normalizeTagToken,
  parseRecipeTagsInput,
} from '../../../utils/recipeFormatting';
import TemperaVideoPlayer from '../TemperaVideoPlayer';
import { RECIPE_COVER_TEMPLATES, hasRecipeMedia } from './CreateRecipeLivePreview';

export interface BasicRecipeFormState {
  title: string;
  description: string;
  difficultyLevel: DifficultyLevel;
  estimatedTimeMinutes: number;
  servings: number;
  imageUrl: string;
  galleryImages: string[];
  galleryUrlDraft: string;
  videoUrl: string;
  extraVideos: string[];
  extraVideoUrlDraft: string;
  tagsInput: string;
  nutrition: Nutrition;
}

export const INITIAL_BASIC_FORM: BasicRecipeFormState = {
  title: '',
  description: '',
  difficultyLevel: 'BEGINNER',
  estimatedTimeMinutes: 25,
  servings: 2,
  imageUrl: '',
  galleryImages: [],
  galleryUrlDraft: '',
  videoUrl: '',
  extraVideos: [],
  extraVideoUrlDraft: '',
  tagsInput: 'Sem Glúten, Zero Lactose, Rápido, Prático',
  nutrition: {
    calories: '',
    carbs: '',
    protein: '',
    fat: '',
    fiber: '',
  },
};

const SUGGESTED_RECIPE_TAGS = [
  'Sem Glúten',
  'Zero Lactose',
  'Rápido',
  'Prático',
  'Vegano',
  'Vegetariano',
  'Baixo em Carboidratos',
  'Sem Açúcar',
  'Baixo Sódio',
  'Proteico',
  'Café da Manhã',
  'Almoço',
  'Lanche',
  'Jantar',
  'Sobremesa',
];

interface CreateRecipeBasicStepProps {
  form: BasicRecipeFormState;
  onFormChange: React.Dispatch<React.SetStateAction<BasicRecipeFormState>>;
  inputClassName: string;
  onError: (message: string) => void;
  showGamificationMeter?: boolean;
}

function appendUniqueItems(prev: string[], additions: string[], limit: number): string[] {
  return Array.from(new Set([...prev, ...additions])).slice(0, limit);
}

/**
 * Etapa 1 do assistente de criação/edição: dados básicos, tags limpas, nutrição + gamificação e mídia.
 */
export default function CreateRecipeBasicStep({
  form,
  onFormChange,
  inputClassName,
  onError,
  showGamificationMeter = true,
}: CreateRecipeBasicStepProps) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingGalleryImage, setIsUploadingGalleryImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingExtraVideo, setIsUploadingExtraVideo] = useState(false);

  const resolvedPreviewVideo = resolveMediaUrl(form.videoUrl.trim());
  const previewYouTubeId = extractYouTubeVideoId(resolvedPreviewVideo);
  const parsedTagTokens = new Set(parseRecipeTagsInput(form.tagsInput).map(normalizeTagToken));
  const gamificationPreview = calculateCreationGamificationPreview(form.nutrition);

  const updateField = <K extends keyof BasicRecipeFormState>(key: K, value: BasicRecipeFormState[K]) => {
    onFormChange((prev) => ({ ...prev, [key]: value }));
  };

  const updateNutritionField = (field: keyof Nutrition, value: string) => {
    onFormChange((prev) => ({
      ...prev,
      nutrition: {
        ...prev.nutrition,
        [field]: value,
      },
    }));
  };

  const toggleSuggestedTag = (tag: string) => {
    const current = parseRecipeTagsInput(form.tagsInput);
    const targetToken = normalizeTagToken(tag);
    const exists = current.some((item) => normalizeTagToken(item) === targetToken);
    const next = exists
      ? current.filter((item) => normalizeTagToken(item) !== targetToken)
      : formatRecipeTags([...current, tag]);
    updateField('tagsInput', next.join(', '));
  };

  const uploadSingleMedia = async (
    file: File,
    setUploading: React.Dispatch<React.SetStateAction<boolean>>,
    fallbackError: string,
    onUploaded: (resolvedUrl: string) => void
  ) => {
    onError('');
    setUploading(true);
    try {
      const uploaded = await api.media.upload(file, 'recipes');
      onUploaded(resolveMediaUrl(uploaded.url) || uploaded.url);
    } catch (error) {
      onError(sanitizeErrorMessage(error, fallbackError, 'midia'));
    } finally {
      setUploading(false);
    }
  };

  const handleUploadGalleryImages = async (files: FileList) => {
    onError('');
    setIsUploadingGalleryImage(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files)) {
        const uploaded = await api.media.upload(file, 'recipes');
        const resolved = resolveMediaUrl(uploaded.url) || uploaded.url;
        if (resolved) added.push(resolved);
      }
      onFormChange((prev) => ({
        ...prev,
        galleryImages: appendUniqueItems(prev.galleryImages, added, 10),
      }));
    } catch (error) {
      onError(sanitizeErrorMessage(error, 'Não foi possível enviar as fotos extras da galeria.', 'midia'));
    } finally {
      setIsUploadingGalleryImage(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="recipe-title" className="mb-1.5 block text-xs font-black text-[#0C0A09]">
          Nome da receita <span className="text-[#D8620D]">*</span>
        </label>
        <input
          id="recipe-title"
          type="text"
          placeholder="Ex.: Frango com laranja e gengibre"
          value={form.title}
          onChange={(e) => updateField('title', e.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor="recipe-description" className="mb-1.5 block text-xs font-black text-[#0C0A09]">
          Descrição <span className="text-[#D8620D]">*</span>
        </label>
        <textarea
          id="recipe-description"
          placeholder="Sabor, textura ou uma dica que ajude outras pessoas a preparar."
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
          rows={3}
          className={`${inputClassName} resize-y`}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs font-black text-[#0C0A09]">
          Dificuldade
          <select
            value={form.difficultyLevel}
            onChange={(e) => updateField('difficultyLevel', e.target.value as DifficultyLevel)}
            className={`${inputClassName} mt-1.5`}
          >
            <option value="BEGINNER">Iniciante</option>
            <option value="INTERMEDIATE">Intermediário</option>
            <option value="ADVANCED">Avançado</option>
          </select>
        </label>
        <label className="block text-xs font-black text-[#0C0A09]">
          Tempo (min)
          <span className="relative mt-1.5 block">
            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D877E]" />
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="25"
              value={form.estimatedTimeMinutes > 0 ? String(form.estimatedTimeMinutes) : ''}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                updateField(
                  'estimatedTimeMinutes',
                  digits === '' ? 0 : Math.min(720, Number(digits))
                );
              }}
              onBlur={() => {
                if (form.estimatedTimeMinutes < 1) {
                  updateField('estimatedTimeMinutes', 1);
                }
              }}
              className={`${inputClassName} pl-9`}
            />
          </span>
        </label>
        <label className="block text-xs font-black text-[#0C0A09]">
          Porções
          <span className="relative mt-1.5 block">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D877E]" />
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="2"
              value={form.servings > 0 ? String(form.servings) : ''}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                updateField('servings', digits === '' ? 0 : Math.min(100, Number(digits)));
              }}
              onBlur={() => {
                if (form.servings < 1) {
                  updateField('servings', 1);
                }
              }}
              className={`${inputClassName} pl-9`}
            />
          </span>
        </label>
      </div>

      {/* TAGS E RESTRIÇÕES */}
      <div className="space-y-2.5">
        <div>
          <label htmlFor="recipe-tags" className="mb-1.5 block text-xs font-black text-[#0C0A09]">
            Tags e categorias <span className="font-medium text-[#787878]">(separe por vírgula ou clique nos chips)</span>
          </label>
          <input
            id="recipe-tags"
            type="text"
            placeholder="Sem Glúten, Zero Lactose, Rápido, Prático"
            value={form.tagsInput}
            onChange={(e) => updateField('tagsInput', e.target.value.replace(/#/g, ''))}
            className={inputClassName}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_RECIPE_TAGS.map((tag) => {
            const isSelected = parsedTagTokens.has(normalizeTagToken(tag));
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleSuggestedTag(tag)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-black transition cursor-pointer ${
                  isSelected
                    ? 'border-[#0C0A09] bg-[#FED74C] text-[#0C0A09] shadow-[2px_2px_0_#0C0A09]'
                    : 'border-[#0C0A09]/15 bg-[#FFF9F2] text-[#4A4640] hover:bg-white'
                }`}
              >
                {isSelected ? `✓ ${tag}` : `+ ${tag}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* INFORMAÇÃO NUTRICIONAL (OPCIONAL) + MEDIDOR DE GAMIFICAÇÃO */}
      <div className="rounded-2xl border-2 border-[#0C0A09] bg-[#FFF9F2] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <Flame className="h-4 w-4 text-[#F57820]" />
              <span>Tabela Nutricional por Porção</span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#787878] border border-[#0C0A09]/15">
                Opcional
              </span>
            </h3>
            <p className="mt-0.5 text-[11px] font-medium text-[#787878]">
              Ajuda pessoas com restrições alimentares e metas nutricionais.
            </p>
          </div>
          {showGamificationMeter && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-3 py-1 text-xs font-black text-[#0C0A09] shadow-[2px_2px_0_#0C0A09]">
              <Sparkles className="h-3.5 w-3.5 text-[#D8620D]" />
              <span>+{gamificationPreview.totalPoints} pts previstos</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <label htmlFor="nutrition-calories" className="block text-[11px] font-black text-[#0C0A09]">
            Calorias
            <input
              id="nutrition-calories"
              type="text"
              maxLength={30}
              placeholder="Ex: 350 kcal"
              value={form.nutrition.calories}
              onChange={(e) => updateNutritionField('calories', e.target.value)}
              className={`${inputClassName} mt-1 bg-white py-2 text-xs`}
            />
          </label>
          <label htmlFor="nutrition-carbs" className="block text-[11px] font-black text-[#0C0A09]">
            Carboidratos
            <input
              id="nutrition-carbs"
              type="text"
              maxLength={30}
              placeholder="Ex: 28g"
              value={form.nutrition.carbs}
              onChange={(e) => updateNutritionField('carbs', e.target.value)}
              className={`${inputClassName} mt-1 bg-white py-2 text-xs`}
            />
          </label>
          <label htmlFor="nutrition-protein" className="block text-[11px] font-black text-[#0C0A09]">
            Proteínas
            <input
              id="nutrition-protein"
              type="text"
              maxLength={30}
              placeholder="Ex: 24g"
              value={form.nutrition.protein}
              onChange={(e) => updateNutritionField('protein', e.target.value)}
              className={`${inputClassName} mt-1 bg-white py-2 text-xs`}
            />
          </label>
          <label htmlFor="nutrition-fat" className="block text-[11px] font-black text-[#0C0A09]">
            Gorduras
            <input
              id="nutrition-fat"
              type="text"
              maxLength={30}
              placeholder="Ex: 10g"
              value={form.nutrition.fat}
              onChange={(e) => updateNutritionField('fat', e.target.value)}
              className={`${inputClassName} mt-1 bg-white py-2 text-xs`}
            />
          </label>
          <label htmlFor="nutrition-fiber" className="col-span-2 block text-[11px] font-black text-[#0C0A09] sm:col-span-1">
            Fibras
            <input
              id="nutrition-fiber"
              type="text"
              maxLength={30}
              placeholder="Ex: 6g"
              value={form.nutrition.fiber}
              onChange={(e) => updateNutritionField('fiber', e.target.value)}
              className={`${inputClassName} mt-1 bg-white py-2 text-xs`}
            />
          </label>
        </div>

        {showGamificationMeter && (
          <div className="rounded-xl border border-[#0C0A09]/15 bg-white p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#0C0A09]">
              <span className="flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#F57820]" />
                <span>
                  Base: <strong>+30 pts</strong> · Nutrição ({gamificationPreview.filledCount}/5):{' '}
                  <strong>+{gamificationPreview.nutritionPoints} pts</strong>
                  {gamificationPreview.completeBonus > 0 ? (
                    <span className="text-[#16A34A]"> · Bônus completo +10 pts!</span>
                  ) : (
                    <span className="text-[#787878]"> · Complete os 5 para +10 pts bônus</span>
                  )}
                </span>
              </span>
              <span className="font-black text-[#D8620D]">
                {gamificationPreview.totalPoints}/{gamificationPreview.maxPoints} pts
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#0C0A09] bg-[#FFF9F2]">
              <div
                className={`h-full transition-all duration-300 ${
                  gamificationPreview.filledCount === 5 ? 'bg-[#16A34A]' : 'bg-[#F57820]'
                }`}
                style={{ width: `${Math.round((gamificationPreview.totalPoints / gamificationPreview.maxPoints) * 100)}%` }}
              />
            </div>
            <p className="text-[10px] font-bold text-[#68645E]">
              Pode desbloquear conquistas extras ao publicar: <strong>✍️ Chef Criador (+80 pts)</strong>
              {gamificationPreview.filledCount === 5
                ? ' e 🥗 Mestre Nutricional (+60 pts) prontos!'
                : ' e 🥗 Mestre Nutricional (+60 pts ao preencher os 5 campos).'}
            </p>
          </div>
        )}
      </div>

      {/* MÍDIA DA RECEITA */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0C0A09]/15 bg-[#FFF9F2] px-3.5 py-2.5">
          <span className="text-xs font-black text-[#0C0A09]">
            Mídia da receita <span className="text-[#D8620D]">*</span>
          </span>
          {hasRecipeMedia(form) ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#16A34A]/40 bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-black text-[#15803D]">
              Mídia adicionada ✓
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#F57820]/40 bg-[#FFEDD5] px-2.5 py-0.5 text-[11px] font-black text-[#9A3412]">
              Obrigatório: pelo menos 1 foto ou vídeo
            </span>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="recipe-image" className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <ImageIcon className="h-3.5 w-3.5 text-[#D8620D]" /> Foto de capa{' '}
              <span className="font-medium text-[#8D877E]">(envie do dispositivo ou cole um link)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-2.5 py-1 text-[11px] font-black text-[#0C0A09] transition hover:bg-[#FDE047]">
              <Upload className="h-3.5 w-3.5" />
              <span>{isUploadingImage ? 'Enviando foto...' : 'Enviar foto'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                disabled={isUploadingImage}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) {
                    void uploadSingleMedia(file, setIsUploadingImage, 'Falha ao enviar foto de capa.', (url) =>
                      updateField('imageUrl', url)
                    );
                  }
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              id="recipe-image"
              type="url"
              placeholder="https://... ou escolha um modelo abaixo"
              value={form.imageUrl}
              onChange={(e) => updateField('imageUrl', e.target.value)}
              className={inputClassName}
            />
            {form.imageUrl.trim() && (
              <button
                type="button"
                onClick={() => updateField('imageUrl', '')}
                className="shrink-0 rounded-lg border border-[#0C0A09]/20 bg-[#FEE2E2] px-3 py-2 text-xs font-black text-[#9A5147] hover:bg-[#FECACA] cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="mt-2.5">
            <span className="mb-1.5 block text-[11px] font-bold text-[#787878]">
              Ou escolher uma foto de modelo:
            </span>
            <div className="flex flex-wrap gap-2">
              {RECIPE_COVER_TEMPLATES.map((tpl) => {
                const isSelected = form.imageUrl.trim() === tpl.url;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => updateField('imageUrl', isSelected ? '' : tpl.url)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-black transition cursor-pointer ${
                      isSelected
                        ? 'border-[#0C0A09] bg-[#FED74C] text-[#0C0A09] shadow-xs'
                        : 'border-[#0C0A09]/15 bg-[#FFF9F2] text-[#4A4640] hover:bg-white'
                    }`}
                  >
                    <Image
                      src={tpl.url}
                      alt={tpl.label}
                      width={20}
                      height={20}
                      className="h-5 w-5 rounded object-cover"
                      referrerPolicy="no-referrer"
                      unoptimized
                    />
                    <span>{tpl.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Galeria de Fotos Extras */}
        <div className="rounded-xl border border-[#0C0A09]/10 bg-[#FFF9F2] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <ImageIcon className="h-3.5 w-3.5 text-[#F57820]" /> Fotos extras da galeria ({form.galleryImages.length}/10)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#0C0A09] bg-white px-2.5 py-1 text-[11px] font-black text-[#0C0A09] transition hover:bg-[#FED74C]">
              <Upload className="h-3.5 w-3.5" />
              <span>{isUploadingGalleryImage ? 'Enviando fotos...' : 'Adicionar fotos'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={isUploadingGalleryImage}
                className="sr-only"
                onChange={(e) => {
                  const files = e.target.files;
                  if (files && files.length > 0) void handleUploadGalleryImages(files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder="Cole o link de outra foto e clique em +"
              value={form.galleryUrlDraft}
              onChange={(e) => updateField('galleryUrlDraft', e.target.value)}
              className={`${inputClassName} bg-white`}
            />
            <button
              type="button"
              onClick={() => {
                const next = resolveMediaUrl(form.galleryUrlDraft.trim()) || form.galleryUrlDraft.trim();
                if (!next) return;
                onFormChange((prev) => ({
                  ...prev,
                  galleryImages: appendUniqueItems(prev.galleryImages, [next], 10),
                  galleryUrlDraft: '',
                }));
              }}
              className="shrink-0 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-3 text-xs font-black text-[#0C0A09] hover:bg-[#FDE047] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {form.galleryImages.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {form.galleryImages.map((img, idx) => (
                <div key={`${img}-${idx}`} className="relative h-16 w-16 overflow-hidden rounded-xl border-2 border-[#0C0A09] bg-white">
                  <Image src={resolveMediaUrl(img) || img} alt={`Foto extra ${idx + 1}`} fill className="object-cover" referrerPolicy="no-referrer" unoptimized />
                  <button
                    type="button"
                    onClick={() =>
                      onFormChange((prev) => ({
                        ...prev,
                        galleryImages: prev.galleryImages.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label="Remover foto extra"
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white hover:bg-red-600 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#0C0A09]/10 bg-[#FFF9F2] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="recipe-video" className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <Video className="h-3.5 w-3.5 text-[#F57820]" /> Vídeo da receita{' '}
              <span className="font-medium text-[#8D877E]">(MP4/MOV/WebM até 50MB ou YouTube)</span>
            </label>
            <div className="flex items-center gap-2">
              {form.videoUrl && (
                <button
                  type="button"
                  onClick={() => updateField('videoUrl', '')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#0C0A09]/20 bg-white px-2 py-1 text-[11px] font-bold text-[#9A5147] hover:bg-[#FEE2E2]"
                >
                  <X className="h-3 w-3" /> Remover
                </button>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-2.5 py-1 text-[11px] font-black text-[#0C0A09] transition hover:bg-[#FDE047]">
                <Upload className="h-3.5 w-3.5" />
                <span>{isUploadingVideo ? 'Enviando vídeo...' : 'Enviar vídeo'}</span>
                <input
                  id="recipe-video-file"
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  disabled={isUploadingVideo}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) {
                      void uploadSingleMedia(file, setIsUploadingVideo, 'Falha ao enviar vídeo da receita.', (url) =>
                        updateField('videoUrl', url)
                      );
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <input
            id="recipe-video"
            type="url"
            placeholder="https://... (.mp4, YouTube ou envie um arquivo acima)"
            value={form.videoUrl}
            onChange={(e) => updateField('videoUrl', e.target.value)}
            className={`${inputClassName} bg-white`}
          />
          {resolvedPreviewVideo && !previewYouTubeId && (
            <div className="mt-3 aspect-video max-h-48 w-full overflow-hidden rounded-xl border-2 border-[#0C0A09] bg-black">
              <TemperaVideoPlayer
                src={resolvedPreviewVideo}
                title={form.title || 'Pré-visualização do vídeo'}
                compact
              />
            </div>
          )}
          {resolvedPreviewVideo && previewYouTubeId && (
            <p className="mt-2 text-[11px] font-bold text-[#416B4D]">
              Vídeo do YouTube vinculado e pronto para reprodução no detalhe da receita.
            </p>
          )}
        </div>

        {/* Vídeos Extras da Receita */}
        <div className="rounded-xl border border-[#0C0A09]/10 bg-[#FFF9F2] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <Video className="h-3.5 w-3.5 text-[#F57820]" /> Vídeos extras no carrossel ({form.extraVideos.length}/5)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#0C0A09] bg-white px-2.5 py-1 text-[11px] font-black text-[#0C0A09] transition hover:bg-[#FED74C]">
              <Upload className="h-3.5 w-3.5" />
              <span>{isUploadingExtraVideo ? 'Enviando...' : 'Adicionar vídeo'}</span>
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                disabled={isUploadingExtraVideo}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) {
                    void uploadSingleMedia(
                      file,
                      setIsUploadingExtraVideo,
                      'Falha ao enviar vídeo complementar.',
                      (resolved) => {
                        if (resolved) {
                          onFormChange((prev) => ({
                            ...prev,
                            extraVideos: appendUniqueItems(prev.extraVideos, [resolved], 5),
                          }));
                        }
                      }
                    );
                  }
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder="Cole outro link MP4 ou YouTube e clique em +"
              value={form.extraVideoUrlDraft}
              onChange={(e) => updateField('extraVideoUrlDraft', e.target.value)}
              className={`${inputClassName} bg-white`}
            />
            <button
              type="button"
              onClick={() => {
                const next = resolveMediaUrl(form.extraVideoUrlDraft.trim()) || form.extraVideoUrlDraft.trim();
                if (!next) return;
                onFormChange((prev) => ({
                  ...prev,
                  extraVideos: appendUniqueItems(prev.extraVideos, [next], 5),
                  extraVideoUrlDraft: '',
                }));
              }}
              className="shrink-0 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-3 text-xs font-black text-[#0C0A09] hover:bg-[#FDE047] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {form.extraVideos.length > 0 && (
            <ul className="mt-2.5 space-y-1.5">
              {form.extraVideos.map((vid, idx) => (
                <li
                  key={`${vid}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#0C0A09]/15 bg-white px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-semibold text-[#0C0A09]">
                    Vídeo extra #{idx + 1}: {vid}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onFormChange((prev) => ({
                        ...prev,
                        extraVideos: prev.extraVideos.filter((_, i) => i !== idx),
                      }))
                    }
                    className="shrink-0 rounded p-1 text-[#9A5147] hover:bg-[#FEE2E2] cursor-pointer"
                    aria-label="Remover vídeo extra"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
