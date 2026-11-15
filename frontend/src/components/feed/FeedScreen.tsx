'use client';

import React, { useState } from 'react';
import { MOCK_RECIPES, RecipeItem } from '../../data/mockRecipes';
import {
  DEFAULT_RECENT_SEARCHES,
  type CategoryItem,
  type NavTab,
} from './feedConstants';
import FeedTopNavbar from './FeedTopNavbar';
import FeedHomeTab from './FeedHomeTab';
import FeedSearchTab from './FeedSearchTab';
import FeedFridgeTab from './FeedFridgeTab';
import FeedHandsFreeTab from './FeedHandsFreeTab';
import FeedProfileTab from './FeedProfileTab';
import FeedBottomNavbar from './FeedBottomNavbar';
import FeedRecipeModal from './FeedRecipeModal';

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
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [isTabExiting, setIsTabExiting] = useState(false);

  // Histórico de pesquisas recentes estilo iFood
  const [recentSearches] = useState<string[]>(DEFAULT_RECENT_SEARCHES);

  // Estados da Geladeira Mágica IA
  const [fridgeInput, setFridgeInput] = useState('');
  const [userIngredients, setUserIngredients] = useState<string[]>(['Ovos', 'Tomate', 'Queijo']);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Função para alterar abas com transição
  const handleTabChangeWithAnimation = (newTab: NavTab) => {
    if (newTab === activeTab || isTabExiting) return;
    setIsTabExiting(true);

    setTimeout(() => {
      setActiveTab(newTab);
      setIsTabExiting(false);
    }, 220);
  };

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
        videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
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

  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none animate-page-enter pb-28">
      {/* 1. NAVBAR SUPERIOR RESPONSIVA */}
      <FeedTopNavbar
        activeTab={activeTab}
        isGuest={isGuest}
        onTabChange={handleTabChangeWithAnimation}
        onNavigateToRegister={onNavigateToRegister}
      />

      {/* 2. CONTAINER PRINCIPAL DO FEED COM ANIMAÇÃO DE ENTRADA E SAÍDA DE ABAS */}
      <main className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 flex flex-col gap-8 ${isTabExiting ? 'animate-page-exit' : 'animate-page-enter'}`}>
        {activeTab === 'home' && (
          <FeedHomeTab
            isGuest={isGuest}
            searchQuery={searchQuery}
            featuredRecipe={featuredRecipe}
            filteredRecipes={filteredRecipes}
            onTabChange={handleTabChangeWithAnimation}
            onSelectRecipe={setSelectedRecipe}
          />
        )}

        {activeTab === 'search' && (
          <FeedSearchTab
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            selectedTagFilter={selectedTagFilter}
            recentSearches={recentSearches}
            filteredRecipes={filteredRecipes}
            onSearchChange={handleExecuteSearch}
            onSelectCategory={handleSelectCategoryPage}
            onClearSelectedCategory={() => setSelectedCategory(null)}
            onToggleTagFilter={(tag) => setSelectedTagFilter(selectedTagFilter === tag ? null : tag)}
            onClearAllFilters={handleClearAllSearchFilters}
            onSelectRecipe={setSelectedRecipe}
            onNavigateToAiFridge={() => handleTabChangeWithAnimation('aiFridge')}
          />
        )}

        {activeTab === 'aiFridge' && (
          <FeedFridgeTab
            fridgeInput={fridgeInput}
            userIngredients={userIngredients}
            isGeneratingAi={isGeneratingAi}
            onFridgeInputChange={setFridgeInput}
            onAddIngredient={handleAddFridgeIngredient}
            onRemoveIngredient={handleRemoveFridgeIngredient}
            onGenerateRecipe={handleGenerateAiRecipe}
          />
        )}

        {activeTab === 'handsFree' && <FeedHandsFreeTab />}

        {activeTab === 'profile' && (
          <FeedProfileTab onNavigateToAuthChoice={onNavigateToAuthChoice} />
        )}
      </main>

      {/* 8. NAVBAR INFERIOR FIXA E ANIMADA NEO-BRUTALIST COM ÍCONES VETORIAIS */}
      <FeedBottomNavbar
        activeTab={activeTab}
        isGuest={isGuest}
        onTabChange={handleTabChangeWithAnimation}
      />

      {/* 9. MODAL DE RECEITA */}
      {selectedRecipe && (
        <FeedRecipeModal
          key={selectedRecipe.id}
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
        />
      )}
    </div>
  );
};

export default FeedScreen;
