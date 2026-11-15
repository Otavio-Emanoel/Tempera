'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  ChefHat,
  Clock,
  Users,
  Image as ImageIcon,
  Carrot,
  CookingPot,
  Video,
  Upload,
  X,
} from 'lucide-react';
import AppHeader from '../../../components/layout/AppHeader';
import ApiStatusBanner from '../../../components/layout/ApiStatusBanner';
import { api } from '../../../services/api';
import type { DifficultyLevel } from '../../../types/api';
import {
  getItemSuggestions,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  sumOrCombineQuantities,
  type SavedItemEntry,
} from '../../../utils/itemCatalog';
import { extractYouTubeVideoId, resolveMediaUrl } from '../../../utils/mediaUrl';
import TemperaVideoPlayer from '../../../components/recipes/TemperaVideoPlayer';

interface StepDraft {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
  videoUrl?: string;
}

export default function CreateRecipePage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingGalleryImage, setIsUploadingGalleryImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingExtraVideo, setIsUploadingExtraVideo] = useState(false);
  const [uploadingStepIdx, setUploadingStepIdx] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Estados do formulário
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>('BEGINNER');
  const [estimatedTimeMinutes, setEstimatedTimeMinutes] = useState(25);
  const [servings, setServings] = useState(2);
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
  );
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryUrlDraft, setGalleryUrlDraft] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [extraVideos, setExtraVideos] = useState<string[]>([]);
  const [extraVideoUrlDraft, setExtraVideoUrlDraft] = useState('');
  const [tagsInput, setTagsInput] = useState('Sem Glúten, Zero Lactose, Rápido');

  // Ingredientes
  const [ingredients, setIngredients] = useState([
    { name: 'Peito de frango em cubos', quantity: '300g' },
    { name: 'Azeite de oliva extravirgem', quantity: '2 colheres de sopa' },
    { name: 'Alho triturado', quantity: '2 dentes' },
  ]);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [focusedIngredientIdx, setFocusedIngredientIdx] = useState<number | null>(null);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  // Etapas
  const [steps, setSteps] = useState<StepDraft[]>([
    { order: 1, instruction: 'Higienize bem todos os ingredientes e corte em pedaços uniformes.', estimatedTimeMinutes: 5, videoUrl: '' },
    { order: 2, instruction: 'Aqueça a frigideira com azeite e doure o alho por 1 minuto.', estimatedTimeMinutes: 2, videoUrl: '' },
    { order: 3, instruction: 'Adicione o frango e os temperos, cozinhando em fogo médio até dourar.', estimatedTimeMinutes: 10, videoUrl: '' },
  ]);

  const handleAddIngredient = () => {
    setIngredients((current) => [...current, { name: '', quantity: '' }]);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients((current) => current.filter((_, i) => i !== index));
  };

  const handleAddStep = () => {
    setSteps((current) => [
      ...current,
      { order: current.length + 1, instruction: '', estimatedTimeMinutes: 5, videoUrl: '' },
    ]);
  };

  const handleRemoveStep = (index: number) => {
    setSteps((current) => current
      .filter((_, i) => i !== index)
      .map((step, idx) => ({ ...step, order: idx + 1 })));
  };

  const handleUploadImageFile = async (file: File) => {
    setErrorMessage('');
    setIsUploadingImage(true);
    try {
      const uploaded = await api.media.upload(file, 'recipes');
      setImageUrl(resolveMediaUrl(uploaded.url) || uploaded.url);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Falha ao enviar foto de capa.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleUploadMainVideoFile = async (file: File) => {
    setErrorMessage('');
    setIsUploadingVideo(true);
    try {
      const uploaded = await api.media.upload(file, 'recipes');
      setVideoUrl(resolveMediaUrl(uploaded.url) || uploaded.url);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Falha ao enviar vídeo da receita.');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleUploadGalleryImages = async (files: FileList) => {
    setErrorMessage('');
    setIsUploadingGalleryImage(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files)) {
        const uploaded = await api.media.upload(file, 'recipes');
        const resolved = resolveMediaUrl(uploaded.url) || uploaded.url;
        if (resolved) added.push(resolved);
      }
      setGalleryImages((prev) => Array.from(new Set([...prev, ...added])).slice(0, 10));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Falha ao enviar fotos extras da galeria.');
    } finally {
      setIsUploadingGalleryImage(false);
    }
  };

  const handleUploadExtraVideoFile = async (file: File) => {
    setErrorMessage('');
    setIsUploadingExtraVideo(true);
    try {
      const uploaded = await api.media.upload(file, 'recipes');
      const resolved = resolveMediaUrl(uploaded.url) || uploaded.url;
      if (resolved) {
        setExtraVideos((prev) => Array.from(new Set([...prev, resolved])).slice(0, 5));
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Falha ao enviar vídeo complementar.');
    } finally {
      setIsUploadingExtraVideo(false);
    }
  };

  const handleUploadStepVideoFile = async (index: number, file: File) => {
    setErrorMessage('');
    setUploadingStepIdx(index);
    try {
      const uploaded = await api.media.upload(file, 'steps');
      const finalUrl = resolveMediaUrl(uploaded.url) || uploaded.url;
      setSteps((current) =>
        current.map((item, itemIndex) => (itemIndex === index ? { ...item, videoUrl: finalUrl } : item))
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : `Falha ao enviar vídeo do passo ${index + 1}.`);
    } finally {
      setUploadingStepIdx(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const validIngredients = ingredients.filter((i) => i.name.trim() && i.quantity.trim());
    const validSteps = steps.filter((s) => s.instruction.trim());

    if (currentStep === 1) {
      if (!title.trim() || !description.trim()) {
        setErrorMessage('Preencha o nome e a descrição para continuar.');
        return;
      }
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      if (validIngredients.length === 0) {
        setErrorMessage('Adicione ao menos um ingrediente com quantidade.');
        return;
      }

      const consolidatedMap = new Map<string, { name: string; quantity: string }>();
      for (const ing of validIngredients) {
        const key = normalizeIngredientKey(ing.name) || ing.name.trim().toLowerCase();
        const prev = consolidatedMap.get(key);
        if (prev) {
          prev.quantity = sumOrCombineQuantities(prev.quantity, ing.quantity);
        } else {
          consolidatedMap.set(key, { name: ing.name.trim(), quantity: ing.quantity.trim() });
        }
      }
      const dedupedIngredients = Array.from(consolidatedMap.values());
      setIngredients(dedupedIngredients);
      let nextCatalog = catalog;
      for (const ing of dedupedIngredients) {
        nextCatalog = recordSavedItem({ name: ing.name, quantity: ing.quantity });
      }
      setCatalog(nextCatalog);

      setCurrentStep(3);
      return;
    }

    if (validSteps.length === 0) {
      setErrorMessage('Adicione ao menos uma etapa de preparo.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const resolvedCover = imageUrl.trim() ? resolveMediaUrl(imageUrl.trim()) || imageUrl.trim() : undefined;
      const resolvedMainVideo = videoUrl.trim() ? resolveMediaUrl(videoUrl.trim()) || videoUrl.trim() : undefined;
      const resolvedExtraImages = Array.from(
        new Set(
          galleryImages
            .map((u) => resolveMediaUrl(u.trim()) || u.trim())
            .filter((u) => Boolean(u) && u !== resolvedCover)
        )
      ).slice(0, 10);
      const resolvedExtraVideos = Array.from(
        new Set(
          extraVideos
            .map((u) => resolveMediaUrl(u.trim()) || u.trim())
            .filter((u) => Boolean(u) && u !== resolvedMainVideo)
        )
      ).slice(0, 5);

      const created = await api.recipes.create({
        title,
        description,
        difficultyLevel,
        estimatedTimeMinutes: Number(estimatedTimeMinutes),
        servings: Number(servings),
        imageUrl: resolvedCover,
        images: resolvedExtraImages,
        videoUrl: resolvedMainVideo,
        videos: resolvedExtraVideos,
        tags: parsedTags,
        ingredients: validIngredients,
        steps: validSteps.map((step) => ({
          order: step.order,
          instruction: step.instruction.trim(),
          estimatedTimeMinutes: Number(step.estimatedTimeMinutes) || 5,
          videoUrl: step.videoUrl?.trim() ? resolveMediaUrl(step.videoUrl.trim()) || step.videoUrl.trim() : null,
        })),
      });

      router.push(`/recipes/${created.id || ''}`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível publicar a receita. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const creationSteps = [
    { title: 'Receita', detail: 'O essencial', icon: ChefHat },
    { title: 'Ingredientes', detail: 'Sua lista', icon: Carrot },
    { title: 'Preparo', detail: 'Passo a passo', icon: CookingPot },
  ];

  const inputClassName = 'w-full rounded-xl border-2 border-[#0C0A09]/15 bg-[#FFF9F2] px-3.5 py-3 text-sm font-semibold text-[#0C0A09] outline-none transition focus:border-[#F57820] focus:ring-2 focus:ring-[#F57820]/15';
  const previewImage = resolveMediaUrl(imageUrl.trim()) || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';
  const resolvedPreviewVideo = resolveMediaUrl(videoUrl.trim());
  const previewYouTubeId = extractYouTubeVideoId(resolvedPreviewVideo);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/feed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              onClick={handleBack}
              className="mb-5 inline-flex items-center gap-2 text-xs font-black text-[#55514C] transition hover:text-[#F57820]"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] shadow-[3px_3px_0_#0C0A09]">
                <ChefHat className="h-5 w-5 text-[#0C0A09]" />
              </span>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#D8620D]">Caderno da comunidade</p>
                <h1 className="font-display text-2xl font-black text-[#0C0A09] sm:text-3xl">Nova receita</h1>
              </div>
            </div>
            <p className="mt-3 max-w-xl text-sm font-medium text-[#68645E]">
              Da sua cozinha para a comunidade Tempera.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start rounded-xl border border-[#0C0A09]/10 bg-white px-4 py-3 sm:self-auto">
            <span className="text-xs font-bold text-[#4A4640]">Etapa {currentStep} <span className="text-[#99938A]">/ 3</span></span>
          </div>
        </div>

        <nav aria-label="Progresso da criação" className="relative mb-7 grid grid-cols-3">
          <div className="absolute left-[16.66%] right-[16.66%] top-5 h-1 rounded-full bg-[#E7E1D7]">
            <div
              className="h-full rounded-full bg-[#F57820] transition-[width] duration-500 ease-out"
              style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
            />
          </div>
          {creationSteps.map((item, index) => {
            const stepNumber = index + 1;
            const StepIcon = item.icon;
            const isComplete = stepNumber < currentStep;
            const isCurrent = stepNumber === currentStep;
            return (
              <button
                key={item.title}
                type="button"
                disabled={stepNumber >= currentStep}
                onClick={() => setCurrentStep(stepNumber)}
                aria-current={isCurrent ? 'step' : undefined}
                className="group relative z-10 flex flex-col items-center gap-2 disabled:cursor-default"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                  isComplete
                    ? 'border-[#0C0A09] bg-[#0C0A09] text-white'
                    : isCurrent
                      ? 'border-[#0C0A09] bg-[#FED74C] text-[#0C0A09] shadow-[0_0_0_5px_#FFF9F2]'
                      : 'border-[#D8D1C7] bg-[#FFF9F2] text-[#9A9389]'
                }`}>
                  {isComplete ? <Check className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
                </span>
                <span className={`text-center text-[11px] font-black sm:text-xs ${isCurrent ? 'text-[#0C0A09]' : isComplete ? 'text-[#4A4640]' : 'text-[#9A9389]'}`}>
                  {item.title}
                  <span className="hidden font-medium sm:block">{item.detail}</span>
                </span>
              </button>
            );
          })}
        </nav>

        {errorMessage && (
          <div role="alert" className="mb-5 rounded-xl border-2 border-[#DC2626]/20 bg-[#FEE2E2] p-3.5 text-sm font-bold text-[#B91C1C] animate-spring-pop">
            {errorMessage}
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <form onSubmit={handleSubmit} className="min-w-0">
            <section key={currentStep} className="rounded-2xl border-2 border-[#0C0A09] bg-white p-5 shadow-[5px_5px_0_#0C0A09] animate-tab-slide motion-reduce:animate-none sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4 border-b border-[#0C0A09]/10 pb-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#D8620D]">Etapa 0{currentStep}</p>
                  <h2 className="mt-1 font-display text-xl font-black text-[#0C0A09] sm:text-2xl">
                    {creationSteps[currentStep - 1].title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#787878]">
                    {currentStep === 1 && 'Conte o que torna esse prato especial.'}
                    {currentStep === 2 && 'Liste os ingredientes e as quantidades.'}
                    {currentStep === 3 && 'Organize o preparo em passos simples.'}
                  </p>
                </div>
                <span className="hidden rounded-lg bg-[#FFF1E0] px-2.5 py-1.5 text-[10px] font-black text-[#A84B12] sm:block">{currentStep} de 3</span>
              </div>

              {currentStep === 1 && (
                <div className="space-y-5">
                  <div>
                    <label htmlFor="recipe-title" className="mb-1.5 block text-xs font-black text-[#0C0A09]">Nome da receita <span className="text-[#D8620D]">*</span></label>
                    <input id="recipe-title" type="text" placeholder="Ex.: Frango com laranja e gengibre" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClassName} />
                  </div>

                  <div>
                    <label htmlFor="recipe-description" className="mb-1.5 block text-xs font-black text-[#0C0A09]">Descrição <span className="text-[#D8620D]">*</span></label>
                    <textarea id="recipe-description" placeholder="Sabor, textura ou uma dica que ajude outras pessoas a preparar." value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={`${inputClassName} resize-y`} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block text-xs font-black text-[#0C0A09">
                      Dificuldade
                      <select value={difficultyLevel} onChange={(e) => setDifficultyLevel(e.target.value as DifficultyLevel)} className={`${inputClassName} mt-1.5`}>
                        <option value="BEGINNER">Iniciante</option>
                        <option value="INTERMEDIATE">Intermediária</option>
                        <option value="ADVANCED">Avançada</option>
                      </select>
                    </label>
                    <label className="block text-xs font-black text-[#0C0A09">
                      Tempo (min)
                      <span className="relative mt-1.5 block">
                        <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D877E]" />
                        <input type="number" min={5} max={240} value={estimatedTimeMinutes} onChange={(e) => setEstimatedTimeMinutes(Number(e.target.value))} className={`${inputClassName} pl-9`} />
                      </span>
                    </label>
                    <label className="block text-xs font-black text-[#0C0A09">
                      Porções
                      <span className="relative mt-1.5 block">
                        <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D877E]" />
                        <input type="number" min={1} max={20} value={servings} onChange={(e) => setServings(Number(e.target.value))} className={`${inputClassName} pl-9`} />
                      </span>
                    </label>
                  </div>

                  <div>
                    <label htmlFor="recipe-tags" className="mb-1.5 block text-xs font-black text-[#0C0A09]">Tags e restrições</label>
                    <input id="recipe-tags" type="text" placeholder="Sem glúten, vegetariana, rápida" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className={inputClassName} />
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
                              if (file) void handleUploadImageFile(file);
                            }}
                          />
                        </label>
                      </div>
                      <input id="recipe-image" type="url" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={inputClassName} />
                    </div>

                    {/* Galeria de Fotos Extras */}
                    <div className="rounded-xl border border-[#0C0A09]/10 bg-[#FFF9F2] p-3.5">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-black text-[#0C0A09]">
                          <ImageIcon className="h-3.5 w-3.5 text-[#F57820]" /> Fotos extras da galeria ({galleryImages.length}/10)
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
                          value={galleryUrlDraft}
                          onChange={(e) => setGalleryUrlDraft(e.target.value)}
                          className={`${inputClassName} bg-white`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = resolveMediaUrl(galleryUrlDraft.trim()) || galleryUrlDraft.trim();
                            if (!next) return;
                            setGalleryImages((prev) => Array.from(new Set([...prev, next])).slice(0, 10));
                            setGalleryUrlDraft('');
                          }}
                          className="shrink-0 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-3 text-xs font-black text-[#0C0A09] hover:bg-[#FDE047] cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      {galleryImages.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {galleryImages.map((img, idx) => (
                            <div key={`${img}-${idx}`} className="relative h-16 w-16 overflow-hidden rounded-xl border-2 border-[#0C0A09] bg-white">
                              <Image src={resolveMediaUrl(img) || img} alt={`Foto extra ${idx + 1}`} fill className="object-cover" unoptimized />
                              <button
                                type="button"
                                onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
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
                          {videoUrl && (
                            <button
                              type="button"
                              onClick={() => setVideoUrl('')}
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
                                if (file) void handleUploadMainVideoFile(file);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <input
                        id="recipe-video"
                        type="url"
                        placeholder="https://... (.mp4, YouTube ou envie um arquivo acima)"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        className={`${inputClassName} bg-white`}
                      />
                      {resolvedPreviewVideo && !previewYouTubeId && (
                        <div className="mt-3 aspect-video max-h-48 w-full overflow-hidden rounded-xl border-2 border-[#0C0A09] bg-black">
                          <TemperaVideoPlayer
                            src={resolvedPreviewVideo}
                            title={title || 'Pré-visualização do vídeo'}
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
                          <Video className="h-3.5 w-3.5 text-[#F57820]" /> Vídeos extras no carrossel ({extraVideos.length}/5)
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
                              if (file) void handleUploadExtraVideoFile(file);
                            }}
                          />
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="Cole outro link MP4 ou YouTube e clique em +"
                          value={extraVideoUrlDraft}
                          onChange={(e) => setExtraVideoUrlDraft(e.target.value)}
                          className={`${inputClassName} bg-white`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = resolveMediaUrl(extraVideoUrlDraft.trim()) || extraVideoUrlDraft.trim();
                            if (!next) return;
                            setExtraVideos((prev) => Array.from(new Set([...prev, next])).slice(0, 5));
                            setExtraVideoUrlDraft('');
                          }}
                          className="shrink-0 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-3 text-xs font-black text-[#0C0A09] hover:bg-[#FDE047] cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      {extraVideos.length > 0 && (
                        <ul className="mt-2.5 space-y-1.5">
                          {extraVideos.map((vid, idx) => (
                            <li
                              key={`${vid}-${idx}`}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[#0C0A09]/15 bg-white px-2.5 py-1.5 text-xs"
                            >
                              <span className="truncate font-semibold text-[#0C0A09]">
                                Vídeo extra #{idx + 1}: {vid}
                              </span>
                              <button
                                type="button"
                                onClick={() => setExtraVideos((prev) => prev.filter((_, i) => i !== idx))}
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
              )}

              {currentStep === 2 && (
                <div className="space-y-3">
                  {ingredients.map((ingredient, index) => {
                    const rowSuggestions =
                      focusedIngredientIdx === index && ingredient.name.trim().length > 0
                        ? getItemSuggestions(
                            ingredient.name,
                            catalog,
                            ingredients
                              .filter((_, idx) => idx !== index && Boolean(_.name.trim()))
                              .map((i) => ({ name: i.name, quantity: i.quantity })),
                            5
                          )
                        : [];

                    return (
                      <div key={index} className="space-y-1.5">
                        <div className="grid grid-cols-[38px_minmax(0,1fr)_36px] gap-2.5 sm:grid-cols-[42px_minmax(0,1fr)_minmax(150px,0.65fr)_40px] sm:items-center">
                          <span className="row-span-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#E7F0E8] text-xs font-black text-[#416B4D] sm:row-span-1">{String(index + 1).padStart(2, '0')}</span>
                          <input
                            aria-label={`Ingrediente ${index + 1}`}
                            type="text"
                            placeholder="Ingrediente"
                            value={ingredient.name}
                            onFocus={() => setFocusedIngredientIdx(index)}
                            onBlur={() => window.setTimeout(() => setFocusedIngredientIdx((cur) => (cur === index ? null : cur)), 160)}
                            onChange={(e) => {
                              setFocusedIngredientIdx(index);
                              setIngredients((current) =>
                                current.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, name: e.target.value } : item
                                )
                              );
                            }}
                            autoComplete="off"
                            className={inputClassName}
                          />
                          <input aria-label={`Quantidade do ingrediente ${index + 1}`} type="text" placeholder="Quantidade" value={ingredient.quantity} onChange={(e) => setIngredients((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: e.target.value } : item))} className={`${inputClassName} col-start-2 sm:col-start-auto`} />
                          {ingredients.length > 1 && (
                            <button type="button" onClick={() => handleRemoveIngredient(index)} aria-label={`Remover ingrediente ${index + 1}`} className="col-start-3 row-start-1 flex h-9 w-9 items-center justify-center justify-self-end rounded-lg text-[#9A5147] transition hover:bg-[#FEE2E2] sm:col-start-auto sm:row-auto">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        {rowSuggestions.length > 0 && (
                          <div className="ml-11 sm:ml-13 flex flex-wrap gap-1.5 rounded-lg border border-[#0C0A09]/15 bg-[#FFF9F2] p-2">
                            {rowSuggestions.map((sug) => (
                              <button
                                key={sug.key}
                                type="button"
                                onMouseDown={(ev) => {
                                  ev.preventDefault();
                                  setIngredients((current) =>
                                    current.map((item, itemIndex) =>
                                      itemIndex === index
                                        ? {
                                            name: sug.name,
                                            quantity: item.quantity.trim() ? item.quantity : sug.lastQuantity,
                                          }
                                        : item
                                    )
                                  );
                                  setFocusedIngredientIdx(null);
                                }}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                                  sug.inCurrentList
                                    ? 'border-[#F57820]/40 bg-[#FFEDD5] text-[#9A3412]'
                                    : 'border-[#0C0A09]/15 bg-white text-[#0C0A09] hover:bg-[#FED74C]'
                                }`}
                              >
                                <span>{sug.name}</span>
                                {sug.inCurrentList && <span className="text-[10px]">(já na receita · vai somar)</span>}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <button type="button" onClick={handleAddIngredient} className="mt-2 inline-flex items-center gap-2 rounded-lg border-2 border-dashed border-[#8DAD91] px-3.5 py-2.5 text-xs font-black text-[#416B4D] transition hover:bg-[#E7F0E8]">
                    <Plus className="h-4 w-4" /> Adicionar ingrediente
                  </button>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-3">
                  {steps.map((step, index) => (
                    <article key={index} className="rounded-xl border border-[#0C0A09]/10 bg-[#FFF9F2] p-3.5 sm:p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-xs font-black text-[#0C0A09]"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FED74C]">{step.order}</span>Passo {step.order}</span>
                        <div className="flex items-center gap-2">
                          <label className="relative flex items-center">
                            <Clock className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8D877E]" />
                            <input aria-label={`Tempo do passo ${step.order}`} type="number" min={1} max={240} value={step.estimatedTimeMinutes || 5} onChange={(e) => setSteps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, estimatedTimeMinutes: Number(e.target.value) } : item))} className="w-22 rounded-lg border border-[#0C0A09]/15 bg-white py-2 pl-8 pr-2 text-xs font-bold text-[#0C0A09] outline-none focus:border-[#F57820]" />
                          </label>
                          {steps.length > 1 && (
                            <button type="button" onClick={() => handleRemoveStep(index)} aria-label={`Remover passo ${step.order}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9A5147] transition hover:bg-[#FEE2E2]">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      <textarea aria-label={`Instrução do passo ${step.order}`} placeholder="Descreva o que fazer nesta etapa..." value={step.instruction} onChange={(e) => setSteps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, instruction: e.target.value } : item))} rows={2} className={`${inputClassName} resize-y bg-white`} />
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          aria-label={`Vídeo do passo ${step.order}`}
                          type="url"
                          placeholder="Vídeo do passo (opcional: MP4 ou YouTube)"
                          value={step.videoUrl || ''}
                          onChange={(e) =>
                            setSteps((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, videoUrl: e.target.value } : item
                              )
                            )
                          }
                          className={`${inputClassName} flex-1 bg-white py-2 text-xs`}
                        />
                        <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-3 py-2 text-[11px] font-black text-[#0C0A09] transition hover:bg-[#FDE047]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploadingStepIdx === index ? 'Enviando...' : 'Vídeo do passo'}</span>
                          <input
                            type="file"
                            accept="video/mp4,video/quicktime,video/webm"
                            disabled={uploadingStepIdx === index}
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (file) void handleUploadStepVideoFile(index, file);
                            }}
                          />
                        </label>
                      </div>
                    </article>
                  ))}
                  <button type="button" onClick={handleAddStep} className="mt-2 inline-flex items-center gap-2 rounded-lg border-2 border-dashed border-[#E1A16E] px-3.5 py-2.5 text-xs font-black text-[#A84B12] transition hover:bg-[#FFF1E0]">
                    <Plus className="h-4 w-4" /> Adicionar passo
                  </button>
                </div>
              )}

              <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#0C0A09]/10 pt-5">
                <button
                  type="button"
                  onClick={() => currentStep === 1 ? handleBack() : setCurrentStep((step) => step - 1)}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black text-[#55514C] transition hover:bg-[#F5F1EA]"
                >
                  <ArrowLeft className="h-4 w-4" /> {currentStep === 1 ? 'Cancelar' : 'Anterior'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#0C0A09] bg-[#F57820] px-5 py-2.5 text-xs font-black text-white shadow-[3px_3px_0_#0C0A09] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D8620D] hover:shadow-[4px_5px_0_#0C0A09] disabled:cursor-wait disabled:opacity-60 sm:px-6"
                >
                  {isSubmitting ? 'Publicando...' : currentStep === 3 ? <><Check className="h-4 w-4" /> Publicar receita</> : <>Continuar <ArrowRight className="h-4 w-4" /></>}
                </button>
              </div>
            </section>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="overflow-hidden rounded-2xl border-2 border-[#0C0A09] bg-white shadow-[4px_4px_0_#0C0A09]">
              <div className="relative aspect-4/3 bg-[#E7F0E8]">
                <Image src={previewImage} alt={title ? `Prévia de ${title}` : 'Prévia da receita'} fill sizes="(max-width: 1024px) 100vw, 300px" className="object-cover" unoptimized />
                <span className="absolute left-3 top-3 rounded-md border border-white/70 bg-white/90 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-[#0C0A09]">Prévia</span>
              </div>
              <div className="p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#D8620D]">Sua receita</p>
                <h3 className="mt-1 line-clamp-2 font-display text-lg font-black text-[#0C0A09]">{title || 'O nome aparece aqui'}</h3>
                <p className="mt-1 line-clamp-2 text-xs font-medium text-[#787878]">{description || 'Uma breve descrição dá o tom do prato.'}</p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#0C0A09]/10 pt-3">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF1E0] px-2 py-1 text-[10px] font-bold text-[#7A411B]"><Clock className="h-3 w-3" />{estimatedTimeMinutes} min</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#E7F0E8] px-2 py-1 text-[10px] font-bold text-[#416B4D]"><Users className="h-3 w-3" />{servings} porções</span>
                  {resolvedPreviewVideo && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FED74C] px-2 py-1 text-[10px] font-black text-[#0C0A09]"><Video className="h-3 w-3" />Com vídeo</span>
                  )}
                </div>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#0C0A09]/10 bg-white p-3.5">
                <p className="text-[10px] font-bold text-[#787878]">Ingredientes</p>
                <p className="mt-1 font-display text-xl font-black text-[#0C0A09]">{ingredients.length}</p>
              </div>
              <div className="rounded-xl border border-[#0C0A09]/10 bg-white p-3.5">
                <p className="text-[10px] font-bold text-[#787878]">Passos</p>
                <p className="mt-1 font-display text-xl font-black text-[#0C0A09]">{steps.length}</p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
