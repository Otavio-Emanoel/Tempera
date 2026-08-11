'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { NanoMascot } from '../mascot/NanoMascot';
import { MOCK_RECIPES, RecipeItem } from '../../data/mockRecipes';

interface FeedScreenProps {
  isGuest?: boolean;
  onNavigateToAuthChoice?: () => void;
  onNavigateToRegister?: () => void;
}

type NavTab = 'home' | 'aiFridge' | 'handsFree' | 'profile';

export const FeedScreen: React.FC<FeedScreenProps> = ({
  isGuest = true,
  onNavigateToAuthChoice,
  onNavigateToRegister,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Todas');
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('home');

  // Modo Cozinha Passo a Passo Interativo dentro do Modal
  const [activeCookingStepIndex, setActiveCookingStepIndex] = useState(0);
  const [isCookingMode, setIsCookingMode] = useState(false);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);

  // Estados da Geladeira Mágica IA no Feed
  const [fridgeInput, setFridgeInput] = useState('');
  const [userIngredients, setUserIngredients] = useState<string[]>(['Ovos', 'Tomate', 'Queijo']);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const filterOptions = [
    'Todas',
    'Rápidas ⚡',
    'Sem Glúten 🌾',
    'Zero Lactose 🥛',
    'Veganas 🌱',
    'Anti-inflamatórias 🔥',
    'Proteicas 💪',
  ];

  const featuredRecipe = MOCK_RECIPES[0]; // Frango Grelhado Supremo

  const filteredRecipes = MOCK_RECIPES.filter((recipe) => {
    // Filtro por texto
    const matchesSearch =
      searchQuery.trim() === '' ||
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients.some((i) => i.item.toLowerCase().includes(searchQuery.toLowerCase()));

    // Filtro por categoria / tag
    let matchesFilter = true;
    if (selectedFilter === 'Rápidas ⚡') {
      matchesFilter = parseInt(recipe.time) <= 20;
    } else if (selectedFilter === 'Sem Glúten 🌾') {
      matchesFilter = recipe.tags.includes('Sem Glúten');
    } else if (selectedFilter === 'Zero Lactose 🥛') {
      matchesFilter = recipe.tags.includes('Zero Lactose');
    } else if (selectedFilter === 'Veganas 🌱') {
      matchesFilter = recipe.tags.includes('Vegano');
    } else if (selectedFilter === 'Anti-inflamatórias 🔥') {
      matchesFilter = recipe.tags.includes('Anti-inflamatório');
    } else if (selectedFilter === 'Proteicas 💪') {
      matchesFilter = recipe.tags.includes('Proteico');
    }

    return matchesSearch && matchesFilter;
  });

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
        tags: ['Personalizada', 'Sem Desperdício', 'IA Gemini'],
        backgroundColor: '#FED74C',
        emoji: '🍳',
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        description: `Receita criada em tempo real pela IA do Tempera utilizando seus ingredientes selecionados: ${userIngredients.join(', ')}.`,
        author: {
          name: 'Mascote Nano & IA Gemini',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          role: 'Chef Assistente por IA',
        },
        ingredients: userIngredients.map((item) => ({ item, amount: 'Porção a gosto', icon: '🥗' })),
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
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none animate-page-enter pb-24">
      
      {/* 1. NAVBAR SUPERIOR RESPONSIVA */}
      <header className="w-full bg-[#FFFFFF] neo-border-b px-4 sm:px-8 py-3.5 sticky top-0 z-30 flex items-center justify-between shadow-xs">
        
        {/* LOGO TEMPERA */}
        <div className="flex items-center gap-3">
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={40}
            height={40}
            className="w-10 h-10 neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0"
            priority
          />
          <div>
            <span className="font-black text-xl sm:text-2xl text-[#0C0A09] font-display tracking-wide block leading-none">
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
            onClick={() => setActiveTab('home')}
            className={`px-4 py-1.5 rounded-xl font-black text-xs font-display transition-all cursor-pointer ${
              activeTab === 'home'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                : 'text-[#787878] hover:text-[#0C0A09]'
            }`}
          >
            🏠 Início
          </button>
          <button
            onClick={() => setActiveTab('aiFridge')}
            className={`px-4 py-1.5 rounded-xl font-black text-xs font-display transition-all cursor-pointer ${
              activeTab === 'aiFridge'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                : 'text-[#787878] hover:text-[#0C0A09]'
            }`}
          >
            ⚡ Geladeira IA
          </button>
          <button
            onClick={() => setActiveTab('handsFree')}
            className={`px-4 py-1.5 rounded-xl font-black text-xs font-display transition-all cursor-pointer ${
              activeTab === 'handsFree'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                : 'text-[#787878] hover:text-[#0C0A09]'
            }`}
          >
            🖐️ Hands-Free
          </button>
          {!isGuest && (
            <button
              onClick={() => setActiveTab('profile')}
              className={`px-4 py-1.5 rounded-xl font-black text-xs font-display transition-all cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                  : 'text-[#787878] hover:text-[#0C0A09]'
              }`}
            >
              👤 Perfil
            </button>
          )}
          <Link
            href="/goal"
            className="px-3 py-1.5 text-xs font-black text-[#F57820] hover:underline font-display"
          >
            🚀 /goal
          </Link>
        </div>

        {/* PERFIL / BOTÃO CONTA */}
        <div className="flex items-center gap-3">
          {isGuest ? (
            <button
              onClick={onNavigateToRegister}
              className="bg-[#FED74C] hover:bg-[#E5C038] text-[#0C0A09] font-black text-xs sm:text-sm px-4 py-2 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer font-display"
            >
              Criar Conta 🔒
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('profile')}
              className="w-10 h-10 bg-[#FED74C] neo-border neo-shadow-sm rounded-full flex items-center justify-center font-black text-sm text-[#0C0A09] hover:scale-105 transition-transform"
            >
              TP
            </button>
          )}
        </div>
      </header>

      {/* 2. CONTAINER PRINCIPAL DO FEED */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 flex flex-col gap-8">
        
        {/* HEADER DE BOAS-VINDAS E APRESENTAÇÃO */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
          <div>
            <div className="inline-flex items-center gap-2 bg-[#FED74C] neo-border-sm px-3.5 py-1 rounded-full text-xs font-black text-[#0C0A09] mb-3 font-display">
              <span>✨ {isGuest ? 'Modo Visitante' : 'Sua Cozinha Conectada'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight">
              Olá, Chef! 👨‍🍳
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-2 max-w-lg leading-relaxed">
              Pratos adaptados para você com suporte a visão por gestos das mãos e leitura oral passo a passo.
            </p>
          </div>

          {/* NANO CAROUSEL MINI BANNER */}
          <div className="bg-[#FED74C] neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-4 flex-shrink-0 max-w-xs transform hover:rotate-1 transition-transform">
            <div className="w-14 h-14 flex-shrink-0">
              <NanoMascot scale={0.45} isFloating eyesOpen />
            </div>
            <div>
              <span className="text-xs font-black text-[#0C0A09] font-display block">
                Mascote Nano:
              </span>
              <span className="text-xs font-bold text-[#0C0A09] opacity-90 leading-tight block mt-0.5">
                Escolha um prato e toque em &quot;Ver Prato&quot; para cozinhar sem sujar a tela!
              </span>
            </div>
          </div>
        </div>

        {/* --- CONTEÚDO TAB: HOME --- */}
        {activeTab === 'home' && (
          <>
            {/* 3. DESTAQUE DO DIA (FEATURED HERO RECIPE CARD) */}
            {!searchQuery && selectedFilter === 'Todas' && (
              <div className="w-full bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 transform hover:-translate-y-1 transition-transform duration-300">
                
                {/* Lado Imagem Hero */}
                <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[380px] bg-zinc-900 neo-border-b lg:neo-border-b-0 lg:neo-border-r overflow-hidden group">
                  <img
                    src={featuredRecipe.imageUrl}
                    alt={featuredRecipe.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-between p-6">
                    <span className="bg-[#F57820] text-white neo-border-sm px-3.5 py-1 rounded-xl text-xs font-black self-start font-display">
                      🔥 Destaque da Semana
                    </span>

                    <div className="flex items-center gap-3 text-white text-xs font-bold">
                      <span className="bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20">
                        ⏱️ {featuredRecipe.time}
                      </span>
                      <span className="bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20">
                        ⭐ {featuredRecipe.rating} ({featuredRecipe.reviewsCount} avaliações)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lado Detalhes Hero */}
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
                      className="bg-[#F57820] hover:bg-[#D8620D] text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border neo-shadow-sm font-display transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <span>Ver Receita Completa</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* BANNER MODO HANDS-FREE */}
            <div className="bg-[#E0F2FE] neo-border neo-shadow rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-white neo-border rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">
                  🖐️
                </div>
                <div>
                  <div className="inline-block bg-[#0284C7] text-white text-[10px] font-black px-2.5 py-0.5 rounded-md neo-border-sm uppercase mb-1 font-display">
                    Navegação Sem Contato
                  </div>
                  <h3 className="text-lg font-black text-[#0C0A09] font-display">
                    Tecnologia Hands-Free MediaPipe & Voz
                  </h3>
                  <p className="text-xs font-medium text-[#4A4A4A] max-w-xl">
                    Controle os passos da receita acenando a mão diante da câmera ou por voz sem engordurar o seu celular ou computador.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('handsFree')}
                className="w-full md:w-auto bg-[#0C0A09] hover:bg-[#F57820] text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm transition-colors font-display cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <span>Ver Comandos</span>
                <span>🖐️</span>
              </button>
            </div>

            {/* 4. BUSCA E FILTROS */}
            <div className="flex flex-col gap-4">
              <div className="relative flex items-center w-full">
                <span className="absolute left-4 text-lg select-none">🔍</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por receitas, ingredientes (ex: Frango, Salmão, Banana, Risoto)..."
                  className="w-full bg-white neo-border neo-shadow-sm pl-12 pr-4 py-3.5 rounded-2xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:border-[#F57820] transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 w-6 h-6 bg-zinc-200 hover:bg-zinc-300 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
                {filterOptions.map((filter) => {
                  const isSelected = selectedFilter === filter;
                  return (
                    <button
                      key={filter}
                      onClick={() => setSelectedFilter(filter)}
                      className={`px-4 py-2 rounded-xl text-xs font-black font-display neo-border-sm transition-all duration-200 whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                          : 'bg-white text-[#4A4A4A] hover:text-[#0C0A09] hover:bg-zinc-50'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GRID DE CARDS */}
            <div className="flex items-center justify-between mt-2">
              <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
                Catálogo de Receitas Adaptativas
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
                  className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="h-48 w-full relative neo-border-b bg-zinc-800 overflow-hidden">
                    <img
                      src={recipe.imageUrl}
                      alt={recipe.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3">
                      <span className="bg-white/90 backdrop-blur-xs neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09]">
                        ⏱️ {recipe.time}
                      </span>

                      <span className="bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09]">
                        ⭐ {recipe.rating}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-[#F57820] uppercase tracking-wider font-display">
                          {recipe.category}
                        </span>
                        <span className="text-xs">{recipe.emoji}</span>
                      </div>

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
                        👨‍🍳 {recipe.difficulty} • {recipe.calories}
                      </span>

                      <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3.5 py-1.5 rounded-xl neo-border-sm transition-colors font-display flex items-center gap-1">
                        <span>Ver Prato</span>
                        <span>→</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* --- CONTEÚDO TAB: GELADEIRA IA --- */}
        {activeTab === 'aiFridge' && (
          <div className="bg-[#FFF9F2] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 animate-spring-pop">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#FED74C] neo-border rounded-xl flex items-center justify-center text-xl">
                ⚡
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
                  className="bg-white neo-border-sm px-3 py-1.5 rounded-xl text-xs font-black text-[#0C0A09] flex items-center gap-2"
                >
                  <span>✓ {item}</span>
                  <button
                    onClick={() => handleRemoveFridgeIngredient(item)}
                    className="hover:text-red-600 font-bold cursor-pointer"
                  >
                    ✕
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
                className="bg-[#0C0A09] text-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border-sm font-display cursor-pointer hover:bg-[#F57820] transition-colors"
              >
                + Adicionar
              </button>
            </form>

            <button
              onClick={handleGenerateAiRecipe}
              disabled={isGeneratingAi || userIngredients.length === 0}
              className="w-full bg-[#F57820] hover:bg-[#D8620D] text-white font-black text-sm sm:text-base py-3.5 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isGeneratingAi ? (
                <>
                  <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Gerando receita com IA Gemini...</span>
                </>
              ) : (
                <span>Criar Receita Exclusiva com IA →</span>
              )}
            </button>
          </div>
        )}

        {/* --- CONTEÚDO TAB: HANDS-FREE --- */}
        {activeTab === 'handsFree' && (
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 animate-spring-pop flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#E0F2FE] neo-border rounded-2xl flex items-center justify-center text-2xl">
                🖐️
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#0C0A09] font-display">
                  Painel de Controle Hands-Free (Gestos & Voz)
                </h2>
                <p className="text-xs font-semibold text-[#4A4A4A]">
                  Visão computacional MediaPipe Hands + Web Speech API
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#E0F2FE] neo-border p-6 rounded-2xl">
                <h3 className="text-lg font-black text-[#0C0A09] font-display mb-3">
                  🖐️ Gestos com as Mãos
                </h3>
                <ul className="space-y-2 text-xs font-semibold text-[#0C0A09]">
                  <li>• **Acenar para a Direita**: Avança para a próxima etapa da receita</li>
                  <li>• **Acenar para a Esquerda**: Retorna à etapa anterior</li>
                  <li>• **Palma Aberta Fixa**: Pausa o cronômetro de cozimento</li>
                </ul>
              </div>

              <div className="bg-[#FED74C] neo-border p-6 rounded-2xl">
                <h3 className="text-lg font-black text-[#0C0A09] font-display mb-3">
                  🎙️ Comandos por Voz
                </h3>
                <ul className="space-y-2 text-xs font-semibold text-[#0C0A09]">
                  <li>• **&quot;Nano, próximo passo&quot;**: Lê a próxima instrução em áudio</li>
                  <li>• **&quot;Nano, repetir ingredientes&quot;**: Relê os itens necessários</li>
                  <li>• **&quot;Nano, temporizador de 10 minutos&quot;**: Ativa o timer oral</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* --- CONTEÚDO TAB: PERFIL (EXIBIDO QUANDO LOGADO) --- */}
        {activeTab === 'profile' && (
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 animate-spring-pop flex flex-col gap-6">
            <div className="flex items-center gap-5 border-b-2 border-zinc-100 pb-6">
              <div className="w-16 h-16 bg-[#FED74C] neo-border rounded-full flex items-center justify-center font-black text-2xl text-[#0C0A09] font-display">
                TP
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#0C0A09] font-display">
                  Chef Tempera 👨‍🍳
                </h2>
                <div className="inline-block bg-[#DCFCE7] neo-border-sm px-3 py-0.5 rounded-md text-xs font-black text-[#16A34A] mt-1 font-display">
                  🏆 Nível 3: Mestre Culinário
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3">
                Restrições Alimentares Salvas
              </h3>
              <div className="flex flex-wrap gap-2">
                <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold text-[#0C0A09]">
                  Zero Lactose 🥛
                </span>
                <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold text-[#0C0A09]">
                  Sem Glúten 🌾
                </span>
                <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1 rounded-xl text-xs font-bold text-[#0C0A09]">
                  Anti-inflamatório 🔥
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3">
                Estatísticas Culinárias
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center">
                  <span className="text-2xl font-black text-[#F57820] font-display block">14</span>
                  <span className="text-xs font-bold text-[#4A4A4A]">Pratos Cozinhados</span>
                </div>
                <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center">
                  <span className="text-2xl font-black text-[#F57820] font-display block">28h</span>
                  <span className="text-xs font-bold text-[#4A4A4A]">Sem Sujeira na Tela</span>
                </div>
                <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center">
                  <span className="text-2xl font-black text-[#F57820] font-display block">4.9⭐</span>
                  <span className="text-xs font-bold text-[#4A4A4A]">Nota Média</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                if (onNavigateToAuthChoice) onNavigateToAuthChoice();
              }}
              className="bg-[#FEE2E2] hover:bg-red-200 text-[#DC2626] font-black text-sm py-3.5 px-6 rounded-2xl neo-border font-display cursor-pointer transition-colors text-center mt-2"
            >
              Sair da Conta / Desconectar 🚪
            </button>
          </div>
        )}

      </main>

      {/* 8. NAVBAR INFERIOR FIXA E ANIMADA NEO-BRUTALIST (EXIBIDA QUANDO O USUÁRIO ESTÁ LOGADO OU VISITANTE) */}
      <nav className="fixed bottom-4 left-4 right-4 max-w-md mx-auto z-40 bg-white neo-border neo-shadow-lg rounded-3xl p-2 flex items-center justify-between">
        {[
          { id: 'home' as NavTab, label: 'Início', icon: '🏠' },
          { id: 'aiFridge' as NavTab, label: 'Geladeira IA', icon: '⚡' },
          { id: 'handsFree' as NavTab, label: 'Hands-Free', icon: '🖐️' },
          ...(!isGuest ? [{ id: 'profile' as NavTab, label: 'Perfil', icon: '👤' }] : []),
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center py-2 px-2 rounded-2xl font-display transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-[#FED74C] neo-border-sm text-[#0C0A09] font-black scale-105 neo-shadow-sm'
                  : 'text-[#787878] hover:text-[#0C0A09] font-bold'
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="text-[10px] mt-0.5">{tab.label}</span>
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
              <div className="flex items-center gap-3">
                <span className="text-3xl">{selectedRecipe.emoji}</span>
                <div>
                  <span className="text-[10px] font-black bg-[#FED74C] px-2.5 py-0.5 rounded-md neo-border-sm uppercase font-display">
                    {selectedRecipe.category}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mt-0.5">
                    {selectedRecipe.title}
                  </h2>
                </div>
              </div>

              <button
                onClick={() => setSelectedRecipe(null)}
                className="w-9 h-9 bg-white neo-border-sm rounded-full font-black text-sm text-[#0C0A09] flex items-center justify-center hover:bg-[#FED74C] transition-colors cursor-pointer flex-shrink-0"
              >
                ✕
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
                        className="bg-[#FED74C] hover:bg-[#F57820] hover:text-white text-[#0C0A09] font-black px-6 py-3 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center gap-2 transform hover:scale-105"
                      >
                        <span className="text-xl">▶</span>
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
                <span className="text-xs font-bold text-[#0284C7] bg-white px-3 py-1 rounded-xl neo-border-sm">
                  🖐️ Acene diante da câmera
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
                      className="bg-white disabled:opacity-40 font-black text-xs px-4 py-2.5 rounded-xl neo-border-sm font-display cursor-pointer"
                    >
                      ← Passo Anterior
                    </button>

                    <button
                      disabled={activeCookingStepIndex === selectedRecipe.steps.length - 1}
                      onClick={() => setActiveCookingStepIndex(activeCookingStepIndex + 1)}
                      className="bg-[#FED74C] hover:bg-[#F57820] hover:text-white disabled:opacity-40 font-black text-xs px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer transition-colors"
                    >
                      Próximo Passo (Gesto 🖐️) →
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
                            <span>{ing.icon || '✓'}</span>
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
              <span className="text-xs font-bold text-[#787878]">
                ⏱️ Tempo total: {selectedRecipe.time} • {selectedRecipe.calories}
              </span>
              <button
                onClick={() => {
                  setIsCookingMode(true);
                  setActiveCookingStepIndex(0);
                }}
                className="bg-[#F57820] hover:bg-[#D8620D] text-white font-black text-xs sm:text-sm px-6 py-3 rounded-xl neo-border neo-shadow-sm font-display transition-colors cursor-pointer flex items-center gap-2"
              >
                <span>Iniciar Modo Cozinha Hands-Free</span>
                <span>🚀</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FeedScreen;
