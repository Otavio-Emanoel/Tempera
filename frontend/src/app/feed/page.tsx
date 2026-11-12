'use client';

import React, { useState, useEffect, useRef, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Search,
  Clock,
  Star,
  Flame,
  Utensils,
  Heart,
  ArrowRight,
  Filter,
  RefreshCw,
  ChefHat,
  Globe2,
  ChevronDown,
  Play,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import { MOCK_RECIPES, type RecipeItem } from '../../data/mockRecipes';
import type { Recipe } from '../../types/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';

function hasRecipeVideo(recipe: Recipe): boolean {
  return Boolean(
    recipe.videoUrl ||
      (recipe.videos && recipe.videos.length > 0) ||
      (recipe.steps ?? []).some((step) => Boolean(step.videoUrl))
  );
}

interface CategoryItem {
  name: string;
  tag: string;
  description: string;
  color: string;
  img: string;
}

const CATEGORIES: CategoryItem[] = [
  { name: 'Aves & Grelhados', tag: 'Proteico', description: 'Proteínas saudáveis e suculentas com temperos naturais.', color: 'bg-[#FEF3C7]', img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80' },
  { name: 'Especiais Brasileiros', tag: 'Anti-inflamatório', description: 'Pratos brasileiros adaptados para digestão leve.', color: 'bg-[#DCFCE7]', img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80' },
  { name: 'Massas & Risotos', tag: 'Sem Glúten', description: 'Massas aveludadas 100% livres de glúten e lactose.', color: 'bg-[#E0F2FE]', img: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80' },
  { name: 'Lanches & FIT', tag: 'Rápido', description: 'Lanches nutritivos prontos em menos de 15 minutos.', color: 'bg-[#FEE2E2]', img: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sopas & Cremes', tag: 'Zero Lactose', description: 'Caldos restauradores para noites confortáveis.', color: 'bg-[#FFEDD5]', img: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80' },
  { name: 'Saladas & Fresh', tag: 'Vegano', description: 'Folhas verdes crocantes e molhos funcionais.', color: 'bg-[#E9D5FF]', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
  { name: 'Asiáticos & Poke', tag: 'Ômega 3', description: 'Bowls de peixes nobres e sementes selecionadas.', color: 'bg-[#CCFBF1]', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80' },
  { name: 'Bowls & Açaí', tag: 'Energético', description: 'Superalimentos energéticos e frutas tropicais.', color: 'bg-[#FCE7F3]', img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80' },
];

const FILTER_TAGS = [
  'Todas',
  'Rápidas',
  'Sem Glúten',
  'Zero Lactose',
  'Vegano',
  'Proteico',
  'Anti-inflamatório',
];

const toRecipe = (recipe: RecipeItem): Recipe => ({
  id: recipe.id,
  title: recipe.title,
  description: recipe.description,
  country: recipe.country,
  sourceUrl: recipe.sourceUrl,
  difficultyLevel: recipe.difficulty === 'Fácil' ? 'BEGINNER' : recipe.difficulty === 'Intermediário' ? 'INTERMEDIATE' : 'ADVANCED',
  estimatedTimeMinutes: parseInt(recipe.time) || 20,
  servings: recipe.servings,
  imageUrl: recipe.imageUrl,
  videoUrl: recipe.videoUrl,
  tags: recipe.tags,
  isOfficial: true,
  authorName: recipe.author.name,
  averageRating: recipe.rating > 0 ? recipe.rating : undefined,
  totalReviews: recipe.reviewsCount,
  nutrition: {
    calories: recipe.calories,
    carbs: recipe.nutrition.carbs,
    protein: recipe.nutrition.protein,
    fat: recipe.nutrition.fat,
    fiber: recipe.nutrition.fiber,
  },
  ingredients: recipe.ingredients.map((ingredient) => ({ name: ingredient.item, quantity: ingredient.amount })),
  steps: recipe.steps.map((step) => ({ order: step.stepNumber, instruction: step.description, estimatedTimeMinutes: 5 })),
});

const formatCalories = (val?: string | number | null, fallback = 320): string => {
  if (val === undefined || val === null || val === '') return `${fallback} kcal`;
  const str = String(val).trim();
  if (str.toLowerCase().includes('kcal')) return str;
  return `${str} kcal`;
};

const getCountryFlag = (country: string): string => {
  if (country === 'Brasil') return '🇧🇷';
  if (country === 'Itália') return '🇮🇹';
  if (country.startsWith('Estados Unidos') || country === 'EUA') return '🇺🇸';
  if (country === 'França') return '🇫🇷';
  if (country === 'Índia') return '🇮🇳';
  if (country === 'Grécia') return '🇬🇷';
  return '🌍';
};

export default function FeedPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [featuredRecipe, setFeaturedRecipe] = useState<Recipe | null>(null);
  const [forYouLabel, setForYouLabel] = useState<string>('Receitas para o seu momento');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>('Todas');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();
  const filtersPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFiltersOpen) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const bodyPaddingRight = Number.parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${bodyPaddingRight + scrollbarWidth}px`;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!filtersPopoverRef.current?.contains(event.target as Node)) {
        setIsFiltersOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFiltersOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.paddingRight = previousBodyPaddingRight;
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFiltersOpen]);

  // Carregar receitas da API Fastify (ou fallback em caso de backend offline)
  const fetchRecipes = async () => {
    setIsLoading(true);
    try {
      // 1. Tenta buscar ForYou e lista de receitas
      const [forYouData, listData] = await Promise.allSettled([
        api.recipes.getForYou(),
        api.recipes.list({ limit: 50 }),
      ]);

      let loadedItems: Recipe[] = [];

      if (listData.status === 'fulfilled' && listData.value.items?.length > 0) {
        const apiItems = listData.value.items;
        const countryRecipes = MOCK_RECIPES.filter((recipe) => recipe.country).map(toRecipe);
        const apiTitles = new Set(apiItems.map((recipe) => recipe.title.trim().toLocaleLowerCase('pt-BR')));
        loadedItems = [
          ...apiItems,
          ...countryRecipes.filter((recipe) => !apiTitles.has(recipe.title.trim().toLocaleLowerCase('pt-BR'))),
        ];
      } else {
        // Adaptar mock para o formato Recipe
        loadedItems = MOCK_RECIPES.map(toRecipe);
      }

      setRecipes(loadedItems);

      if (forYouData.status === 'fulfilled' && forYouData.value.items?.length > 0) {
        setFeaturedRecipe(forYouData.value.items[0]);
        setForYouLabel(forYouData.value.timeLabel || 'Receitas ideais para agora');
      } else {
        setFeaturedRecipe(loadedItems[0] || null);
      }
    } catch {
      // Fallback gracioso com os dados locais
      const mockAsRecipe = MOCK_RECIPES.map(toRecipe);
      setRecipes(mockAsRecipe);
      setFeaturedRecipe(mockAsRecipe[0]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  // Alternar favorito
  const handleToggleFavorite = async (e: React.MouseEvent, recipeId: string) => {
    e.preventDefault();
    e.stopPropagation();

    const isFav = !favorites[recipeId];
    setFavorites((prev) => ({ ...prev, [recipeId]: isFav }));

    try {
      await api.favorites.toggle(recipeId);
    } catch {
      // Continua com estado local otimista
    }
  };

  // Filtragem de receitas
  const filteredRecipes = recipes.filter((recipe) => {
    const matchSearch =
      searchQuery.trim() === '' ||
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients?.some((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchCategory =
      !selectedCategory ||
      recipe.tags.some((t) => t.toLowerCase().includes(selectedCategory.toLowerCase())) ||
      recipe.title.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchCountry = !selectedCountry || recipe.country === selectedCountry;

    let matchTag = true;
    if (selectedTag === 'Rápidas') {
      matchTag = recipe.estimatedTimeMinutes <= 20;
    } else if (selectedTag !== 'Todas') {
      matchTag = recipe.tags.some((t) => t.toLowerCase().includes(selectedTag.toLowerCase()));
    }

    return matchSearch && matchCategory && matchCountry && matchTag;
  });

  const availableCountries = Array.from(
    new Set(recipes.map((recipe) => recipe.country).filter((country): country is string => Boolean(country)))
  ).sort((first, second) => first.localeCompare(second, 'pt-BR'));

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {/* HERO / RECEITA DO MOMENTO */}
        {featuredRecipe && !searchQuery && selectedTag === 'Todas' && !selectedCategory && !selectedCountry && (
          <section className="mb-8">
            <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-6">
              
              <div className="flex-1 z-10">
                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 bg-white/95 neo-border-sm neo-shadow-sm px-3.5 py-1.5 rounded-full text-xs font-black text-[#0C0A09] font-display tracking-wide transition-all duration-300 ease-out hover:bg-[#FFF3D6] hover:shadow-md cursor-pointer hover:scale-101">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F57820] text-[11px] text-white shadow-sm">
                      ★
                    </span>
                    <span>{forYouLabel}</span>
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black text-[#0C0A09] font-display leading-tight mb-3">
                  {featuredRecipe.title}
                </h1>

                <p className="text-[#0C0A09]/80 text-sm font-medium line-clamp-2 max-w-2xl mb-4 leading-relaxed">
                  {featuredRecipe.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 mb-5 text-xs font-black text-[#0C0A09]">
                  <span className="flex items-center gap-1 bg-white/80 neo-border-sm px-2.5 py-1 rounded-lg">
                    <Clock className="w-3.5 h-3.5 text-[#F57820]" />
                    <span>{featuredRecipe.estimatedTimeMinutes} min</span>
                  </span>
                  <span className="flex items-center gap-1 bg-white/80 neo-border-sm px-2.5 py-1 rounded-lg">
                    <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
                    <span>{formatCalories(featuredRecipe.nutrition?.calories, 350)}</span>
                  </span>
                  <span className="flex items-center gap-1 bg-white/80 neo-border-sm px-2.5 py-1 rounded-lg">
                    <Star className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" />
                    <span>{featuredRecipe.averageRating ? `${featuredRecipe.averageRating.toFixed(1)} (${featuredRecipe.totalReviews ?? 0} avaliações)` : 'Sem avaliações'}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/recipes/${featuredRecipe.id}`}
                    className="bg-[#0C0A09] hover:bg-[#2A2725] text-white px-5 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 active:scale-95 transition-transform"
                  >
                    <span>Ver Receita Completa</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href={`/recipes/${featuredRecipe.id}/cook`}
                    className="bg-[#F57820] hover:bg-[#D8620D] text-white px-5 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 active:scale-95 transition-transform"
                  >
                    <ChefHat className="w-4 h-4" />
                    <span>Cozinhar no Modo Hands-Free</span>
                  </Link>
                </div>
              </div>

              {/* IMAGEM HERO */}
              <div className="w-full lg:w-96 h-60 sm:h-72 rounded-2xl overflow-hidden neo-border neo-shadow shrink-0 relative bg-white">
                <Image
                  src={resolveMediaUrl(featuredRecipe.imageUrl) || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'}
                  alt={featuredRecipe.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 384px"
                  className="object-cover hover:scale-105 transition-transform duration-300"
                  priority
                />
                {hasRecipeVideo(featuredRecipe) && (
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-2.5 py-1 text-[11px] font-black text-[#0C0A09] shadow-sm">
                    <Play className="h-3 w-3 fill-[#0C0A09]" />
                    <span>Com Vídeo</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* BARRA DE PESQUISA & FILTROS */}
        <section className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-[#787878] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Buscar receitas, ingredientes ou restrições alimentares"
                placeholder="Buscar por receita, ingrediente ou restrição (ex: Sem Glúten, Frango, Risoto)..."
                value={searchQuery}
                onChange={(e) => startTransition(() => setSearchQuery(e.target.value))}
                className={`w-full pl-11 ${searchQuery ? 'pr-20' : 'pr-4'} py-3.5 bg-white neo-border neo-shadow-sm rounded-2xl text-sm font-bold text-[#0C0A09] placeholder:text-[#787878] focus:outline-none focus:ring-2 focus:ring-[#0C0A09]`}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Limpar texto de busca"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-md cursor-pointer transition-colors"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={fetchRecipes}
                className="bg-white hover:bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-3.5 rounded-2xl font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap"
                title="Recarregar receitas"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Atualizar</span>
              </button>

            <div className="relative shrink-0" ref={filtersPopoverRef}>
                <button
                  type="button"
                  aria-expanded={isFiltersOpen}
                  aria-controls="recipe-filters-popover"
                  onClick={() => setIsFiltersOpen((isOpen) => !isOpen)}
                  className="bg-white hover:bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-3.5 rounded-2xl font-display text-xs font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                >
                  <Filter className="w-4 h-4 text-[#F57820]" />
                  <span>Filtros</span>
                  {(selectedTag !== 'Todas' || selectedCountry) && (
                    <span className="min-w-5 h-5 px-1 rounded-full bg-[#FED74C] flex items-center justify-center text-[10px]">
                      {Number(selectedTag !== 'Todas') + Number(Boolean(selectedCountry))}
                    </span>
                  )}
                  <ChevronDown className={`w-4 h-4 transition-transform ${isFiltersOpen ? 'rotate-180' : ''}`} />
                </button>

                {isFiltersOpen && (
                  <div
                    id="recipe-filters-popover"
                    role="region"
                    aria-label="Filtros de receitas"
                    className="absolute right-0 top-full z-30 mt-2 w-[min(24rem,calc(100vw-2rem))] max-h-[min(70vh,34rem)] overflow-y-auto overscroll-contain bg-white neo-border neo-shadow-lg rounded-2xl p-4 sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div>
                        <h2 className="font-display text-sm font-black text-[#0C0A09]">Refinar receitas</h2>
                        <p className="mt-1 text-xs font-medium text-[#787878]">Combine preferências e culinárias.</p>
                      </div>
                      {(selectedTag !== 'Todas' || selectedCountry) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTag('Todas');
                            setSelectedCountry(null);
                          }}
                          className="text-xs font-black text-[#F57820] hover:underline cursor-pointer"
                        >
                          Limpar
                        </button>
                      )}
                    </div>

                    <div className="mb-5">
                      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                        <Filter className="w-3.5 h-3.5 text-[#F57820]" /> Dieta e tempo
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {FILTER_TAGS.map((tag) => {
                          const isSelected = selectedTag === tag;
                          return (
                            <button
                              key={tag}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedTag(tag)}
                              className={`px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-colors active:scale-95 ${
                                isSelected ? 'bg-[#F57820] text-white neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FED74C]'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase text-[#787878]">
                        <Globe2 className="w-3.5 h-3.5 text-[#F57820]" /> Culinárias do mundo
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        {['Todos os países', ...availableCountries].map((country) => {
                          const isAllCountries = country === 'Todos os países';
                          const isSelected = isAllCountries ? !selectedCountry : selectedCountry === country;
                          const recipeCount = isAllCountries
                            ? recipes.length
                            : recipes.filter((recipe) => recipe.country === country).length;
                          return (
                            <button
                              key={country}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedCountry(isAllCountries ? null : country)}
                              className={`min-w-0 px-2.5 py-2 rounded-xl neo-border-sm flex items-center gap-2 text-left cursor-pointer transition-colors active:scale-95 ${
                                isSelected ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm' : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-[#FDE9D8]'
                              }`}
                            >
                              <span className="text-base leading-none" aria-hidden="true">
                                {isAllCountries ? '🌍' : getCountryFlag(country)}
                              </span>
                              <span className="min-w-0 flex-1 break-words text-xs font-black leading-tight">{country}</span>
                              <span className="text-[10px] font-bold text-[#787878]">{recipeCount}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* CARROSSEL DE CATEGORIAS ESTILO IFOOD */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-black text-[#0C0A09] font-display flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#F57820]" />
              <span>Categorias Gastronômicas</span>
            </h2>
            {selectedCategory && (
              <button
                onClick={() => setSelectedCategory(null)}
                className="text-xs font-black text-[#F57820] hover:underline cursor-pointer"
              >
                Limpar categoria ({selectedCategory})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <div
                  key={cat.name}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`Filtrar por categoria ${cat.name}`}
                  onClick={() => setSelectedCategory(isSelected ? null : cat.name)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setSelectedCategory(isSelected ? null : cat.name);
                    }
                  }}
                  className={`${cat.color} ${
                    isSelected ? 'ring-3 ring-[#0C0A09] scale-105 neo-shadow' : ''
                  } neo-border neo-shadow-sm rounded-2xl p-2.5 flex flex-col items-center text-center cursor-pointer transition-all hover:scale-105 active:scale-95`}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden neo-border-sm mb-2 relative bg-white shrink-0">
                    <Image src={cat.img} alt={cat.name} fill sizes="48px" className="object-cover" />
                  </div>
                  <span className="font-black text-[11px] text-[#0C0A09] font-display leading-tight line-clamp-1">
                    {cat.name}
                  </span>
                  <span className="text-[9px] font-bold text-[#F57820] tracking-tight mt-0.5">
                    {cat.tag}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* GRADE DE RECEITAS */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-black text-[#0C0A09] font-display">
              {searchQuery ? `Resultados para "${searchQuery}"` : 'Explorar Receitas'} ({filteredRecipes.length})
            </h2>
          </div>

          {isLoading && recipes.length === 0 ? (
            <div className="bg-white neo-border neo-shadow rounded-3xl p-10 text-center space-y-3">
              <RefreshCw className="w-10 h-10 text-[#F57820] mx-auto animate-spin" />
              <p className="text-sm font-black text-[#0C0A09] font-display">
                Carregando receitas...
              </p>
            </div>
          ) : filteredRecipes.length === 0 ? (
            <div className="bg-white neo-border neo-shadow rounded-3xl p-10 text-center space-y-3">
              <ChefHat className="w-12 h-12 text-[#F57820] mx-auto" />
              <h3 className="text-lg font-black text-[#0C0A09] font-display">
                Nenhuma receita encontrada para os filtros aplicados
              </h3>
              <p className="text-xs text-[#787878] max-w-md mx-auto">
                Tente limpar a pesquisa ou selecionar outra categoria para descobrir novas delícias culinárias.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory(null);
                  setSelectedCountry(null);
                  setSelectedTag('Todas');
                }}
                className="bg-[#FED74C] text-[#0C0A09] font-black text-xs px-4 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer"
              >
                Limpar Todos os Filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRecipes.map((recipe) => (
                <div
                  key={recipe.id}
                  className="group bg-white neo-border neo-shadow-sm rounded-3xl overflow-hidden flex flex-col hover:scale-101 hover:shadow-xl transition-all duration-300 ease-out animate-in fade-in slide-in-from-bottom-2"
                >
                  {/* IMAGEM DO CARD COM BADGES */}
                  <div className="relative w-full h-48 bg-[#FFF9F2] overflow-hidden">
                    <Image
                      src={resolveMediaUrl(recipe.imageUrl) || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
                      alt={recipe.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />

                    {/* BADGE DE VÍDEO DISPONÍVEL */}
                    {hasRecipeVideo(recipe) && (
                      <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-2 py-0.5 text-[10px] font-black text-[#0C0A09]">
                        <Play className="h-3 w-3 fill-[#0C0A09]" />
                        <span>Vídeo</span>
                      </div>
                    )}

                    {/* BOTÃO DE FAVORITO */}
                    <button
                      onClick={(e) => handleToggleFavorite(e, recipe.id)}
                      className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-white/90 backdrop-blur-xs neo-border-sm flex items-center justify-center cursor-pointer hover:bg-white hover:scale-110 active:scale-90 transition-all duration-200"
                      aria-label="Favoritar"
                    >
                      <Heart
                        className={`w-4 h-4 transition-all duration-300 ${
                          favorites[recipe.id]
                            ? 'text-[#DC2626] fill-[#DC2626] animate-[heart-pop_0.35s_ease-out]'
                            : 'text-[#0C0A09] group-hover:text-[#DC2626]'
                        }`}
                      />
                    </button>

                    {/* BADGE DE DIFICULDADE */}
                    <div className="absolute bottom-3 left-3 bg-[#0C0A09]/80 backdrop-blur-xs text-white px-2.5 py-1 rounded-lg text-[10px] font-black font-display uppercase tracking-wider transition-transform duration-300 group-hover:translate-x-1">
                      {recipe.difficultyLevel === 'BEGINNER' ? 'Fácil' : recipe.difficultyLevel === 'INTERMEDIATE' ? 'Médio' : 'Chef'}
                    </div>
                  </div>

                  {/* CONTEÚDO DO CARD */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {/* TAGS */}
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {recipe.tags.slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-black text-[#F57820] transition-colors duration-200 hover:bg-[#FED74C]"
                          >
                            {tag}
                          </span>
                        ))}
                        {recipe.country && (
                          <span className="bg-[#E0F2FE] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-black text-[#0C0A09]">
                            {recipe.country}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-black text-[#0C0A09] font-display line-clamp-2 leading-snug mb-2">
                        {recipe.title}
                      </h3>

                      <p className="text-xs text-[#787878] font-medium line-clamp-2 mb-4 leading-relaxed">
                        {recipe.description}
                      </p>
                      {recipe.sourceUrl && (
                        <a
                          href={recipe.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] font-bold text-[#0C0A09] underline underline-offset-2 mb-3 inline-block"
                        >
                          Fonte da receita
                        </a>
                      )}
                    </div>

                    <div>
                      {/* META INFO */}
                      <div className="flex items-center justify-between pt-3 neo-border-t text-xs font-black text-[#0C0A09] mb-4">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#F57820]" />
                          <span>{recipe.estimatedTimeMinutes} min</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
                          <span>{formatCalories(recipe.nutrition?.calories, 320)}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" />
                          <span>{recipe.averageRating ? recipe.averageRating.toFixed(1) : 'Sem nota'}</span>
                        </span>
                      </div>

                      {/* BOTÕES DE AÇÃO */}
                      <div className="grid gap-2">
                        <Link
                          href={`/recipes/${recipe.id}/`}
                          className="bg-[#F57820] hover:bg-[#D8620D] hover:-translate-y-0.5 hover:shadow-md text-white py-2.5 rounded-xl neo-border-sm font-display text-xs font-black text-center flex items-center justify-center gap-1 transition-all duration-200 active:translate-y-0"
                        >
                          <ChefHat className="w-3.5 h-3.5" />
                          <span>Cozinhar</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
