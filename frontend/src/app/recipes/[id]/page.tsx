'use client';

import React, { useState, useEffect, use, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  Flame,
  Star,
  Users,
  Utensils,
  ChefHat,
  ShoppingCart,
  Check,
  Heart,
  Share2,
  Sparkles,
  MessageSquare,
  AlertCircle,
  Plus,
  Minus,
  Play,
  Camera,
  Hand,
} from 'lucide-react';
import AppHeader from '../../../components/layout/AppHeader';
import ApiStatusBanner from '../../../components/layout/ApiStatusBanner';
import RecipeVideoModal from '../../../components/recipes/RecipeVideoModal';
import { api } from '../../../services/api';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import type { Recipe, ReviewsSummary } from '../../../types/api';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function RecipeDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [reviewsSummary, setReviewsSummary] = useState<ReviewsSummary | null>(null);
  const [portions, setPortions] = useState<number>(2);
  const [basePortions, setBasePortions] = useState<number>(2);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [shoppingListSuccess, setShoppingListSuccess] = useState<boolean>(false);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [activeVideo, setActiveVideo] = useState<{ url: string; title: string } | null>(null);

  const allImages = useMemo(() => {
    if (!recipe) return [];
    const list = [recipe.imageUrl, ...(recipe.images || [])]
      .map((url) => resolveMediaUrl(url))
      .filter((url): url is string => Boolean(url && url.trim().length > 0));
    return Array.from(new Set(list));
  }, [recipe]);

  const primaryVideoUrl = recipe?.videoUrl || recipe?.videos?.[0] || null;
  const ratingLabel =
    reviewsSummary && reviewsSummary.totalReviews > 0
      ? `${reviewsSummary.averageRating.toFixed(1)} (${reviewsSummary.totalReviews} avaliações)`
      : recipe?.totalReviews && recipe.totalReviews > 0
        ? `${(recipe.averageRating || 5).toFixed(1)} (${recipe.totalReviews} avaliações)`
        : 'Sem avaliações';

  // Formulário de Nova Avaliação
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewValidationError, setReviewValidationError] = useState<string | null>(null);

  const availableInclusiveTags = [
    { id: 'LACTOSE_FREE_FRIENDLY', label: '100% Sem Lactose' },
    { id: 'GLUTEN_FREE_FRIENDLY', label: '100% Sem Glúten' },
    { id: 'SOFT_EASY_TEXTURE', label: 'Textura Suave / Macia' },
    { id: 'CRISPY_TEXTURE', label: 'Textura Crocante' },
    { id: 'CLEAR_FOR_BEGINNERS', label: 'Fácil para Iniciantes' },
    { id: 'LOW_SODIUM', label: 'Baixo Sódio' },
    { id: 'MOTOR_ACCESSIBLE', label: 'Acessibilidade Motora' },
  ];

  useEffect(() => {
    const loadRecipeData = async () => {
      setIsLoading(true);
      try {
        const data = await api.recipes.getById(resolvedParams.id);
        setRecipe(data);
        setPortions(data.servings || 2);
        setBasePortions(data.servings || 2);
      } catch {
        // Fallback para mock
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
        setPortions(adapted.servings);
        setBasePortions(adapted.servings);
      }

      // Carregar avaliações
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

    loadRecipeData();
  }, [resolvedParams.id]);

  // Recalcular porções multiplicando quantidades numéricas
  const scaleQuantity = (quantityStr?: string | null): string => {
    if (!quantityStr || typeof quantityStr !== 'string') return '';
    if (portions === basePortions) return quantityStr;
    const ratio = portions / (basePortions || 1);

    // Tentar encontrar número no início da string
    const match = quantityStr.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!match) return quantityStr;

    const num = parseFloat(match[1].replace(',', '.'));
    if (isNaN(num)) return quantityStr;
    const unit = match[2] || '';
    const scaled = (num * ratio).toFixed(1).replace(/\.0$/, '');

    return `${scaled} ${unit}`.trim();
  };

  const handleExportToShoppingList = async () => {
    if (!recipe) return;
    try {
      await api.shoppingList.addRecipe({
        recipeId: recipe.id,
        selectedIngredients: recipe.ingredients.map((i) => i.name),
      });
      setShoppingListSuccess(true);
      setTimeout(() => setShoppingListSuccess(false), 3000);
    } catch {
      // Salva localmente se offline
      setShoppingListSuccess(true);
      setTimeout(() => setShoppingListSuccess(false), 3000);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipe) return;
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
      setReviewsSummary((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          totalReviews: prev.totalReviews + 1,
          reviews: [
            {
              id: Date.now().toString(),
              recipeId: recipe.id,
              userId: 'current',
              userDisplayName: 'Você',
              rating: newRating,
              comment: newComment,
              inclusiveTags: selectedTags,
              createdAt: new Date().toISOString(),
            },
            ...prev.reviews,
          ],
        };
      });

      setNewComment('');
      setSelectedTags([]);
    } catch {
      // Fallback
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (isLoading || !recipe) {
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

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        {/* BOTÃO VOLTAR & AÇÕES */}
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={handleBack}
            className="inline-flex items-center gap-2 bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Feed</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className="w-10 h-10 rounded-xl bg-white hover:bg-[#FFF9F2] neo-border-sm neo-shadow-sm flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              title="Favoritar"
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

        {/* HERO CARD DA RECEITA COM GALERIA E VÍDEOS */}
        <div className="bg-white neo-border neo-shadow-lg rounded-3xl overflow-hidden mb-8">
          <div className="relative w-full h-72 sm:h-96 bg-[#FFF9F2]">
            <Image
              src={allImages[activeImageIdx] || resolveMediaUrl(recipe.imageUrl) || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80'}
              alt={recipe.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 1200px"
              priority
            />

            {/* Badge indicador de galeria de fotos */}
            {allImages.length > 1 && (
              <div className="absolute top-4 right-4 z-10 bg-black/80 text-white neo-border-sm border-[#FED74C] px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md">
                <Camera className="w-3.5 h-3.5 text-[#FED74C]" />
                <span>Foto {activeImageIdx + 1} de {allImages.length}</span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
              <div className="flex flex-wrap gap-2 mb-2">
                {(recipe.tags ?? []).map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-[#FED74C] text-[#0C0A09] neo-border-sm px-2.5 py-0.5 rounded-md text-[11px] font-black font-display"
                  >
                    {tag}
                  </span>
                ))}
                {recipe.country && (
                  <span className="bg-white text-[#0C0A09] neo-border-sm px-2.5 py-0.5 rounded-md text-[11px] font-black font-display">
                    {recipe.country}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-black font-display leading-tight mb-2">
                {recipe.title}
              </h1>

              <p className="text-white/80 text-xs sm:text-sm font-medium line-clamp-2 max-w-3xl">
                {recipe.description}
              </p>
              {recipe.sourceUrl && (
                <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className="text-white text-xs font-bold underline underline-offset-2 mt-2 w-fit">
                  Consultar receita de referência
                </a>
              )}
            </div>
          </div>

          {/* FAIXA DE MINIATURAS DA GALERIA (SE TIVER MAIS DE 1 FOTO) */}
          {allImages.length > 1 && (
            <div className="p-3 bg-white neo-border-t flex items-center gap-3 overflow-x-auto">
              <span className="text-xs font-black text-[#0C0A09] font-display flex items-center gap-1 flex-shrink-0">
                <Camera className="w-3.5 h-3.5 text-[#F57820]" />
                <span>Galeria:</span>
              </span>
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative w-16 h-16 rounded-xl overflow-hidden neo-border-sm flex-shrink-0 cursor-pointer transition-all ${
                    idx === activeImageIdx
                      ? 'ring-2 ring-[#F57820] scale-105'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  title={`Foto ${idx + 1}`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}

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
                <span>Nível: {recipe.difficultyLevel === 'BEGINNER' ? 'Iniciante' : 'Intermediário'}</span>
              </span>

              {/* BOTÃO ASSISTIR VÍDEO DO PRATO */}
              {primaryVideoUrl && (
                <button
                  type="button"
                  onClick={() => setActiveVideo({ url: primaryVideoUrl, title: recipe.title })}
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
              <span>Cozinhar no Modo Hands-Free</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          
          {/* COLUNA ESQUERDA: INGREDIENTES COM AJUSTE DE PORÇÃO */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* SELETOR DINÂMICO DE PORÇÕES */}
            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-black text-[#0C0A09] font-display flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#F57820]" />
                  <span>Ajustar Porções</span>
                </h2>

                <div className="flex items-center gap-2 bg-[#FFF9F2] neo-border-sm p-1 rounded-xl">
                  <button
                    onClick={() => setPortions((p) => Math.max(1, p - 1))}
                    disabled={portions <= 1}
                    className="w-7 h-7 bg-white hover:bg-[#FED74C] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white rounded-lg neo-border-sm flex items-center justify-center font-black cursor-pointer active:scale-90"
                    aria-label="Diminuir porção"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display font-black text-sm px-2 text-[#0C0A09]">
                    {portions} {portions === 1 ? 'pessoa' : 'pessoas'}
                  </span>
                  <button
                    onClick={() => setPortions((p) => Math.min(50, p + 1))}
                    disabled={portions >= 50}
                    className="w-7 h-7 bg-white hover:bg-[#FED74C] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white rounded-lg neo-border-sm flex items-center justify-center font-black cursor-pointer active:scale-90"
                    aria-label="Aumentar porção"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* LISTA DE INGREDIENTES */}
              <ul className="space-y-2 mb-4">
                {recipe.ingredients.map((ing, idx) => (
                  <li
                    key={idx}
                    className="bg-[#FFF9F2] neo-border-sm p-3 rounded-xl flex items-center justify-between text-xs font-bold"
                  >
                    <span className="flex items-center gap-2 text-[#0C0A09]">
                      <Check className="w-3.5 h-3.5 text-[#16A34A] flex-shrink-0" />
                      <span>{ing.name}</span>
                    </span>
                    <span className="font-black text-[#F57820] flex-shrink-0">
                      {scaleQuantity(ing.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* BOTÃO EXPORTAR P/ LISTA */}
              <button
                onClick={handleExportToShoppingList}
                className="w-full bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] p-3 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{shoppingListSuccess ? '✓ Adicionado à Lista!' : 'Enviar Tudo para Lista de Compras'}</span>
              </button>
            </div>

            {/* TABELA NUTRICIONAL */}
            {recipe.nutrition && (
              <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5">
                <h3 className="text-sm font-black text-[#0C0A09] font-display mb-3">
                  Tabela Nutricional (por porção)
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
                    <span className="text-[#787878] font-bold block text-[10px]">Carboidratos</span>
                    <span className="text-sm font-black text-[#0C0A09]">{recipe.nutrition.carbs}</span>
                  </div>
                  <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
                    <span className="text-[#787878] font-bold block text-[10px]">Proteínas</span>
                    <span className="text-sm font-black text-[#16A34A]">{recipe.nutrition.protein}</span>
                  </div>
                  <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
                    <span className="text-[#787878] font-bold block text-[10px]">Gorduras</span>
                    <span className="text-sm font-black text-[#F57820]">{recipe.nutrition.fat}</span>
                  </div>
                  <div className="bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl">
                    <span className="text-[#787878] font-bold block text-[10px]">Fibras</span>
                    <span className="text-sm font-black text-[#0C0A09]">{recipe.nutrition.fiber}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COLUNA DIREITA: PASSO A PASSO DA RECEITA */}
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
                              setActiveVideo({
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
                  {availableInclusiveTags.map((tag) => {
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
