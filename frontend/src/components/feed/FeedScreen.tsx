'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Home,
  Sparkles,
  Hand,
  User,
  Search,
  Clock,
  Star,
  Flame,
  ChefHat,
  Play,
  Check,
  X,
  ArrowRight,
  ArrowLeft,
  Lock,
  LogOut,
  Trophy,
  Wheat,
  Milk,
  RefreshCw,
  Camera,
  Mic,
  Utensils,
  History,
  TrendingUp,
  Filter,
} from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';
import { MOCK_RECIPES, RecipeItem } from '../../data/mockRecipes';

interface FeedScreenProps {
  isGuest?: boolean;
  onNavigateToAuthChoice?: () => void;
  onNavigateToRegister?: () => void;
}

type NavTab = 'home' | 'search' | 'aiFridge' | 'handsFree' | 'profile';

interface CategoryItem {
  name: string;
  tag: string;
  description: string;
  color: string;
  border: string;
  img: string;
}

export const FeedScreen: React.FC<FeedScreenProps> = ({
  isGuest = true,
  onNavigateToAuthChoice,
  onNavigateToRegister,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [isTabExiting, setIsTabExiting] = useState(false);

  // Histórico de pesquisas recentes estilo iFood
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Frango Grelhado',
    'Risoto',
    'Sem Glúten',
    'Açaí Bowl',
  ]);

  // Categorias visuais no estilo iFood com descrições ricas
  const categoriesList: CategoryItem[] = [
    { name: 'Aves & Grelhados', tag: 'Proteico', description: 'Proteínas grelhadas e suculentas com temperos naturais e vegetais no vapor.', color: 'bg-[#FEF3C7]', border: 'border-[#F57820]', img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80' },
    { name: 'Especiais Brasileiros', tag: 'Anti-inflamatório', description: 'Pratos com alma brasileira e ingredientes adaptados para fácil digestão.', color: 'bg-[#DCFCE7]', border: 'border-[#16A34A]', img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80' },
    { name: 'Bowls & Açaí', tag: 'Energético', description: 'Superalimentos energéticos com frutas tropicais, grãos e sementes selecionadas.', color: 'bg-[#FCE7F3]', border: 'border-[#EC4899]', img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80' },
    { name: 'Massas & Risotos', tag: 'Sem Glúten', description: 'Massas italianas e risotos aveludados 100% livres de glúten e lactose.', color: 'bg-[#E0F2FE]', border: 'border-[#0284C7]', img: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80' },
    { name: 'Lanches & FIT', tag: 'Rápido', description: 'Panquecas, crepes e lanches nutritivos prontos em menos de 15 minutos.', color: 'bg-[#FEE2E2]', border: 'border-[#EF4444]', img: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80' },
    { name: 'Sopas & Cremes', tag: 'Zero Lactose', description: 'Sopas quentinhas e caldos restauradores ideais para uma digestão leve.', color: 'bg-[#FFEDD5]', border: 'border-[#EA580C]', img: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=800&q=80' },
    { name: 'Saladas & Fresh', tag: 'Vegano', description: 'Saladas crocantes, folhas verdes organicas e molhos funcionais proteicos.', color: 'bg-[#E9D5FF]', border: 'border-[#9333EA]', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80' },
    { name: 'Asiáticos & Poke', tag: 'Ômega 3', description: 'Poke bowls frescos de salmão marinados e sementes de gergelim tostadas.', color: 'bg-[#CCFBF1]', border: 'border-[#14B8A6]', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80' },
  ];

  // Função para alterar abas com transição
  const handleTabChangeWithAnimation = (newTab: NavTab) => {
    if (newTab === activeTab || isTabExiting) return;
    setIsTabExiting(true);

    setTimeout(() => {
      setActiveTab(newTab);
      setIsTabExiting(false);
    }, 220);
  };

  // Modo Cozinha Passo a Passo Interativo
  const [activeCookingStepIndex, setActiveCookingStepIndex] = useState(0);
  const [isCookingMode, setIsCookingMode] = useState(false);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);

  // Estados da Geladeira Mágica IA
  const [fridgeInput, setFridgeInput] = useState('');
  const [userIngredients, setUserIngredients] = useState<string[]>(['Ovos', 'Tomate', 'Queijo']);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const filterOptions = [
    'Todas',
    'Rápidas',
    'Sem Glúten',
    'Zero Lactose',
    'Veganas',
    'Anti-inflamatórias',
    'Proteicas',
  ];

  const featuredRecipe = MOCK_RECIPES[0];

  const filteredRecipes = MOCK_RECIPES.filter((recipe) => {
    const matchesSearch =
      searchQuery.trim() === '' ||
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients.some((i) => i.item.toLowerCase().includes(searchQuery.toLowerCase()));

    let matchesCategory = true;
    if (selectedCategory) {
      matchesCategory = recipe.category.toLowerCase().includes(selectedCategory.name.toLowerCase()) ||
        recipe.tags.some(t => t.toLowerCase().includes(selectedCategory.name.toLowerCase()) || selectedCategory.name.toLowerCase().includes(t.toLowerCase()));
    }

    let matchesTag = true;
    if (selectedTagFilter === 'Rápidas') {
      matchesTag = parseInt(recipe.time) <= 20;
    } else if (selectedTagFilter === 'Sem Glúten') {
      matchesTag = recipe.tags.includes('Sem Glúten');
    } else if (selectedTagFilter === 'Zero Lactose') {
      matchesTag = recipe.tags.includes('Zero Lactose');
    } else if (selectedTagFilter === 'Veganas') {
      matchesTag = recipe.tags.includes('Vegano');
    } else if (selectedTagFilter === 'Anti-inflamatórias') {
      matchesTag = recipe.tags.includes('Anti-inflamatório');
    } else if (selectedTagFilter === 'Proteicas') {
      matchesTag = recipe.tags.includes('Proteico');
    }

    return matchesSearch && matchesCategory && matchesTag;
  });

  const handleExecuteSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleClearAllSearchFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedTagFilter(null);
  };

  const handleSelectCategoryPage = (cat: CategoryItem) => {
    setSelectedCategory(cat);
    setSelectedTagFilter(null);
    setSearchQuery('');
  };

  const handleAddFridgeIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fridgeInput.trim()) return;
    if (!userIngredients.includes(fridgeInput.trim())) {
      setUserIngredients([...userIngredients, fridgeInput.trim()]);
    }
    setFridgeInput('');
  };

  const handleRemoveFridgeIngredient = (item: string) => {
    setUserIngredients(userIngredients.filter((i) => i !== item));
  };

  const handleGenerateAiRecipe = () => {
    if (userIngredients.length === 0) return;
    setIsGeneratingAi(true);

    setTimeout(() => {
      setIsGeneratingAi(false);
      const mainItems = userIngredients.slice(0, 3).join(', ');
      const newRecipe: RecipeItem = {
        id: Date.now().toString(),
        title: `Especial Tempera: Delícia de ${mainItems}`,
        category: 'Personalizada por IA',
        time: '15 min',
        difficulty: 'Fácil',
        calories: '310 kcal',
        servings: 2,
        rating: 5.0,
        reviewsCount: 1,
        tags: ['Personalizada', 'Sem Desperdício', 'IA Tempera'],
        backgroundColor: '#FED74C',
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        description: `Receita criada em tempo real pela Inteligência Artificial do Tempera utilizando seus ingredientes selecionados: ${userIngredients.join(', ')}.`,
        author: {
          name: 'Mascote Nano & IA Tempera',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          role: 'Assistente de IA',
        },
        ingredients: userIngredients.map((item) => ({ item, amount: 'Porção a gosto' })),
        steps: [
          { stepNumber: 1, title: 'Higienização e Corte', description: `Separe e higienize cuidadosamente: ${userIngredients.join(', ')}.` },
          { stepNumber: 2, title: 'Refogado Inicial', description: 'Aqueça uma frigideira com azeite de oliva e alho fatiado por 2 minutos em fogo médio.' },
          { stepNumber: 3, title: 'Cozimento e Tempero', description: 'Incorpore os ingredientes e deixe grelhar até ficarem macios e levemente dourados.' },
          { stepNumber: 4, title: 'Servir com Hands-Free', description: 'Navegue pelos passos usando voz ou acenando as mãos!' },
        ],
        nutrition: { carbs: '28g', protein: '18g', fat: '10g', fiber: '5g' },
      };
      setSelectedRecipe(newRecipe);
    }, 1200);
  };

  const openRecipeModal = (recipe: RecipeItem) => {
    setSelectedRecipe(recipe);
    setActiveCookingStepIndex(0);
    setIsCookingMode(false);
    setIsPlayingVideo(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none animate-page-enter pb-28">
      
      {/* 1. NAVBAR SUPERIOR RESPONSIVA */}
      <header className="w-full bg-[#FFFFFF] neo-border-b px-4 sm:px-8 py-3.5 sticky top-0 z-30 flex items-center justify-between shadow-xs">
        
        {/* LOGO TEMPERA */}
        <div className="flex items-center gap-3 group cursor-pointer">
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={40}
            height={40}
            className="w-10 h-10 neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0 group-hover:rotate-6 group-hover:scale-105 transition-all duration-300"
            priority
          />
          <div>
            <span className="font-black text-xl sm:text-2xl text-[#0C0A09] font-display tracking-wide block leading-none group-hover:text-[#F57820] transition-colors">
              Tempera
            </span>
            <span className="text-[10px] font-bold text-[#F57820] uppercase tracking-wider">
              Cozinha Adaptativa
            </span>
          </div>
        </div>

        {/* NAVEGAÇÃO DE TABS DESKTOP */}
        <div className="hidden md:flex items-center gap-2 bg-[#FFF9F2] p-1.5 rounded-2xl neo-border-sm">
          <button
            onClick={() => handleTabChangeWithAnimation('home')}
            className={`px-4 py-2 rounded-xl font-black text-xs font-display transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'home'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm scale-105'
                : 'text-[#787878] hover:text-[#0C0A09] hover:bg-white/60'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Início</span>
          </button>
          <button
            onClick={() => handleTabChangeWithAnimation('search')}
            className={`px-4 py-2 rounded-xl font-black text-xs font-display transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'search'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm scale-105'
                : 'text-[#787878] hover:text-[#0C0A09] hover:bg-white/60'
            }`}
          >
            <Search className="w-4 h-4 text-[#F57820]" />
            <span>Pesquisar</span>
          </button>
          <button
            onClick={() => handleTabChangeWithAnimation('aiFridge')}
            className={`px-4 py-2 rounded-xl font-black text-xs font-display transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'aiFridge'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm scale-105'
                : 'text-[#787878] hover:text-[#0C0A09] hover:bg-white/60'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#F57820]" />
            <span>Geladeira IA</span>
          </button>
          <button
            onClick={() => handleTabChangeWithAnimation('handsFree')}
            className={`px-4 py-2 rounded-xl font-black text-xs font-display transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'handsFree'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm scale-105'
                : 'text-[#787878] hover:text-[#0C0A09] hover:bg-white/60'
            }`}
          >
            <Hand className="w-4 h-4" />
            <span>Hands-Free</span>
          </button>
          {!isGuest && (
            <button
              onClick={() => handleTabChangeWithAnimation('profile')}
              className={`px-4 py-2 rounded-xl font-black text-xs font-display transition-all duration-200 cursor-pointer flex items-center gap-2 ${
                activeTab === 'profile'
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm scale-105'
                  : 'text-[#787878] hover:text-[#0C0A09] hover:bg-white/60'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Perfil</span>
            </button>
          )}
          <Link
            href="/goal"
            className="px-3 py-2 text-xs font-black text-[#F57820] hover:underline font-display transition-transform hover:scale-105"
          >
            /goal 🚀
          </Link>
        </div>

        {/* PERFIL / BOTÃO CONTA */}
        <div className="flex items-center gap-3">
          {isGuest ? (
            <button
              onClick={onNavigateToRegister}
              className="bg-[#FED74C] hover:bg-[#E5C038] active:scale-95 text-[#0C0A09] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer font-display flex items-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>Criar Conta</span>
            </button>
          ) : (
            <button
              onClick={() => handleTabChangeWithAnimation('profile')}
              className="w-10 h-10 bg-[#FED74C] neo-border neo-shadow-sm rounded-full flex items-center justify-center font-black text-sm text-[#0C0A09] hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              TP
            </button>
          )}
        </div>
      </header>

      {/* 2. CONTAINER PRINCIPAL DO FEED COM ANIMAÇÃO DE ENTRADA E SAÍDA DE ABAS */}
      <main className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 flex flex-col gap-8 ${isTabExiting ? 'animate-page-exit' : 'animate-page-enter'}`}>
        
        {/* --- CONTEÚDO TAB: HOME --- */}
        {activeTab === 'home' && (
          <>
            {/* HEADER DE BOAS-VINDAS E NANO MASCOTE ANIMADO */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 transform hover:-translate-y-1 transition-all duration-300">
              <div>
                <div className="inline-flex items-center gap-2 bg-[#FED74C] neo-border-sm px-3.5 py-1 rounded-full text-xs font-black text-[#0C0A09] mb-3 font-display">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGuest ? 'Modo Visitante' : 'Sua Cozinha Conectada'}</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight flex items-center gap-3">
                  <span>Olá, Chef!</span>
                  <ChefHat className="w-9 h-9 text-[#F57820] inline-block animate-bounce" />
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-2 max-w-lg leading-relaxed">
                  Pratos adaptados para você com suporte a visão por gestos das mãos e leitura oral passo a passo.
                </p>
              </div>

              {/* NANO MASCOTE MINI BANNER ANIMADO */}
              <div className="bg-[#FED74C] neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-4 flex-shrink-0 max-w-xs transform hover:rotate-2 hover:scale-105 transition-all duration-300 cursor-pointer">
                <div className="w-14 h-14 flex-shrink-0">
                  <NanoMascot scale={0.45} isFloating eyesOpen />
                </div>
                <div>
                  <span className="text-xs font-black text-[#0C0A09] font-display block">
                    Mascote Nano
                  </span>
                  <span className="text-xs font-bold text-[#0C0A09] opacity-90 leading-tight block mt-0.5">
                    Escolha um prato e toque em &quot;Ver Prato&quot; para cozinhar sem sujar a tela!
                  </span>
                </div>
              </div>
            </div>

            {/* 3. DESTAQUE DO DIA HERO CARD */}
            {!searchQuery && (
              <div className="w-full bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 transform hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300">
                <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[380px] bg-zinc-900 neo-border-b lg:neo-border-b-0 lg:neo-border-r overflow-hidden group">
                  <img
                    src={featuredRecipe.imageUrl}
                    alt={featuredRecipe.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-between p-6">
                    <span className="bg-[#F57820] text-white neo-border-sm px-3.5 py-1 rounded-xl text-xs font-black self-start font-display flex items-center gap-1.5">
                      <Flame className="w-4 h-4 fill-white" />
                      <span>Destaque da Semana</span>
                    </span>

                    <div className="flex items-center gap-3 text-white text-xs font-bold">
                      <span className="bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{featuredRecipe.time}</span>
                      </span>
                      <span className="bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-[#FED74C] fill-[#FED74C]" />
                        <span>{featuredRecipe.rating} ({featuredRecipe.reviewsCount} avaliações)</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#FFF9F2]">
                  <div>
                    <span className="text-xs font-black text-[#F57820] uppercase font-display block mb-1">
                      {featuredRecipe.category}
                    </span>

                    <h2 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display tracking-tight leading-snug mb-3">
                      {featuredRecipe.title}
                    </h2>

                    <p className="text-xs sm:text-sm font-medium text-[#4A4A4A] leading-relaxed mb-4">
                      {featuredRecipe.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {featuredRecipe.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="bg-white neo-border-sm px-2.5 py-1 rounded-lg text-xs font-bold text-[#0C0A09]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t-2 border-zinc-200">
                    <div className="flex items-center gap-2">
                      <img
                        src={featuredRecipe.author.avatar}
                        alt={featuredRecipe.author.name}
                        className="w-8 h-8 rounded-full border border-[#0C0A09] object-cover"
                      />
                      <span className="text-xs font-bold text-[#0C0A09]">{featuredRecipe.author.name}</span>
                    </div>

                    <button
                      onClick={() => openRecipeModal(featuredRecipe)}
                      className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
                    >
                      <span>Ver Receita Completa</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* BANNER MODO HANDS-FREE */}
            <div className="bg-[#E0F2FE] neo-border neo-shadow rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transform hover:-translate-y-1 transition-all duration-300">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white neo-border rounded-2xl flex items-center justify-center text-xl flex-shrink-0">
                  <Hand className="w-6 h-6 text-[#0284C7]" />
                </div>
                <div>
                  <div className="inline-block bg-[#0284C7] text-white text-[10px] font-black px-2.5 py-0.5 rounded-md neo-border-sm uppercase mb-1 font-display">
                    Navegação Sem Contato
                  </div>
                  <h3 className="text-lg font-black text-[#0C0A09] font-display">
                    Tecnologia Hands-Free (Visão de Gestos & Voz)
                  </h3>
                  <p className="text-xs font-medium text-[#4A4A4A] max-w-xl">
                    Controle os passos da receita acenando a mão diante da câmera ou por voz sem engordurar o seu celular ou computador.
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleTabChangeWithAnimation('handsFree')}
                className="w-full md:w-auto bg-[#0C0A09] hover:bg-[#F57820] active:scale-95 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm transition-all duration-200 font-display cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <span>Ver Comandos</span>
                <Hand className="w-4 h-4" />
              </button>
            </div>

            {/* GRID DE RECEITAS */}
            <div className="flex items-center justify-between mt-2">
              <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
                Recomendadas para Você
              </h2>
              <span className="text-xs font-bold text-[#787878] bg-white neo-border-sm px-3 py-1 rounded-full">
                {filteredRecipes.length} receitas disponíveis
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRecipes.map((recipe) => (
                <div
                  key={recipe.id}
                  onClick={() => openRecipeModal(recipe)}
                  className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-2 hover:shadow-2xl active:scale-98 transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="h-48 w-full relative neo-border-b bg-zinc-800 overflow-hidden">
                    <img
                      src={recipe.imageUrl}
                      alt={recipe.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3">
                      <span className="bg-white/90 backdrop-blur-xs neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#0C0A09]" />
                        <span>{recipe.time}</span>
                      </span>

                      <span className="bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                        <Star className="w-3 h-3 text-[#0C0A09] fill-[#0C0A09]" />
                        <span>{recipe.rating}</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-black text-[#F57820] uppercase tracking-wider font-display block mb-1">
                        {recipe.category}
                      </span>

                      <h3 className="text-lg font-black text-[#0C0A09] font-display leading-snug mb-2.5 group-hover:text-[#F57820] transition-colors line-clamp-2">
                        {recipe.title}
                      </h3>

                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {recipe.tags.slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-bold text-[#0C0A09]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t-2 border-zinc-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#4A4A4A]">
                        {recipe.difficulty} • {recipe.calories}
                      </span>

                      <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3.5 py-1.5 rounded-xl neo-border-sm transition-all duration-200 font-display flex items-center gap-1">
                        <span>Ver Prato</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* --- CONTEÚDO TAB: SEARCH (HUB DE PESQUISA E PÁGINAS DE CATEGORIA) --- */}
        {activeTab === 'search' && (
          <div className="flex flex-col gap-8 animate-spring-pop">
            
            {/* SE UMA CATEGORIA FOI SELECIONADA, EXIBE A PÁGINA EXCLUSIVA DA CATEGORIA */}
            {selectedCategory ? (
              <div className="flex flex-col gap-6 animate-page-enter">
                {/* BOTÃO VOLTAR */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className="inline-flex items-center gap-2 bg-white neo-border-sm px-4 py-2.5 rounded-xl text-xs font-black font-display text-[#0C0A09] hover:bg-[#FED74C] active:scale-95 transition-all duration-200 cursor-pointer neo-shadow-sm"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Voltar para Categorias Populares</span>
                  </button>

                  <button
                    onClick={handleClearAllSearchFilters}
                    className="text-xs font-bold text-[#F57820] hover:underline cursor-pointer"
                  >
                    Limpar Todos os Filtros ✕
                  </button>
                </div>

                {/* HERO BANNER DA CATEGORIA SELECIONADA */}
                <div className="relative w-full min-h-[220px] sm:min-h-[260px] neo-border neo-shadow-lg rounded-3xl overflow-hidden flex flex-col justify-end p-6 sm:p-8 group">
                  <img
                    src={selectedCategory.img}
                    alt={selectedCategory.name}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />

                  <div className="relative z-10">
                    <span className="bg-[#FED74C] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-full text-xs font-black uppercase font-display inline-block mb-2">
                      {selectedCategory.tag}
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-black text-white font-display tracking-tight drop-shadow-md mb-2">
                      {selectedCategory.name}
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-zinc-200 max-w-xl leading-relaxed mb-4">
                      {selectedCategory.description}
                    </p>

                    <span className="bg-white/90 backdrop-blur-xs text-[#0C0A09] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold font-display inline-flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-[#F57820]" />
                      <span>{filteredRecipes.length} receitas disponíveis nesta categoria</span>
                    </span>
                  </div>
                </div>

                {/* LISTA DE RECEITAS DA CATEGORIA */}
                {filteredRecipes.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
                    {filteredRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        onClick={() => openRecipeModal(recipe)}
                        className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-2 hover:shadow-2xl active:scale-98 transition-all duration-300 flex flex-col justify-between"
                      >
                        <div className="h-48 w-full relative neo-border-b bg-zinc-800 overflow-hidden">
                          <img
                            src={recipe.imageUrl}
                            alt={recipe.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />

                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3">
                            <span className="bg-white/90 backdrop-blur-xs neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#0C0A09]" />
                              <span>{recipe.time}</span>
                            </span>

                            <span className="bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                              <Star className="w-3 h-3 text-[#0C0A09] fill-[#0C0A09]" />
                              <span>{recipe.rating}</span>
                            </span>
                          </div>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <span className="text-[10px] font-black text-[#F57820] uppercase tracking-wider font-display block mb-1">
                              {recipe.category}
                            </span>

                            <h3 className="text-lg font-black text-[#0C0A09] font-display leading-snug mb-2.5 group-hover:text-[#F57820] transition-colors line-clamp-2">
                              {recipe.title}
                            </h3>

                            <div className="flex flex-wrap gap-1.5 mb-4">
                              {recipe.tags.slice(0, 3).map((tag, idx) => (
                                <span
                                  key={idx}
                                  className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-bold text-[#0C0A09]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="pt-3 border-t-2 border-zinc-100 flex items-center justify-between">
                            <span className="text-xs font-bold text-[#4A4A4A]">
                              {recipe.difficulty} • {recipe.calories}
                            </span>

                            <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3.5 py-1.5 rounded-xl neo-border-sm transition-all duration-200 font-display flex items-center gap-1">
                              <span>Ver Prato</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 text-center flex flex-col items-center justify-center">
                    <div className="w-16 h-16 mb-4">
                      <NanoMascot scale={0.5} isFloating eyesOpen />
                    </div>
                    <h4 className="text-2xl font-black text-[#0C0A09] font-display mb-2">
                      Nenhuma receita cadastrada especificamente nesta subcategoria ainda!
                    </h4>
                    <button
                      onClick={handleClearAllSearchFilters}
                      className="bg-[#0C0A09] text-white hover:bg-[#F57820] font-black text-xs sm:text-sm px-6 py-3 rounded-xl neo-border-sm font-display transition-colors cursor-pointer mt-4"
                    >
                      Ver Todas as Receitas
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* PÁGINA PRINCIPAL DO HUB DE PESQUISA */
              <>
                {/* HERO SEARCH BAR ESTILO IFOOD */}
                <div className="bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <span className="text-[10px] font-black bg-[#FED74C] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-full uppercase tracking-wider font-display">
                        Hub de Busca Adaptativa
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display tracking-tight mt-1">
                        O que você quer cozinhar hoje?
                      </h2>
                    </div>
                    <div className="w-12 h-12 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center font-black text-xl flex-shrink-0">
                      <Search className="w-6 h-6 text-[#0C0A09]" />
                    </div>
                  </div>

                  {/* INPUT DE PESQUISA COM RECURSOS VETORIAIS E LIMPEZA COMPLETA */}
                  <div className="relative flex items-center w-full mb-4">
                    <Search className="absolute left-4 w-5 h-5 text-[#787878] pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleExecuteSearch(e.target.value)}
                      placeholder="Buscar pratos, ingredientes (ex: Frango, Salmão, Risoto, Panqueca)..."
                      className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm pl-12 pr-32 py-4 rounded-2xl font-bold text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-all duration-200"
                    />

                    <div className="absolute right-3 flex items-center gap-1.5 z-20">
                      {(searchQuery || selectedTagFilter) && (
                        <button
                          onClick={handleClearAllSearchFilters}
                          className="w-7 h-7 bg-red-100 hover:bg-red-200 border border-red-400 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer active:scale-90 transition-transform"
                          title="Limpar busca e filtros"
                        >
                          <X className="w-4 h-4 text-red-600" />
                        </button>
                      )}
                      <button
                        onClick={() => handleExecuteSearch('Frango')}
                        className="p-2 bg-[#E0F2FE] hover:bg-[#BAE6FD] neo-border-sm rounded-xl cursor-pointer active:scale-95 transition-all"
                        title="Busca por voz"
                      >
                        <Mic className="w-4 h-4 text-[#0284C7]" />
                      </button>
                      <button
                        onClick={() => handleExecuteSearch('Salmão')}
                        className="p-2 bg-[#FED74C] hover:bg-[#F57820] hover:text-white neo-border-sm rounded-xl cursor-pointer active:scale-95 transition-all"
                        title="Busca por foto"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* BOTÃO VISÍVEL DE LIMPAR TUDO CASO HAJA FILTRO */}
                  {(searchQuery || selectedTagFilter) && (
                    <div className="flex items-center justify-between bg-[#FFF9F2] neo-border-sm p-3 rounded-2xl mb-3">
                      <span className="text-xs font-bold text-[#0C0A09]">
                        Filtro ativo: <span className="font-black text-[#F57820]">&quot;{searchQuery || selectedTagFilter}&quot;</span>
                      </span>
                      <button
                        onClick={handleClearAllSearchFilters}
                        className="bg-[#F57820] text-white neo-border-sm px-3 py-1 rounded-xl text-xs font-black font-display cursor-pointer hover:bg-red-600 transition-colors"
                      >
                        Limpar Busca ✕
                      </button>
                    </div>
                  )}

                  {/* BUSCAS RECENTES */}
                  {recentSearches.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      <span className="text-xs font-black text-[#787878] uppercase font-display flex items-center gap-1">
                        <History className="w-3.5 h-3.5" />
                        <span>Recentes:</span>
                      </span>
                      {recentSearches.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleExecuteSearch(item)}
                          className="bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 hover:scale-105 active:scale-95"
                        >
                          <span>{item}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* FILTROS RÁPIDOS DE SAÚDE & DIETA */}
                <div className="bg-white neo-border neo-shadow rounded-3xl p-6">
                  <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#F57820]" />
                    <span>Restrições & Filtros em Alta</span>
                  </h3>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    <button
                      onClick={handleClearAllSearchFilters}
                      className={`px-4 py-2 rounded-xl text-xs font-black font-display neo-border-sm transition-all duration-200 whitespace-nowrap cursor-pointer hover:scale-105 active:scale-95 ${
                        !selectedTagFilter
                          ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                          : 'bg-[#FFF9F2] text-[#4A4A4A] hover:text-[#0C0A09]'
                      }`}
                    >
                      Todas as Restrições
                    </button>

                    {filterOptions.slice(1).map((filter) => {
                      const isSelected = selectedTagFilter === filter;
                      return (
                        <button
                          key={filter}
                          onClick={() => {
                            setSelectedTagFilter(isSelected ? null : filter);
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-black font-display neo-border-sm transition-all duration-200 whitespace-nowrap cursor-pointer hover:scale-105 active:scale-95 ${
                            isSelected
                              ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                              : 'bg-[#FFF9F2] text-[#4A4A4A] hover:text-[#0C0A09]'
                          }`}
                        >
                          {filter}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* CATEGORIAS POPULARES ESTILO IFOOD - AO CLICAR ABRE A PÁGINA DA CATEGORIA */}
                {!searchQuery && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display flex items-center gap-2">
                        <Utensils className="w-5 h-5 text-[#F57820]" />
                        <span>Categorias Culinárias Populares</span>
                      </h3>
                      <span className="text-xs font-bold text-[#787878]">Toque no card para abrir a categoria</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {categoriesList.map((cat, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleSelectCategoryPage(cat)}
                          className="relative border-3 neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-1.5 hover:scale-103 active:scale-95 transition-all duration-300 min-h-[160px] sm:min-h-[170px] flex flex-col justify-between p-4 group"
                        >
                          <img
                            src={cat.img}
                            alt={cat.name}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10 transition-opacity" />

                          <div className="relative z-10">
                            <span className="text-[10px] font-black uppercase text-[#0C0A09] bg-[#FED74C] neo-border-sm px-2.5 py-0.5 rounded-md inline-block font-display">
                              {cat.tag}
                            </span>
                          </div>

                          <div className="relative z-10">
                            <h4 className="text-base sm:text-lg font-black text-white font-display leading-snug drop-shadow-md group-hover:text-[#FED74C] transition-colors">
                              {cat.name}
                            </h4>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* RESULTADOS DA PESQUISA / FILTROS */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display flex items-center gap-2">
                      <span>Pratos Encontrados</span>
                      {(searchQuery || selectedTagFilter) && (
                        <button
                          onClick={handleClearAllSearchFilters}
                          className="text-xs font-bold text-[#F57820] underline ml-2 cursor-pointer"
                        >
                          Limpar Filtros ✕
                        </button>
                      )}
                    </h3>
                    <span className="text-xs font-bold text-[#787878] bg-white neo-border-sm px-3 py-1 rounded-full">
                      {filteredRecipes.length} receitas
                    </span>
                  </div>

                  {filteredRecipes.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredRecipes.map((recipe) => (
                        <div
                          key={recipe.id}
                          onClick={() => openRecipeModal(recipe)}
                          className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-2 hover:shadow-2xl active:scale-98 transition-all duration-300 flex flex-col justify-between"
                        >
                          <div className="h-48 w-full relative neo-border-b bg-zinc-800 overflow-hidden">
                            <img
                              src={recipe.imageUrl}
                              alt={recipe.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3">
                              <span className="bg-white/90 backdrop-blur-xs neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#0C0A09]" />
                                <span>{recipe.time}</span>
                              </span>

                              <span className="bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                                <Star className="w-3 h-3 text-[#0C0A09] fill-[#0C0A09]" />
                                <span>{recipe.rating}</span>
                              </span>
                            </div>
                          </div>

                          <div className="p-5 flex-1 flex flex-col justify-between">
                            <div>
                              <span className="text-[10px] font-black text-[#F57820] uppercase tracking-wider font-display block mb-1">
                                {recipe.category}
                              </span>

                              <h3 className="text-lg font-black text-[#0C0A09] font-display leading-snug mb-2.5 group-hover:text-[#F57820] transition-colors line-clamp-2">
                                {recipe.title}
                              </h3>

                              <div className="flex flex-wrap gap-1.5 mb-4">
                                {recipe.tags.slice(0, 3).map((tag, idx) => (
                                  <span
                                    key={idx}
                                    className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-bold text-[#0C0A09]"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="pt-3 border-t-2 border-zinc-100 flex items-center justify-between">
                              <span className="text-xs font-bold text-[#4A4A4A]">
                                {recipe.difficulty} • {recipe.calories}
                              </span>

                              <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3.5 py-1.5 rounded-xl neo-border-sm transition-all duration-200 font-display flex items-center gap-1">
                                <span>Ver Prato</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 text-center flex flex-col items-center justify-center animate-spring-pop">
                      <div className="w-16 h-16 mb-4">
                        <NanoMascot scale={0.5} isFloating eyesOpen />
                      </div>
                      <h4 className="text-2xl font-black text-[#0C0A09] font-display mb-2">
                        Nenhuma receita encontrada para essa busca!
                      </h4>
                      <p className="text-xs sm:text-sm font-semibold text-[#0C0A09] opacity-90 max-w-md mb-6">
                        Que tal tentar buscar por termos como &quot;Frango&quot;, &quot;Salmão&quot; ou usar a nossa Geladeira IA com ingredientes disponíveis?
                      </p>
                      <div className="flex gap-3">
                        <button
                          onClick={handleClearAllSearchFilters}
                          className="bg-[#0C0A09] text-white hover:bg-[#F57820] font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm font-display transition-colors cursor-pointer"
                        >
                          Limpar Pesquisa
                        </button>
                        <button
                          onClick={() => handleTabChangeWithAnimation('aiFridge')}
                          className="bg-white text-[#0C0A09] hover:bg-[#FFF9F2] font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm font-display transition-colors cursor-pointer flex items-center gap-2"
                        >
                          <Sparkles className="w-4 h-4 text-[#F57820]" />
                          <span>Usar Geladeira IA</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

          </div>
        )}

        {/* --- CONTEÚDO TAB: GELADEIRA IA --- */}
        {activeTab === 'aiFridge' && (
          <div className="bg-[#FFF9F2] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#FED74C] neo-border rounded-xl flex items-center justify-center text-xl">
                <Sparkles className="w-6 h-6 text-[#F57820]" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
                  Geladeira Inteligente Tempera IA
                </h2>
                <p className="text-xs font-semibold text-[#4A4A4A]">
                  Insira os ingredientes disponíveis na sua cozinha e crie receitas únicas.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {userIngredients.map((item) => (
                <span
                  key={item}
                  className="bg-white neo-border-sm px-3 py-1.5 rounded-xl text-xs font-black text-[#0C0A09] flex items-center gap-2 transform hover:scale-105 transition-transform"
                >
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  <span>{item}</span>
                  <button
                    onClick={() => handleRemoveFridgeIngredient(item)}
                    className="hover:text-red-600 font-bold cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>

            <form onSubmit={handleAddFridgeIngredient} className="flex gap-2 mb-4">
              <input
                type="text"
                value={fridgeInput}
                onChange={(e) => setFridgeInput(e.target.value)}
                placeholder="Digitar novo ingrediente (ex: Espinafre, Queijo)..."
                className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:border-[#F57820]"
              />
              <button
                type="submit"
                className="bg-[#0C0A09] text-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border-sm font-display cursor-pointer hover:bg-[#F57820] active:scale-95 transition-all duration-200"
              >
                + Adicionar
              </button>
            </form>

            <button
              onClick={handleGenerateAiRecipe}
              disabled={isGeneratingAi || userIngredients.length === 0}
              className="w-full bg-[#F57820] hover:bg-[#D8620D] active:scale-98 text-white font-black text-sm sm:text-base py-3.5 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isGeneratingAi ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Gerando receita com IA Inteligente...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Criar Receita Exclusiva com IA</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        )}

        {/* --- CONTEÚDO TAB: HANDS-FREE --- */}
        {activeTab === 'handsFree' && (
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E0F2FE] neo-border rounded-2xl flex items-center justify-center text-2xl">
                <Hand className="w-6 h-6 text-[#0284C7]" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#0C0A09] font-display">
                  Painel de Controle Hands-Free (Gestos & Voz)
                </h2>
                <p className="text-xs font-semibold text-[#4A4A4A]">
                  Visão por gestos de mãos + Reconhecimento por comando de voz
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#E0F2FE] neo-border p-6 rounded-2xl transform hover:-translate-y-1 transition-transform">
                <div className="flex items-center gap-2 mb-3">
                  <Camera className="w-5 h-5 text-[#0284C7]" />
                  <h3 className="text-lg font-black text-[#0C0A09] font-display">
                    Gestos com as Mãos
                  </h3>
                </div>
                <ul className="space-y-2 text-xs font-semibold text-[#0C0A09]">
                  <li>• **Acenar para a Direita**: Avança para a próxima etapa da receita</li>
                  <li>• **Acenar para a Esquerda**: Retorna à etapa anterior</li>
                  <li>• **Palma Aberta Fixa**: Pausa o cronômetro de cozimento</li>
                </ul>
              </div>

              <div className="bg-[#FED74C] neo-border p-6 rounded-2xl transform hover:-translate-y-1 transition-transform">
                <div className="flex items-center gap-2 mb-3">
                  <Mic className="w-5 h-5 text-[#0C0A09]" />
                  <h3 className="text-lg font-black text-[#0C0A09] font-display">
                    Comandos por Voz
                  </h3>
                </div>
                <ul className="space-y-2 text-xs font-semibold text-[#0C0A09]">
                  <li>• **&quot;Próximo passo&quot;**: Lê a próxima instrução em áudio</li>
                  <li>• **&quot;Repetir ingredientes&quot;**: Relê os itens necessários</li>
                  <li>• **&quot;Temporizador de 10 minutos&quot;**: Ativa o timer oral</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* --- CONTEÚDO TAB: PERFIL --- */}
        {activeTab === 'profile' && (
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex items-center gap-5 border-b-2 border-zinc-100 pb-6">
              <div className="w-16 h-16 bg-[#FED74C] neo-border rounded-full flex items-center justify-center font-black text-2xl text-[#0C0A09] font-display">
                TP
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#0C0A09] font-display flex items-center gap-2">
                  <span>Chef Tempera</span>
                  <ChefHat className="w-6 h-6 text-[#F57820]" />
                </h2>
                <div className="inline-flex items-center gap-1.5 bg-[#DCFCE7] neo-border-sm px-3 py-0.5 rounded-md text-xs font-black text-[#16A34A] mt-1 font-display">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Nível 3: Mestre Culinário</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3">
                Restrições Alimentares Salvas
              </h3>
              <div className="flex flex-wrap gap-2">
                <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
                  <Milk className="w-4 h-4 text-[#0C0A09]" />
                  <span>Zero Lactose</span>
                </span>
                <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
                  <Wheat className="w-4 h-4 text-[#0C0A09]" />
                  <span>Sem Glúten</span>
                </span>
                <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#F57820]" />
                  <span>Anti-inflamatório</span>
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3">
                Estatísticas Culinárias
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center transform hover:scale-105 transition-transform">
                  <span className="text-2xl font-black text-[#F57820] font-display block">14</span>
                  <span className="text-xs font-bold text-[#4A4A4A]">Pratos Cozinhados</span>
                </div>
                <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center transform hover:scale-105 transition-transform">
                  <span className="text-2xl font-black text-[#F57820] font-display block">28h</span>
                  <span className="text-xs font-bold text-[#4A4A4A]">Sem Sujeira na Tela</span>
                </div>
                <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center transform hover:scale-105 transition-transform">
                  <span className="text-2xl font-black text-[#F57820] font-display block">4.9</span>
                  <span className="text-xs font-bold text-[#4A4A4A]">Nota Média</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                if (onNavigateToAuthChoice) onNavigateToAuthChoice();
              }}
              className="bg-[#FEE2E2] hover:bg-red-200 active:scale-95 text-[#DC2626] font-black text-sm py-3.5 px-6 rounded-2xl neo-border font-display cursor-pointer transition-all duration-200 text-center mt-2 flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair da Conta / Desconectar</span>
            </button>
          </div>
        )}

      </main>

      {/* 8. NAVBAR INFERIOR FIXA E ANIMADA NEO-BRUTALIST COM ÍCONES VETORIAIS */}
      <nav className="fixed bottom-4 left-4 right-4 max-w-lg mx-auto z-40 bg-white neo-border neo-shadow-lg rounded-3xl p-2 flex items-center justify-between">
        {[
          { id: 'home' as NavTab, label: 'Início', icon: Home },
          { id: 'search' as NavTab, label: 'Busca', icon: Search },
          { id: 'aiFridge' as NavTab, label: 'Geladeira IA', icon: Sparkles },
          { id: 'handsFree' as NavTab, label: 'Hands-Free', icon: Hand },
          ...(!isGuest ? [{ id: 'profile' as NavTab, label: 'Perfil', icon: User }] : []),
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChangeWithAnimation(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center py-2 px-2 rounded-2xl font-display transition-all duration-200 cursor-pointer active:scale-90 ${
                isActive
                  ? 'bg-[#FED74C] neo-border-sm text-[#0C0A09] font-black scale-105 neo-shadow-sm'
                  : 'text-[#787878] hover:text-[#0C0A09] font-bold'
              }`}
            >
              <TabIcon className={`w-5 h-5 ${isActive ? 'text-[#0C0A09]' : 'text-[#787878]'}`} />
              <span className="text-[10px] mt-1">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 9. MODAL DE RECEITA */}
      {selectedRecipe && (
        <div
          className="fixed inset-0 z-50 bg-[#0C0A09]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 select-none animate-fade-in"
          onClick={() => setSelectedRecipe(null)}
        >
          <div
            className="w-full max-w-3xl bg-white neo-border neo-shadow-lg rounded-3xl overflow-hidden flex flex-col max-h-[92vh] animate-spring-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 neo-border-b bg-[#FFF9F2] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black bg-[#FED74C] px-2.5 py-0.5 rounded-md neo-border-sm uppercase font-display">
                  {selectedRecipe.category}
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mt-1">
                  {selectedRecipe.title}
                </h2>
              </div>

              <button
                onClick={() => setSelectedRecipe(null)}
                className="w-9 h-9 bg-white neo-border-sm rounded-full font-black text-sm text-[#0C0A09] flex items-center justify-center hover:bg-[#FED74C] active:scale-90 transition-all duration-200 cursor-pointer flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6">
              <div className="w-full h-56 sm:h-72 bg-black rounded-2xl neo-border relative overflow-hidden group">
                {isPlayingVideo ? (
                  <video
                    controls
                    autoPlay
                    src={selectedRecipe.videoUrl}
                    poster={selectedRecipe.imageUrl}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="relative w-full h-full">
                    <img
                      src={selectedRecipe.imageUrl}
                      alt={selectedRecipe.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <button
                        onClick={() => setIsPlayingVideo(true)}
                        className="bg-[#FED74C] hover:bg-[#F57820] hover:text-[#FFFFFF] active:scale-95 text-[#0C0A09] font-black px-6 py-3 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center gap-2.5 transform hover:scale-105"
                      >
                        <Play className="w-5 h-5 fill-current" />
                        <span>Assistir Vídeo do Preparo</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[#E0F2FE] neo-border-sm p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full bg-[#16A34A] animate-ping" />
                  <span className="text-xs font-black text-[#0C0A09] font-display">
                    Modo Viva-Voz e Gestos Habilitado
                  </span>
                </div>
                <span className="text-xs font-bold text-[#0284C7] bg-white px-3 py-1 rounded-xl neo-border-sm flex items-center gap-1.5">
                  <Hand className="w-3.5 h-3.5" />
                  <span>Acene diante da câmera</span>
                </span>
              </div>

              {isCookingMode ? (
                <div className="bg-[#FFF9F2] neo-border neo-shadow p-6 rounded-3xl flex flex-col gap-4 animate-spring-pop">
                  <div className="flex items-center justify-between border-b-2 border-zinc-200 pb-3">
                    <span className="text-xs font-black bg-[#F57820] text-white px-3 py-1 rounded-xl font-display">
                      Passo {activeCookingStepIndex + 1} de {selectedRecipe.steps.length}
                    </span>
                    <button
                      onClick={() => setIsCookingMode(false)}
                      className="text-xs font-bold text-[#787878] hover:text-[#0C0A09] underline"
                    >
                      Sair do Modo Cozinha
                    </button>
                  </div>

                  <h3 className="text-xl font-black text-[#0C0A09] font-display">
                    {selectedRecipe.steps[activeCookingStepIndex]?.title}
                  </h3>

                  <p className="text-sm font-semibold text-[#0C0A09] leading-relaxed bg-white p-4 rounded-2xl neo-border-sm">
                    {selectedRecipe.steps[activeCookingStepIndex]?.description}
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      disabled={activeCookingStepIndex === 0}
                      onClick={() => setActiveCookingStepIndex(activeCookingStepIndex - 1)}
                      className="bg-white disabled:opacity-40 active:scale-95 font-black text-xs px-4 py-2.5 rounded-xl neo-border-sm font-display cursor-pointer transition-all duration-200"
                    >
                      ← Passo Anterior
                    </button>

                    <button
                      disabled={activeCookingStepIndex === selectedRecipe.steps.length - 1}
                      onClick={() => setActiveCookingStepIndex(activeCookingStepIndex + 1)}
                      className="bg-[#FED74C] hover:bg-[#F57820] hover:text-white active:scale-95 disabled:opacity-40 font-black text-xs px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer transition-all duration-200 flex items-center gap-1.5"
                    >
                      <span>Próximo Passo</span>
                      <Hand className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <h3 className="text-base font-black text-[#0C0A09] font-display mb-3">
                      Ingredientes Requeridos ({selectedRecipe.ingredients.length} itens):
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedRecipe.ingredients.map((ing, idx) => (
                        <li
                          key={idx}
                          className="bg-[#FFF9F2] neo-border-sm px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                            <span>{ing.item}</span>
                          </span>
                          <span className="text-[#F57820] font-black">{ing.amount}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-[#0C0A09] font-display mb-3">
                      Etapas de Preparo ({selectedRecipe.steps.length} etapas):
                    </h3>
                    <div className="flex flex-col gap-3">
                      {selectedRecipe.steps.map((step) => (
                        <div
                          key={step.stepNumber}
                          className="bg-white neo-border-sm p-4 rounded-2xl flex items-start gap-3"
                        >
                          <span className="w-7 h-7 bg-[#F57820] text-white font-black text-xs rounded-xl flex items-center justify-center flex-shrink-0 font-display mt-0.5">
                            {step.stepNumber}
                          </span>
                          <div className="flex-1">
                            <h4 className="text-xs font-black text-[#0C0A09] font-display mb-0.5">
                              {step.title}
                            </h4>
                            <p className="text-xs font-medium text-[#4A4A4A] leading-relaxed">
                              {step.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-4 bg-[#FFF9F2] neo-border-t flex items-center justify-between">
              <span className="text-xs font-bold text-[#787878] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0C0A09]" />
                <span>Tempo total: {selectedRecipe.time} • {selectedRecipe.calories}</span>
              </span>
              <button
                onClick={() => {
                  setIsCookingMode(true);
                  setActiveCookingStepIndex(0);
                }}
                className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-xs sm:text-sm px-6 py-3 rounded-xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
              >
                <span>Iniciar Modo Cozinha Hands-Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FeedScreen;
