'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChefHat,
  Lock,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import AppHeader from '../../../components/layout/AppHeader';
import ApiStatusBanner from '../../../components/layout/ApiStatusBanner';
import CreateRecipeBasicStep, {
  INITIAL_BASIC_FORM,
  type BasicRecipeFormState,
} from '../../../components/recipes/create/CreateRecipeBasicStep';
import CreateRecipeIngredientsStep, {
  consolidateIngredients,
  type IngredientDraft,
} from '../../../components/recipes/create/CreateRecipeIngredientsStep';
import CreateRecipeStepsStep, {
  type StepDraft,
} from '../../../components/recipes/create/CreateRecipeStepsStep';
import CreateRecipeLivePreview, {
  CREATION_STEPS,
  CreateRecipeStepHeader,
  hasRecipeMedia,
} from '../../../components/recipes/create/CreateRecipeLivePreview';
import { api } from '../../../services/api';
import { ensureAuthenticatedSession } from '../../../services/authSession';
import { useSessionGate } from '../../../hooks/useSessionGate';
import { tokenStorage } from '../../../services/tokenStorage';
import type { Nutrition, RecipeCreationGamification } from '../../../types/api';
import { loadSavedCatalog, recordSavedItem, type SavedItemEntry } from '../../../utils/itemCatalog';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import { parseRecipeTagsInput } from '../../../utils/recipeFormatting';

const INPUT_CLASS_NAME =
  'w-full rounded-xl border-2 border-[#0C0A09]/15 bg-[#FFF9F2] px-3.5 py-3 text-sm font-semibold text-[#0C0A09] outline-none transition focus:border-[#F57820] focus:ring-2 focus:ring-[#F57820]/15';

const STEP_SUBTITLES: Record<number, string> = {
  1: 'Conte o que torna esse prato especial.',
  2: 'Liste os ingredientes e as quantidades.',
  3: 'Organize o preparo em passos simples.',
};

function resolveUniqueMedia(urls: string[], excluded: string | undefined, limit: number): string[] {
  return Array.from(
    new Set(
      urls
        .map((u) => resolveMediaUrl(u.trim()) || u.trim())
        .filter((u) => Boolean(u) && u !== excluded)
    )
  ).slice(0, limit);
}

function buildOptionalNutrition(nutrition: Nutrition): Nutrition | undefined {
  const entries = (Object.entries(nutrition) as Array<[keyof Nutrition, string]>)
    .map(([key, value]) => [key, value.trim()] as const)
    .filter(([, value]) => value.length > 0);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries) as unknown as Nutrition;
}

export default function CreateRecipePage() {
  const router = useRouter();
  const gate = useSessionGate('auth-only');
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [createdReward, setCreatedReward] = useState<{
    recipeId: string;
    recipeTitle: string;
    gamification: RecipeCreationGamification;
  } | null>(null);
  const redirectTimerRef = useRef<number | null>(null);

  const [form, setForm] = useState<BasicRecipeFormState>(INITIAL_BASIC_FORM);

  const [ingredients, setIngredients] = useState<IngredientDraft[]>([
    { name: '', quantity: '' },
  ]);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);

  useEffect(() => {
    let active = true;
    setCatalog(loadSavedCatalog());

    const verifySession = async () => {
      if (tokenStorage.isGuest()) {
        if (active) {
          setIsAuthenticated(false);
          setIsCheckingAuth(false);
        }
        return;
      }

      const sessionUser = await ensureAuthenticatedSession();
      if (!active) return;
      setIsAuthenticated(Boolean(sessionUser) && !tokenStorage.isGuest());
      setIsCheckingAuth(false);
    };

    if (gate.status === 'checking' || gate.status === 'unauthenticated') return;
    verifySession();

    return () => {
      active = false;
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, [gate.status]);

  const [steps, setSteps] = useState<StepDraft[]>([
    { order: 1, instruction: '', estimatedTimeMinutes: 5, videoUrl: '' },
  ]);

  const hasAnyMedia = hasRecipeMedia({
    imageUrl: form.imageUrl,
    galleryImages: form.galleryImages,
    videoUrl: form.videoUrl,
    extraVideos: form.extraVideos,
    steps,
  });

  const navigateToCreatedRecipe = (recipeId: string) => {
    if (redirectTimerRef.current) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    router.push(`/recipes/${recipeId}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (tokenStorage.isGuest() || !isAuthenticated) {
      setErrorMessage('Entre ou crie uma conta para publicar receitas.');
      return;
    }

    const validIngredients = ingredients.filter((i) => i.name.trim() && i.quantity.trim());
    const validSteps = steps.filter((s) => s.instruction.trim());

    if (currentStep === 1) {
      if (!form.title.trim() || !form.description.trim()) {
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

      const dedupedIngredients = consolidateIngredients(validIngredients);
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

    if (!hasAnyMedia) {
      setErrorMessage(
        'Adicione ao menos uma imagem ou vídeo da receita (na Etapa 1 ou em um passo) para publicar.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedTags = parseRecipeTagsInput(form.tagsInput);
      const resolvedCover = form.imageUrl.trim() ? resolveMediaUrl(form.imageUrl.trim()) || form.imageUrl.trim() : null;
      const resolvedMainVideo = form.videoUrl.trim() ? resolveMediaUrl(form.videoUrl.trim()) || form.videoUrl.trim() : undefined;
      const nutritionPayload = buildOptionalNutrition(form.nutrition);

      const created = await api.recipes.create({
        title: form.title,
        description: form.description,
        difficultyLevel: form.difficultyLevel,
        estimatedTimeMinutes: Math.max(1, Number(form.estimatedTimeMinutes) || 25),
        servings: Math.max(1, Number(form.servings) || 2),
        imageUrl: resolvedCover,
        images: resolveUniqueMedia(form.galleryImages, resolvedCover || undefined, 10),
        videoUrl: resolvedMainVideo,
        videos: resolveUniqueMedia(form.extraVideos, resolvedMainVideo, 5),
        tags: parsedTags,
        ...(nutritionPayload ? { nutrition: nutritionPayload } : {}),
        ingredients: validIngredients,
        steps: validSteps.map((step, idx) => ({
          order: idx + 1,
          instruction: step.instruction.trim(),
          estimatedTimeMinutes: Number(step.estimatedTimeMinutes) || 5,
          videoUrl: step.videoUrl?.trim() ? resolveMediaUrl(step.videoUrl.trim()) || step.videoUrl.trim() : null,
        })),
      });

      const targetId = created.id || '';
      if (created.gamification) {
        setCreatedReward({
          recipeId: targetId,
          recipeTitle: created.title || form.title,
          gamification: created.gamification,
        });
        redirectTimerRef.current = window.setTimeout(() => {
          router.push(`/recipes/${targetId}`);
        }, 2000);
      } else {
        router.push(`/recipes/${targetId}`);
      }
    } catch (error) {
      setErrorMessage(
        sanitizeErrorMessage(
          error,
          'Não foi possível publicar a receita agora. Tente novamente.',
          'receita'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/feed');
    }
  };

  if (gate.status === 'checking' || gate.status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
        {isCheckingAuth ? (
          <div className="bg-white neo-border neo-shadow rounded-3xl p-10 text-center space-y-3">
            <RefreshCw className="w-10 h-10 text-[#F57820] mx-auto animate-spin" />
            <p className="text-sm font-black text-[#0C0A09] font-display">
              Verificando sua sessão...
            </p>
          </div>
        ) : !isAuthenticated ? (
          <div className="mx-auto max-w-2xl space-y-5">
            <Link
              href="/feed"
              className="inline-flex items-center gap-1.5 text-xs font-black text-[#55514C] hover:text-[#0C0A09] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar para o Feed</span>
            </Link>

            <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-7 sm:p-10 text-center space-y-5">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FED74C] neo-border flex items-center justify-center">
                <ChefHat className="w-8 h-8 text-[#0C0A09]" />
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0C0A09] px-3.5 py-1 text-[11px] font-black uppercase tracking-wider text-[#FED74C]">
                <Lock className="w-3.5 h-3.5" />
                <span>Comunidade Tempera</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                  Criação de Receitas Autorais
                </h1>
                <p className="text-xs sm:text-sm text-[#55514C] max-w-lg mx-auto leading-relaxed">
                  A criação e publicação de receitas com fotos e vídeos é exclusiva para usuários cadastrados. Entre na sua conta ou crie uma conta gratuita para compartilhar seus pratos.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-1">
                <div className="rounded-2xl bg-[#FFF9F2] neo-border-sm p-3.5 space-y-1">
                  <p className="text-xs font-black text-[#0C0A09] font-display">
                    Publique com Fotos e Vídeos
                  </p>
                  <p className="text-[11px] text-[#55514C] leading-snug">
                    Envie imagens do prato e vídeos demonstrativos de cada etapa do preparo.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFF9F2] neo-border-sm p-3.5 space-y-1">
                  <p className="text-xs font-black text-[#0C0A09] font-display">
                    Ganhe Pontos e Conquistas
                  </p>
                  <p className="text-[11px] text-[#55514C] leading-snug">
                    Suba de nível e desbloqueie troféus ao contribuir com a comunidade.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFF9F2] neo-border-sm p-3.5 space-y-1">
                  <p className="text-xs font-black text-[#0C0A09] font-display">
                    Caderno Digital na Nuvem
                  </p>
                  <p className="text-[11px] text-[#55514C] leading-snug">
                    Suas receitas autorais ficam salvas e sincronizadas entre Web e App.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/register"
                  className="bg-[#F57820] hover:bg-[#D8620D] text-white px-6 py-3 rounded-xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black transition-transform active:scale-95"
                >
                  Criar Conta Gratuita
                </Link>
                <Link
                  href="/login"
                  className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-6 py-3 rounded-xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black transition-transform active:scale-95"
                >
                  Fazer Login
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            <CreateRecipeStepHeader
              currentStep={currentStep}
              onStepSelect={setCurrentStep}
              onBack={handleBack}
              rightAction={
                <Link
                  href="/history?tab=MINE"
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#0C0A09] bg-white px-3.5 py-2 text-xs font-black text-[#0C0A09] shadow-[2px_2px_0_#0C0A09] transition-colors hover:bg-[#FED74C]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#F57820]" />
                  <span>Minhas Receitas Criadas</span>
                </Link>
              }
            />

        {createdReward && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 rounded-2xl border-2 border-[#0C0A09] bg-[#FED74C] p-5 shadow-[5px_5px_0_#0C0A09] animate-spring-pop"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0C0A09] bg-white px-2.5 py-0.5 text-xs font-black text-[#0C0A09]">
                    <Trophy className="h-3.5 w-3.5 text-[#F57820]" />
                    Receita publicada!
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0C0A09] px-3 py-0.5 text-xs font-black text-[#FED74C]">
                    <Sparkles className="h-3.5 w-3.5" />
                    +{createdReward.gamification.pointsEarned} pts
                  </span>
                </div>
                <p className="font-display text-base font-black text-[#0C0A09]">
                  {createdReward.recipeTitle} já está no ar! Você soma {createdReward.gamification.totalPoints} pts (Nível{' '}
                  {createdReward.gamification.level} · {createdReward.gamification.levelTitle}).
                </p>
                {createdReward.gamification.newAchievementsUnlocked.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {createdReward.gamification.newAchievementsUnlocked.map((ach) => (
                      <span
                        key={ach.id}
                        className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0C0A09] bg-[#DCFCE7] px-2.5 py-1 text-xs font-black text-[#15803D]"
                      >
                        <span>{ach.icon}</span>
                        <span>{ach.title}</span>
                        <span>(+{ach.points} pts)</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigateToCreatedRecipe(createdReward.recipeId)}
                className="shrink-0 rounded-xl border-2 border-[#0C0A09] bg-[#0C0A09] px-4 py-2.5 text-xs font-black text-white shadow-[2px_2px_0_#F57820] hover:bg-[#2A2725] cursor-pointer"
              >
                Ver receita agora
              </button>
            </div>
          </div>
        )}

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
                    {CREATION_STEPS[currentStep - 1].title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#787878]">{STEP_SUBTITLES[currentStep]}</p>
                </div>
                <span className="hidden rounded-lg bg-[#FFF1E0] px-2.5 py-1.5 text-[10px] font-black text-[#A84B12] sm:block">{currentStep} de 3</span>
              </div>

              {currentStep === 1 && (
                <CreateRecipeBasicStep
                  form={form}
                  onFormChange={setForm}
                  inputClassName={INPUT_CLASS_NAME}
                  onError={setErrorMessage}
                />
              )}

              {currentStep === 2 && (
                <CreateRecipeIngredientsStep
                  ingredients={ingredients}
                  onIngredientsChange={setIngredients}
                  catalog={catalog}
                  inputClassName={INPUT_CLASS_NAME}
                />
              )}

              {currentStep === 3 && (
                <CreateRecipeStepsStep
                  steps={steps}
                  onStepsChange={setSteps}
                  inputClassName={INPUT_CLASS_NAME}
                  onError={setErrorMessage}
                />
              )}

              {currentStep === 3 && !hasAnyMedia && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#F57820]/50 bg-[#FFEDD5] px-4 py-3 text-xs font-bold text-[#9A3412]">
                  <span>Falta adicionar pelo menos 1 foto ou vídeo para poder publicar.</span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-3 py-1.5 text-xs font-black text-[#0C0A09] cursor-pointer hover:bg-[#FDE047]"
                  >
                    Ir para Etapa 1 e adicionar mídia
                  </button>
                </div>
              )}

              <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#0C0A09]/10 pt-5">
                <button
                  type="button"
                  onClick={() => (currentStep === 1 ? handleBack() : setCurrentStep((step) => step - 1))}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black text-[#55514C] transition hover:bg-[#F5F1EA] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" /> {currentStep === 1 ? 'Cancelar' : 'Anterior'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || Boolean(createdReward)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#0C0A09] bg-[#F57820] px-5 py-2.5 text-xs font-black text-white shadow-[3px_3px_0_#0C0A09] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D8620D] hover:shadow-[4px_5px_0_#0C0A09] disabled:cursor-wait disabled:opacity-60 sm:px-6 cursor-pointer"
                >
                  {isSubmitting ? 'Publicando...' : currentStep === 3 ? <><Check className="h-4 w-4" /> Publicar receita</> : <>Continuar <ArrowRight className="h-4 w-4" /></>}
                </button>
              </div>
            </section>
          </form>

          <CreateRecipeLivePreview
            title={form.title}
            description={form.description}
            imageUrl={form.imageUrl}
            videoUrl={form.videoUrl}
            estimatedTimeMinutes={form.estimatedTimeMinutes}
            servings={form.servings}
            ingredientsCount={ingredients.filter((i) => i.name.trim() && i.quantity.trim()).length}
            stepsCount={steps.filter((s) => s.instruction.trim()).length}
            tagsInput={form.tagsInput}
            nutrition={form.nutrition}
          />
        </div>
          </>
        )}
      </main>
    </div>
  );
}
