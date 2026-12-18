'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, ShieldAlert } from 'lucide-react';
import AppHeader from '../../../../components/layout/AppHeader';
import ApiStatusBanner from '../../../../components/layout/ApiStatusBanner';
import CreateRecipeBasicStep, {
  INITIAL_BASIC_FORM,
  type BasicRecipeFormState,
} from '../../../../components/recipes/create/CreateRecipeBasicStep';
import CreateRecipeIngredientsStep, {
  consolidateIngredients,
  type IngredientDraft,
} from '../../../../components/recipes/create/CreateRecipeIngredientsStep';
import CreateRecipeStepsStep, {
  type StepDraft,
} from '../../../../components/recipes/create/CreateRecipeStepsStep';
import CreateRecipeLivePreview, {
  CREATION_STEPS,
  CreateRecipeStepHeader,
  hasRecipeMedia,
} from '../../../../components/recipes/create/CreateRecipeLivePreview';
import { api } from '../../../../services/api';
import { ensureAuthenticatedSession } from '../../../../services/authSession';
import { useSessionGate } from '../../../../hooks/useSessionGate';
import type { Nutrition, Recipe } from '../../../../types/api';
import { loadSavedCatalog, recordSavedItem, type SavedItemEntry } from '../../../../utils/itemCatalog';
import { resolveMediaUrl } from '../../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../../utils/friendlyError';
import {
  formatRecipeTags,
  parseRecipeTagsInput,
} from '../../../../utils/recipeFormatting';

const INPUT_CLASS_NAME =
  'w-full rounded-xl border-2 border-[#0C0A09]/15 bg-[#FFF9F2] px-3.5 py-3 text-sm font-semibold text-[#0C0A09] outline-none transition focus:border-[#F57820] focus:ring-2 focus:ring-[#F57820]/15';

const STEP_SUBTITLES: Record<number, string> = {
  1: 'Atualize informações principais, tags, mídia e dados nutricionais.',
  2: 'Ajuste os ingredientes e suas quantidades.',
  3: 'Revise ou adicione etapas do modo de preparo.',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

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

export default function EditRecipePage({ params }: PageProps) {
  const gate = useSessionGate('auth-only');
  const resolvedParams = use(params);
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [accessError, setAccessError] = useState('');
  const [recipe, setRecipe] = useState<Recipe | null>(null);

  const [form, setForm] = useState<BasicRecipeFormState>(INITIAL_BASIC_FORM);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([{ name: '', quantity: '' }]);
  const [steps, setSteps] = useState<StepDraft[]>([{ order: 1, instruction: '', estimatedTimeMinutes: 5, videoUrl: '' }]);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);

  useEffect(() => {
    setCatalog(loadSavedCatalog());
  }, []);

  useEffect(() => {
    let active = true;

    const loadRecipeForEdit = async () => {
      setIsLoading(true);
      setAccessError('');

      try {
        const user = await ensureAuthenticatedSession();

        const loadedRecipe = await api.recipes.getById(resolvedParams.id);
        if (!active) return;

        if (!user) {
          setAccessError('Entre na sua conta para editar esta receita.');
          return;
        }

        const canEdit = user.role === 'ADMIN' || (loadedRecipe.createdBy && loadedRecipe.createdBy === user.uid);
        if (!canEdit) {
          setAccessError('Você não tem permissão para editar esta receita.');
          return;
        }

        setRecipe(loadedRecipe);
        setForm({
          title: loadedRecipe.title || '',
          description: loadedRecipe.description || '',
          difficultyLevel: loadedRecipe.difficultyLevel || 'BEGINNER',
          estimatedTimeMinutes: loadedRecipe.estimatedTimeMinutes || 25,
          servings: loadedRecipe.servings || 2,
          imageUrl: loadedRecipe.imageUrl || '',
          galleryImages: loadedRecipe.images || [],
          galleryUrlDraft: '',
          videoUrl: loadedRecipe.videoUrl || '',
          extraVideos: loadedRecipe.videos || [],
          extraVideoUrlDraft: '',
          tagsInput: formatRecipeTags(loadedRecipe.tags).join(', '),
          nutrition: {
            calories: loadedRecipe.nutrition?.calories || '',
            carbs: loadedRecipe.nutrition?.carbs || '',
            protein: loadedRecipe.nutrition?.protein || '',
            fat: loadedRecipe.nutrition?.fat || '',
            fiber: loadedRecipe.nutrition?.fiber || '',
          },
        });

        setIngredients(
          loadedRecipe.ingredients && loadedRecipe.ingredients.length > 0
            ? loadedRecipe.ingredients.map((ing) => ({ name: ing.name, quantity: ing.quantity }))
            : [{ name: '', quantity: '' }]
        );

        setSteps(
          loadedRecipe.steps && loadedRecipe.steps.length > 0
            ? loadedRecipe.steps.map((st, idx) => ({
                order: idx + 1,
                instruction: st.instruction,
                estimatedTimeMinutes: st.estimatedTimeMinutes || 5,
                videoUrl: st.videoUrl || '',
              }))
            : [{ order: 1, instruction: '', estimatedTimeMinutes: 5, videoUrl: '' }]
        );
      } catch (err) {
        if (!active) return;
        setAccessError(
          sanitizeErrorMessage(
            err,
            'Não foi possível carregar a receita para edição.',
            'carregar-receita'
          )
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadRecipeForEdit();
    return () => {
      active = false;
    };
  }, [resolvedParams.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipe) return;
    setErrorMessage('');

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

    if (
      !hasRecipeMedia({
        imageUrl: form.imageUrl,
        galleryImages: form.galleryImages,
        videoUrl: form.videoUrl,
        extraVideos: form.extraVideos,
        steps,
      })
    ) {
      setErrorMessage('A receita precisa ter ao menos uma imagem ou vídeo.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedTags = parseRecipeTagsInput(form.tagsInput);
      const resolvedCover = form.imageUrl.trim() ? resolveMediaUrl(form.imageUrl.trim()) || form.imageUrl.trim() : null;
      const resolvedMainVideo = form.videoUrl.trim() ? resolveMediaUrl(form.videoUrl.trim()) || form.videoUrl.trim() : null;
      const nutritionPayload = buildOptionalNutrition(form.nutrition);

      await api.recipes.update(recipe.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        difficultyLevel: form.difficultyLevel,
        estimatedTimeMinutes: Math.max(1, Number(form.estimatedTimeMinutes) || 25),
        servings: Math.max(1, Number(form.servings) || 2),
        imageUrl: resolvedCover,
        images: resolveUniqueMedia(form.galleryImages, resolvedCover || undefined, 10),
        videoUrl: resolvedMainVideo,
        videos: resolveUniqueMedia(form.extraVideos, resolvedMainVideo || undefined, 5),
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

      router.push(`/recipes/${recipe.id}`);
    } catch (error) {
      setErrorMessage(
        sanitizeErrorMessage(
          error,
          'Não foi possível salvar as alterações da receita.',
          'receita'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push(`/recipes/${resolvedParams.id}`);
  };

  if (gate.status === 'checking' || gate.status === 'unauthenticated' || isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex flex-col">
        <AppHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-[#0C0A09] border-t-[#FED74C] rounded-full animate-spin mx-auto" />
            <p className="font-display font-black text-sm text-[#0C0A09]">Carregando receita para edição...</p>
          </div>
        </div>
      </div>
    );
  }

  if (accessError || !recipe) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex flex-col">
        <AppHeader />
        <ApiStatusBanner />
        <main className="mx-auto max-w-xl w-full px-4 py-12 flex-1">
          <div className="rounded-3xl border-2 border-[#0C0A09] bg-white p-8 text-center shadow-[5px_5px_0_#0C0A09] space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl border-2 border-[#0C0A09] bg-[#FEE2E2] flex items-center justify-center">
              <ShieldAlert className="w-7 h-7 text-[#DC2626]" />
            </div>
            <h1 className="font-display text-xl font-black text-[#0C0A09]">Não foi possível editar</h1>
            <p className="text-sm font-medium text-[#55514C]">{accessError || 'Receita não encontrada.'}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={`/recipes/${resolvedParams.id}`}
                className="rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-4 py-2.5 text-xs font-black text-[#0C0A09] shadow-[2px_2px_0_#0C0A09]"
              >
                Voltar à receita
              </Link>
              <Link
                href="/login"
                className="rounded-xl border-2 border-[#0C0A09] bg-white px-4 py-2.5 text-xs font-black text-[#0C0A09]"
              >
                Entrar na conta
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
        <CreateRecipeStepHeader
          mode="edit"
          currentStep={currentStep}
          onStepSelect={setCurrentStep}
          onBack={handleBack}
        />

        {errorMessage && (
          <div role="alert" className="mb-5 rounded-xl border-2 border-[#DC2626]/20 bg-[#FEE2E2] p-3.5 text-sm font-bold text-[#B91C1C]">
            {errorMessage}
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <form onSubmit={handleSubmit} className="min-w-0">
            <section key={currentStep} className="rounded-2xl border-2 border-[#0C0A09] bg-white p-5 shadow-[5px_5px_0_#0C0A09] sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4 border-b border-[#0C0A09]/10 pb-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#D8620D]">Etapa 0{currentStep}</p>
                  <h2 className="mt-1 font-display text-xl font-black text-[#0C0A09] sm:text-2xl">
                    {CREATION_STEPS[currentStep - 1].title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#787878]">{STEP_SUBTITLES[currentStep]}</p>
                </div>
                <span className="hidden rounded-lg bg-[#FFF1E0] px-2.5 py-1.5 text-[10px] font-black text-[#A84B12] sm:block">
                  {currentStep} de 3
                </span>
              </div>

              {currentStep === 1 && (
                <CreateRecipeBasicStep
                  form={form}
                  onFormChange={setForm}
                  inputClassName={INPUT_CLASS_NAME}
                  onError={setErrorMessage}
                  showGamificationMeter={false}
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
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#0C0A09] bg-[#F57820] px-5 py-2.5 text-xs font-black text-white shadow-[3px_3px_0_#0C0A09] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D8620D] hover:shadow-[4px_5px_0_#0C0A09] disabled:cursor-wait disabled:opacity-60 sm:px-6 cursor-pointer"
                >
                  {isSubmitting ? (
                    'Salvando...'
                  ) : currentStep === 3 ? (
                    <>
                      <Check className="h-4 w-4" /> Salvar alterações
                    </>
                  ) : (
                    <>
                      Continuar <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </section>
          </form>

          <CreateRecipeLivePreview
            mode="edit"
            title={form.title}
            description={form.description}
            imageUrl={form.imageUrl}
            videoUrl={form.videoUrl}
            estimatedTimeMinutes={form.estimatedTimeMinutes}
            servings={form.servings}
            ingredientsCount={ingredients.length}
            stepsCount={steps.length}
            tagsInput={form.tagsInput}
            nutrition={form.nutrition}
          />
        </div>
      </main>
    </div>
  );
}
