'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Clock,
  Image as ImageIcon,
  Plus,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { api } from '../../../services/api';
import type { DifficultyLevel } from '../../../types/api';
import { extractYouTubeVideoId, resolveMediaUrl } from '../../../utils/mediaUrl';
import TemperaVideoPlayer from '../TemperaVideoPlayer';
import { RECIPE_COVER_TEMPLATES } from './CreateRecipeLivePreview';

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
  tagsInput: 'Sem Glúten, Zero Lactose, Rápido',
};

interface CreateRecipeBasicStepProps {
  form: BasicRecipeFormState;
  onFormChange: React.Dispatch<React.SetStateAction<BasicRecipeFormState>>;
  inputClassName: string;
  onError: (message: string) => void;
}

function appendUniqueItems(prev: string[], additions: string[], limit: number): string[] {
  return Array.from(new Set([...prev, ...additions])).slice(0, limit);
}

/**
 * Etapa 1 do assistente de criação: informações essenciais, tags e uploads de fotos/vídeos.
 */
export default function CreateRecipeBasicStep({
  form,
  onFormChange,
  inputClassName,
  onError,
}: CreateRecipeBasicStepProps) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingGalleryImage, setIsUploadingGalleryImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingExtraVideo, setIsUploadingExtraVideo] = useState(false);

  const resolvedPreviewVideo = resolveMediaUrl(form.videoUrl.trim());
  const previewYouTubeId = extractYouTubeVideoId(resolvedPreviewVideo);

  const updateField = <K extends keyof BasicRecipeFormState>(key: K, value: BasicRecipeFormState[K]) => {
    onFormChange((prev) => ({ ...prev, [key]: value }));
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
      onError(error instanceof Error ? error.message : fallbackError);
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
      onError(error instanceof Error ? error.message : 'Falha ao enviar fotos extras da galeria.');
    } finally {
      setIsUploadingGalleryImage(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="recipe-title" className="mb-1.5 block text-xs font-black text-[#0C0A09]">Nome da receita <span className="text-[#D8620D]">*</span></label>
        <input id="recipe-title" type="text" placeholder="Ex.: Frango com laranja e gengibre" value={form.title} onChange={(e) => updateField('title', e.target.value)} className={inputClassName} />
      </div>

      <div>
        <label htmlFor="recipe-description" className="mb-1.5 block text-xs font-black text-[#0C0A09]">Descrição <span className="text-[#D8620D]">*</span></label>
        <textarea id="recipe-description" placeholder="Sabor, textura ou uma dica que ajude outras pessoas a preparar." value={form.description} onChange={(e) => updateField('description', e.target.value)} rows={3} className={`${inputClassName} resize-y`} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs font-black text-[#0C0A09">
          Dificuldade
          <select value={form.difficultyLevel} onChange={(e) => updateField('difficultyLevel', e.target.value as DifficultyLevel)} className={`${inputClassName} mt-1.5`}>
            <option value="BEGINNER">Iniciante</option>
            <option value="INTERMEDIATE">Intermediária</option>
            <option value="ADVANCED">Avançada</option>
          </select>
        </label>
        <label className="block text-xs font-black text-[#0C0A09">
          Tempo (min)
          <span className="relative mt-1.5 block">
            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D877E]" />
            <input type="number" min={5} max={240} value={form.estimatedTimeMinutes} onChange={(e) => updateField('estimatedTimeMinutes', Number(e.target.value))} className={`${inputClassName} pl-9`} />
          </span>
        </label>
        <label className="block text-xs font-black text-[#0C0A09">
          Porções
          <span className="relative mt-1.5 block">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D877E]" />
            <input type="number" min={1} max={20} value={form.servings} onChange={(e) => updateField('servings', Number(e.target.value))} className={`${inputClassName} pl-9`} />
          </span>
        </label>
      </div>

      <div>
        <label htmlFor="recipe-tags" className="mb-1.5 block text-xs font-black text-[#0C0A09]">Tags e restrições</label>
        <input id="recipe-tags" type="text" placeholder="Sem glúten, vegetariana, rápida" value={form.tagsInput} onChange={(e) => updateField('tagsInput', e.target.value)} className={inputClassName} />
      </div>

      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="recipe-image" className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
              <ImageIcon className="h-3.5 w-3.5 text-[#D8620D]" /> Foto de capa <span className="font-medium text-[#8D877E]">(upload ou URL)</span>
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
                    void uploadSingleMedia(file, setIsUploadingImage, 'Falha ao enviar foto de capa.', (url) => updateField('imageUrl', url));
                  }
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input id="recipe-image" type="url" placeholder="https://... ou escolha um modelo abaixo" value={form.imageUrl} onChange={(e) => updateField('imageUrl', e.target.value)} className={inputClassName} />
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
              Ou escolher uma foto de modelo (opcional):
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
              placeholder="Cole URL de outra foto e clique em +"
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
                  <Image src={resolveMediaUrl(img) || img} alt={`Foto extra ${idx + 1}`} fill className="object-cover" unoptimized />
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
              <Video className="h-3.5 w-3.5 text-[#F57820]" /> Vídeo da receita <span className="font-medium text-[#8D877E]">(MP4/MOV/WebM até 50MB ou YouTube)</span>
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
                      void uploadSingleMedia(file, setIsUploadingVideo, 'Falha ao enviar vídeo da receita.', (url) => updateField('videoUrl', url));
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
