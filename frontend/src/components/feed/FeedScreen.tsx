'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { NanoMascot } from '../mascot/NanoMascot';

interface RecipeItem {
  id: string;
  title: string;
  category: string;
  time: string;
  difficulty: string;
  calories: string;
  tags: string[];
  backgroundColor: string;
  emoji: string;
  ingredients: string[];
  steps: string[];
}

const SAMPLE_RECIPES: RecipeItem[] = [
  {
    id: '1',
    title: 'Frango Grelhado com Ervas & Purê de Mandioquinha',
    category: 'Almoço Prático',
    time: '20 min',
    difficulty: 'Fácil',
    calories: '380 kcal',
    tags: ['Zero Lactose', 'Sem Glúten', 'Proteico'],
    backgroundColor: '#FEF3C7',
    emoji: '🍗',
    ingredients: [
      '200g de peito de frango em filés',
      '300g de mandioquinha cozida',
      '1 colher (sopa) de azeite extra virgem',
      'Ervas finas (alecrim, tomilho, salsa)',
      'Sal rosa e pimenta-do-reino a gosto',
    ],
    steps: [
      'Tempere os filés de frango com as ervas finas, alho picado, azeite e sal.',
      'Amasse a mandioquinha ainda quente com um garfo até obter um purê cremoso.',
      'Grelhe o frango em frigideira bem quente por 4 minutos de cada lado até dourar.',
      'Sirva o frango suculento sobre o purê de mandioquinha e decore com ramos de tomilho.',
    ],
  },
  {
    id: '2',
    title: 'Moqueca Vegana de Banana da Terra & Palmito',
    category: 'Jantar Especial',
    time: '30 min',
    difficulty: 'Intermediário',
    calories: '320 kcal',
    tags: ['Vegano', 'Anti-inflamatório', 'Sem Glúten'],
    backgroundColor: '#DCFCE7',
    emoji: '🥘',
    ingredients: [
      '2 bananas da terra maduras em rodelas',
      '1 vidro de palmito pupunha em rodelas grossas',
      '200ml de leite de coco artesanal',
      '1 pimentão vermelho e 1 amarelo fatiados',
      '1 colher (sopa) de azeite de dendê e coentro novo',
    ],
    steps: [
      'Em uma panela de barro ou funda, refogue a cebola, o alho e os pimentões no azeite de dendê.',
      'Acomode as rodelas de banana da terra e o palmito em camadas.',
      'Adicione o leite de coco, acerte o sal e deixe cozinhar em fogo brando por 15 minutos.',
      'Finalize com bastante coentro fresco e sirva acompanhado de arroz integral.',
    ],
  },
  {
    id: '3',
    title: 'Smoothie Bowl Antioxidante de Frutas Vermelhas',
    category: 'Café da Manhã',
    time: '10 min',
    difficulty: 'Fácil',
    calories: '210 kcal',
    tags: ['Dieta MIND', 'Zero Lactose', 'Energético'],
    backgroundColor: '#FCE7F3',
    emoji: '🫐',
    ingredients: [
      '1 xícara de frutas vermelhas congeladas (mirtilos, morangos, amoras)',
      '1 banana congelada fatiada',
      '100ml de leite de amêndoas ou água de coco',
      '1 colher (sopa) de sementes de chia',
      'Topping: Granola artesanal e lascas de coco',
    ],
    steps: [
      'Coloque as frutas vermelhas congeladas, a banana e o leite de amêndoas no liquidificador.',
      'Bata em velocidade alta utilizando a função pulsar até virar um creme denso e aveludado.',
      'Despeje o smoothie em uma tigela bonita.',
      'Decore o topo com a granola crocante, chia e lascas de coco queimado.',
    ],
  },
  {
    id: '4',
    title: 'Risoto Cremoso de Cogumelos & Cúrcuma',
    category: 'Jantar Gourmet',
    time: '35 min',
    difficulty: 'Intermediário',
    calories: '410 kcal',
    tags: ['Baixo FODMAP', 'Sem Glúten', 'Chef Special'],
    backgroundColor: '#E0F2FE',
    emoji: '🍄',
    ingredients: [
      '1 xícara de arroz arbóreo',
      '200g de cogumelos shimeji e paris fatiados',
      '1 colher (chá) de cúrcuma pura (açafrão-da-terra)',
      '750ml de caldo de legumes caseiro aquecido',
      '2 colheres (sopa) de azeite e levedura nutricional',
    ],
    steps: [
      'Refogue os cogumelos no azeite até dourarem e reserve metades para a finalização.',
      'Na mesma panela, adicione o arroz arbóreo e a cúrcuma, tostando levemente por 2 minutos.',
      'Adicione o caldo de legumes quente aos poucos, mexendo sempre até obter cremosidade.',
      'Incorpore os cogumelos refogados e sirva imediatamente bem aquecido.',
    ],
  },
  {
    id: '5',
    title: 'Panqueca de Aveia, Cacau 70% & Pasta de Amendoim',
    category: 'Lanche FIT',
    time: '12 min',
    difficulty: 'Fácil',
    calories: '290 kcal',
    tags: ['Proteico', 'Sem Glúten', 'Rápido'],
    backgroundColor: '#FEE2E2',
    emoji: '🥞',
    ingredients: [
      '1 ovo caipira inteiro',
      '2 colheres (sopa) de farinha de aveia sem glúten',
      '1 colher (sopa) de cacau em pó 70%',
      '1 colher (sopa) de pasta de amendoim integral',
      'Mel de abelha ou stévia natural a gosto',
    ],
    steps: [
      'Bata o ovo com a aveia e o cacau até obter uma massa uniforme.',
      'Despeje em uma frigideira antiaderente untada com um pouco de óleo de coco.',
      'Vire a panqueca quando começarem a formar bolhas no topo.',
      'Recheie com a pasta de amendoim cremoso e sirva ainda quentinho.',
    ],
  },
  {
    id: '6',
    title: 'Sopa Creme de Abóbora Cabotiá com Gengibre',
    category: 'Jantar Leve',
    time: '25 min',
    difficulty: 'Fácil',
    calories: '180 kcal',
    tags: ['Anti-inflamatório', 'Baixo Carbo', 'Zero Lactose'],
    backgroundColor: '#FFEDD5',
    emoji: '🍲',
    ingredients: [
      '500g de abóbora cabotiá assada',
      '1 pedaço pequeno de gengibre fresco ralado (1cm)',
      '1 dente de alho amassado e cebola roxa',
      '400ml de água purificada aquecida',
      'Sementes de girassol tostadas para servir',
    ],
    steps: [
      'Refogue o alho, a cebola e o gengibre no azeite em uma panela grande.',
      'Adicione a abóbora cabotiá cozida e a água quente, deixando levantar fervura.',
      'Bata no liquidificador ou mixer até virar um creme homogêneo e sedoso.',
      'Sirva com sementes de girassol tostadas para dar uma textura crocante incomparável.',
    ],
  },
];

interface FeedScreenProps {
  isGuest?: boolean;
  onNavigateToAuthChoice?: () => void;
  onNavigateToRegister?: () => void;
}

export const FeedScreen: React.FC<FeedScreenProps> = ({
  isGuest = true,
  onNavigateToAuthChoice,
  onNavigateToRegister,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Todas');
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [activeTab, setActiveTab] = useState<'feed' | 'aiFridge' | 'favorites'>('feed');

  // Estados da Geladeira Mágica IA no Feed
  const [fridgeInput, setFridgeInput] = useState('');
  const [userIngredients, setUserIngredients] = useState<string[]>(['Ovos', 'Tomate', 'Queijo']);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [customAiRecipe, setCustomAiRecipe] = useState<RecipeItem | null>(null);

  const filterOptions = [
    'Todas',
    'Rápidas ⚡',
    'Sem Glúten 🌾',
    'Zero Lactose 🥛',
    'Veganas 🌱',
    'Anti-inflamatórias 🔥',
    'Proteicas 💪',
  ];

  const filteredRecipes = SAMPLE_RECIPES.filter((recipe) => {
    // Filtro por texto
    const matchesSearch =
      searchQuery.trim() === '' ||
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients.some((i) => i.toLowerCase().includes(searchQuery.toLowerCase()));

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
        tags: ['Personalizada', 'Sem Desperdício', 'IA Gemini'],
        backgroundColor: '#FED74C',
        emoji: '🍳',
        ingredients: userIngredients.map((item) => `Porção de ${item}`),
        steps: [
          `Separe e higienize os ingredientes: ${userIngredients.join(', ')}.`,
          'Aqueça uma frigideira com um fio de azeite em fogo médio.',
          'Grelhe e combine os ingredientes refogando por cerca de 8 a 10 minutos.',
          'Utilize os comandos de voz ou acene a mão com o MediaPipe Hands para passar as etapas!',
        ],
      };
      setCustomAiRecipe(newRecipe);
      setSelectedRecipe(newRecipe);
    }, 1200);
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none animate-page-enter">
      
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
            onClick={() => setActiveTab('feed')}
            className={`px-4 py-1.5 rounded-xl font-black text-xs font-display transition-all cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                : 'text-[#787878] hover:text-[#0C0A09]'
            }`}
          >
            🍽️ Feed de Receitas
          </button>
          <button
            onClick={() => setActiveTab('aiFridge')}
            className={`px-4 py-1.5 rounded-xl font-black text-xs font-display transition-all cursor-pointer ${
              activeTab === 'aiFridge'
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                : 'text-[#787878] hover:text-[#0C0A09]'
            }`}
          >
            ⚡ Geladeira com IA
          </button>
          <Link
            href="/goal"
            className="px-4 py-1.5 text-xs font-black text-[#F57820] hover:underline font-display"
          >
            🚀 Landing /goal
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
              onClick={onNavigateToAuthChoice}
              className="w-10 h-10 bg-[#FED74C] neo-border neo-shadow-sm rounded-full flex items-center justify-center font-black text-sm text-[#0C0A09]"
            >
              TP
            </button>
          )}
        </div>
      </header>

      {/* 2. CONTAINER PRINCIPAL DO FEED */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 flex flex-col gap-6">
        
        {/* HEADER DE BOAS-VINDAS E STATUS DO PERFIL */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
          <div>
            <div className="inline-flex items-center gap-2 bg-[#DCFCE7] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#16A34A] mb-2 font-display">
              <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
              <span>{isGuest ? 'Modo Visitante Ativo' : 'Perfil 100% Calibrado'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-[#0C0A09] font-display tracking-tight">
              Olá, Chef! 👨‍🍳
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-1 max-w-lg">
              Pratos recomendados para suas preferências com suporte a viva-voz e gestos sem encostar na tela.
            </p>
          </div>

          {/* BANNER MINI NANO */}
          <div className="bg-[#FED74C] neo-border neo-shadow-sm rounded-2xl p-4 flex items-center gap-4 flex-shrink-0">
            <div className="w-12 h-12 flex-shrink-0">
              <NanoMascot scale={0.4} isFloating eyesOpen />
            </div>
            <div>
              <span className="text-xs font-black text-[#0C0A09] font-display block">
                Dica do Nano:
              </span>
              <span className="text-xs font-bold text-[#0C0A09] opacity-90">
                Acene a mão ou use a voz para cozinhar!
              </span>
            </div>
          </div>
        </div>

        {/* BANNER RECURSO MODO HANDS-FREE (VOZ + GESTOS MEDIAPIPE) */}
        <div className="bg-[#E0F2FE] neo-border neo-shadow rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-white neo-border rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">
              🖐️
            </div>
            <div>
              <div className="inline-block bg-[#0284C7] text-white text-[10px] font-black px-2.5 py-0.5 rounded-md neo-border-sm uppercase mb-1 font-display">
                MediaPipe + Voice Active
              </div>
              <h3 className="text-lg font-black text-[#0C0A09] font-display">
                Cozinhe Sem Sujar a Tela
              </h3>
              <p className="text-xs font-medium text-[#4A4A4A] max-w-xl">
                Nossos sensores de visão computacional identificam seus gestos e comandos de voz para passar as etapas das receitas automaticamente!
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('aiFridge')}
            className="w-full md:w-auto bg-[#0C0A09] hover:bg-[#F57820] text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm transition-colors font-display cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
          >
            <span>Gerar Receita por IA</span>
            <span>⚡</span>
          </button>
        </div>

        {/* 3. NAVEGAÇÃO DE TABS MOBILE & BARRA DE BUSCA */}
        <div className="flex flex-col gap-4">
          
          {/* BARRA DE PESQUISA INTERATIVA */}
          <div className="relative flex items-center w-full">
            <span className="absolute left-4 text-lg select-none">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar receitas, pratos, ingredientes (ex: Frango, Banana, Cogumelos)..."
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

          {/* CHIPS DE FILTROS DE CATEGORIA */}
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

        {/* 4. SEÇÃO DA GELADEIRA MÁGICA IA (SE A TAB ESTIVER ATIVA OU ABAIXO) */}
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
                  Insira o que você tem em casa e receba uma receita perfeita.
                </p>
              </div>
            </div>

            {/* Chips dos Ingredientes do Usuário */}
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
                placeholder="Digitar novo ingrediente (ex: Mandioquinha, Alho)..."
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

        {/* 5. GRID DE CARDS DE RECEITAS DO FEED */}
        <div className="flex items-center justify-between mt-2">
          <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
            Recomendadas para Você
          </h2>
          <span className="text-xs font-bold text-[#787878] bg-white neo-border-sm px-3 py-1 rounded-full">
            {filteredRecipes.length} pratos encontrados
          </span>
        </div>

        {filteredRecipes.length === 0 ? (
          <div className="w-full bg-white neo-border neo-shadow-lg rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-3">
            <span className="text-5xl">🔍</span>
            <h3 className="text-xl font-black text-[#0C0A09] font-display">Nenhuma receita encontrada</h3>
            <p className="text-xs text-[#4A4A4A] font-semibold max-w-sm">
              Tente buscar por outros ingredientes ou limpe o filtro selecionado acima.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedFilter('Todas');
              }}
              className="bg-[#FED74C] font-black text-xs px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer mt-2"
            >
              Limpar Filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecipes.map((recipe) => (
              <div
                key={recipe.id}
                onClick={() => setSelectedRecipe(recipe)}
                className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
              >
                {/* HERO DO CARD COM EMOJI DE PRATO E COR PASTEL */}
                <div
                  className="h-40 w-full flex items-center justify-center relative neo-border-b"
                  style={{ backgroundColor: recipe.backgroundColor }}
                >
                  <span className="text-6xl transform group-hover:scale-110 transition-transform duration-300">
                    {recipe.emoji}
                  </span>
                  
                  {/* TAG DE TEMPO */}
                  <span className="absolute top-3 right-3 bg-white neo-border-sm px-2.5 py-1 rounded-xl text-xs font-black text-[#0C0A09]">
                    ⏱️ {recipe.time}
                  </span>
                </div>

                {/* CONTEÚDO DO CARD */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black text-[#787878] uppercase tracking-wider font-display block mb-1">
                      {recipe.category}
                    </span>
                    <h3 className="text-lg font-black text-[#0C0A09] font-display leading-snug mb-3 group-hover:text-[#F57820] transition-colors">
                      {recipe.title}
                    </h3>

                    {/* TAGS DA RECEITA */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {recipe.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="bg-[#FFF9F2] neo-border-sm px-2.5 py-0.5 rounded-md text-[10px] font-bold text-[#0C0A09]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* FOOTER DO CARD */}
                  <div className="pt-3 border-t-2 border-zinc-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#4A4A4A]">
                      👨‍🍳 {recipe.difficulty}
                    </span>
                    <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3 py-1.5 rounded-xl neo-border-sm transition-colors font-display flex items-center gap-1">
                      <span>Cozinhar</span>
                      <span>→</span>
                    </span>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

      </main>

      {/* 6. MODAL DE DETALHES DA RECEITA (COZINHA PASSO A PASSO COM VOZ E GESTOS) */}
      {selectedRecipe && (
        <div
          className="fixed inset-0 z-50 bg-[#0C0A09]/70 backdrop-blur-xs flex items-center justify-center p-4 select-none animate-fade-in"
          onClick={() => setSelectedRecipe(null)}
        >
          <div
            className="w-full max-w-2xl bg-white neo-border neo-shadow-lg rounded-3xl overflow-hidden flex flex-col max-h-[90vh] animate-spring-pop"
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER DO MODAL */}
            <div
              className="p-6 neo-border-b relative flex items-center justify-between"
              style={{ backgroundColor: selectedRecipe.backgroundColor }}
            >
              <div className="flex items-center gap-4">
                <span className="text-5xl">{selectedRecipe.emoji}</span>
                <div>
                  <span className="text-xs font-black bg-white px-2.5 py-0.5 rounded-md neo-border-sm uppercase font-display">
                    {selectedRecipe.category}
                  </span>
                  <h2 className="text-2xl font-black text-[#0C0A09] font-display mt-1">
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

            {/* CORPO DO MODAL */}
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
              
              {/* STATUS BAR DO MODO VIVA-VOZ */}
              <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full bg-[#16A34A] animate-ping" />
                  <span className="text-xs font-black text-[#0C0A09] font-display">
                    Modo Viva-Voz e Gestos Habilitado
                  </span>
                </div>
                <span className="text-xs font-bold text-[#F57820]">🖐️ Acene para avançar</span>
              </div>

              {/* INGREDIENTES */}
              <div>
                <h3 className="text-base font-black text-[#0C0A09] font-display mb-3">
                  Ingredientes Requeridos:
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedRecipe.ingredients.map((ing, idx) => (
                    <li
                      key={idx}
                      className="bg-[#FFF9F2] neo-border-sm px-3.5 py-2 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-2"
                    >
                      <span className="text-[#F57820]">✓</span>
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* PASSO A PASSO */}
              <div>
                <h3 className="text-base font-black text-[#0C0A09] font-display mb-3">
                  Modo de Preparo Assistido:
                </h3>
                <div className="flex flex-col gap-3">
                  {selectedRecipe.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="bg-white neo-border-sm p-4 rounded-2xl flex items-start gap-3"
                    >
                      <span className="w-7 h-7 bg-[#F57820] text-white font-black text-xs rounded-xl flex items-center justify-center flex-shrink-0 font-display">
                        {idx + 1}
                      </span>
                      <p className="text-xs sm:text-sm font-semibold text-[#0C0A09] leading-relaxed pt-1">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* FOOTER DO MODAL */}
            <div className="p-4 bg-[#FFF9F2] neo-border-t flex items-center justify-between">
              <span className="text-xs font-bold text-[#787878]">
                ⏱️ Duração: {selectedRecipe.time} • {selectedRecipe.calories}
              </span>
              <button
                onClick={() => {
                  alert('Iniciando Cozinha Interativa com MediaPipe Hands e Comandos de Voz!');
                  setSelectedRecipe(null);
                }}
                className="bg-[#F57820] hover:bg-[#D8620D] text-white font-black text-xs sm:text-sm px-6 py-2.5 rounded-xl neo-border neo-shadow-sm font-display transition-colors cursor-pointer"
              >
                Iniciar Cozinha Interativa 🚀
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default FeedScreen;
