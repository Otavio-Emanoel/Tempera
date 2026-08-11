import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  Platform,
  StatusBar as RNStatusBar,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import {
  CameraIcon,
  MicrophoneIcon,
  HandGestureIcon,
  HomeIcon,
  SparklesIcon,
  UserIcon,
  SearchIcon,
  StarIcon,
  ClockIcon,
  FlameIcon,
  ChefHatIcon,
  CloseIcon,
  ArrowRightIcon,
  LockIcon,
  LogOutIcon,
  MilkIcon,
  WheatIcon,
  CheckIcon,
  TrophyIcon,
} from '../../../components/common/VectorIcons';
import { MOCK_RECIPES, RecipeItem } from '../../../data/mockRecipes';
import { BottomTabBar, TabType } from '../../../components/common/BottomTabBar';

interface HomeScreenProps {
  isGuest?: boolean;
  userPreferences?: {
    diseases: string[];
    diets: string[];
    allergies: string[];
    textures: string[];
    skillLevel: number;
    cookingTime: string;
    portions: number;
  };
  onNavigateToRegister?: () => void;
  onNavigateToLogin?: () => void;
}

interface CategoryItem {
  name: string;
  tag: string;
  description: string;
  color: string;
  img: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  isGuest = true,
  onNavigateToRegister,
  onNavigateToLogin,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null);
  const [selectedFilter, setSelectedFilter] = useState('Todas');
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isCookingStepMode, setIsCookingStepMode] = useState(false);

  // Histórico de pesquisas estilo iFood
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Frango Grelhado',
    'Risoto',
    'Sem Glúten',
    'Açaí Bowl',
  ]);

  const categoriesList: CategoryItem[] = [
    { name: 'Aves & Grelhados', tag: 'Proteico', description: 'Proteínas grelhadas e suculentas com temperos naturais.', color: '#FEF3C7', img: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80' },
    { name: 'Especiais Brasileiros', tag: 'Anti-inflamatório', description: 'Pratos com alma brasileira e fácil digestão.', color: '#DCFCE7', img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80' },
    { name: 'Bowls & Açaí', tag: 'Energético', description: 'Superalimentos energéticos com frutas e sementes.', color: '#FCE7F3', img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80' },
    { name: 'Massas & Risotos', tag: 'Sem Glúten', description: 'Massas e risotos aveludados 100% sem glúten.', color: '#E0F2FE', img: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80' },
    { name: 'Lanches & FIT', tag: 'Rápido', description: 'Panquecas e lanches prontos em 15 minutos.', color: '#FEE2E2', img: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80' },
    { name: 'Sopas & Cremes', tag: 'Zero Lactose', description: 'Sopas quentinhas e cremes de digestão leve.', color: '#FFEDD5', img: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80' },
    { name: 'Saladas & Fresh', tag: 'Vegano', description: 'Saladas crocantes e vegetais selecionados.', color: '#E9D5FF', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
    { name: 'Asiáticos & Poke', tag: 'Ômega 3', description: 'Poke bowls frescos de salmão marinados.', color: '#CCFBF1', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80' },
  ];

  // Animação de Saída e Entrada na Troca de Abas
  const tabFadeAnim = useRef(new Animated.Value(1)).current;
  const tabSlideAnim = useRef(new Animated.Value(0)).current;

  const handleTabChangeWithAnimation = (newTab: TabType) => {
    if (newTab === activeTab) return;

    Animated.parallel([
      Animated.timing(tabFadeAnim, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(tabSlideAnim, {
        toValue: -10,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveTab(newTab);
      tabSlideAnim.setValue(15);

      Animated.parallel([
        Animated.timing(tabFadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(tabSlideAnim, {
          toValue: 0,
          friction: 8,
          tension: 45,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  // Estados da Geladeira com IA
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

    let matchesFilter = true;
    if (selectedFilter === 'Rápidas') {
      matchesFilter = parseInt(recipe.time) <= 20;
    } else if (selectedFilter === 'Sem Glúten') {
      matchesFilter = recipe.tags.includes('Sem Glúten');
    } else if (selectedFilter === 'Zero Lactose') {
      matchesFilter = recipe.tags.includes('Zero Lactose');
    } else if (selectedFilter === 'Veganas') {
      matchesFilter = recipe.tags.includes('Vegano');
    } else if (selectedFilter === 'Anti-inflamatórias') {
      matchesFilter = recipe.tags.includes('Anti-inflamatório');
    } else if (selectedFilter === 'Proteicas') {
      matchesFilter = recipe.tags.includes('Proteico');
    }

    return matchesSearch && matchesCategory && matchesFilter;
  });

  const handleSelectCategoryMobile = (cat: CategoryItem) => {
    Animated.timing(tabFadeAnim, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      setSelectedCategory(cat);
      tabSlideAnim.setValue(20);

      Animated.parallel([
        Animated.timing(tabFadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(tabSlideAnim, {
          toValue: 0,
          friction: 7,
          tension: 45,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleBackFromCategoryMobile = () => {
    Animated.timing(tabFadeAnim, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      setSelectedCategory(null);
      tabSlideAnim.setValue(15);

      Animated.parallel([
        Animated.timing(tabFadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(tabSlideAnim, {
          toValue: 0,
          friction: 7,
          tension: 45,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleExecuteSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleClearAllSearchFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedFilter('Todas');
  };

  const handleAddFridgeIngredient = () => {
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
    setActiveStepIndex(0);
    setIsCookingStepMode(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" backgroundColor={theme.colors.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, !isGuest && { paddingBottom: 90 }]}
      >
        {/* 1. CABEÇALHO DA HOMESCREEN */}
        <View style={styles.headerContainer}>
          <View style={styles.greetingCol}>
            <View style={styles.greetingRow}>
              <Text style={styles.greetingTitle}>Olá, Chef!</Text>
              <ChefHatIcon size={24} color={theme.colors.secondary} />
            </View>
            <View style={styles.profileCalibratedBadge}>
              <View style={styles.greenPulseDot} />
              <Text style={styles.profileCalibratedText}>
                {isGuest ? 'Modo Visitante' : 'Sua Cozinha'}
              </Text>
            </View>
          </View>

          {isGuest ? (
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.createAccountBtnHeader}
              onPress={onNavigateToRegister}
            >
              <LockIcon size={14} color={theme.colors.blackContour} />
              <Text style={styles.createAccountBtnText}>Criar Conta</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleTabChangeWithAnimation('profile')}
              style={styles.userAvatarCircle}
            >
              <Text style={styles.userAvatarText}>TP</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* CONTAINER DA ABA ANIMADO COM SAÍDA E ENTRADA */}
        <Animated.View
          style={{
            opacity: tabFadeAnim,
            transform: [{ translateY: tabSlideAnim }],
          }}
        >
          {/* --- CONTEÚDO TAB: HOME --- */}
          {activeTab === 'home' && (
            <>
              {/* DESTAQUE DA SEMANA HERO */}
              {!searchQuery && (
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.featuredHeroCard}
                  onPress={() => openRecipeModal(featuredRecipe)}
                >
                  <View style={styles.featuredImageWrapper}>
                    <Image
                      source={{ uri: featuredRecipe.imageUrl }}
                      style={styles.featuredImage}
                      resizeMode="cover"
                    />
                    <View style={styles.featuredBadgeTop}>
                      <FlameIcon size={14} color={theme.colors.whiteChef} />
                      <Text style={styles.featuredBadgeTopText}>Destaque da Semana</Text>
                    </View>

                    <View style={styles.featuredTimeOverlay}>
                      <View style={styles.overlayItem}>
                        <ClockIcon size={12} color={theme.colors.whiteChef} />
                        <Text style={styles.featuredTimeOverlayText}>{featuredRecipe.time}</Text>
                      </View>
                      <View style={styles.overlayItem}>
                        <StarIcon size={12} color={theme.colors.primary} />
                        <Text style={styles.featuredTimeOverlayText}>{featuredRecipe.rating}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.featuredBody}>
                    <Text style={styles.featuredCategory}>{featuredRecipe.category}</Text>
                    <Text style={styles.featuredTitle}>{featuredRecipe.title}</Text>
                    <Text style={styles.featuredDescription} numberOfLines={2}>
                      {featuredRecipe.description}
                    </Text>

                    <View style={styles.featuredFooterRow}>
                      <Text style={styles.featuredAuthorText}>{featuredRecipe.author.name}</Text>
                      <View style={styles.startCookingBtnFeatured}>
                        <Text style={styles.startCookingBtnFeaturedText}>Ver Prato</Text>
                        <ArrowRightIcon size={12} color={theme.colors.blackContour} />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              )}

              {/* BANNER HANDS-FREE */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleTabChangeWithAnimation('handsFree')}
                style={styles.handsFreeBannerCard}
              >
                <View style={styles.bannerHeaderRow}>
                  <View style={styles.handsFreeBadge}>
                    <Text style={styles.handsFreeBadgeText}>RECURSO HANDS-FREE</Text>
                  </View>
                  <View style={styles.iconsRow}>
                    <View style={styles.miniIconCircle}>
                      <CameraIcon size={14} color={theme.colors.blackContour} />
                    </View>
                    <View style={styles.miniIconCircle}>
                      <MicrophoneIcon size={14} color={theme.colors.blackContour} />
                    </View>
                  </View>
                </View>
                <Text style={styles.bannerTitle}>Modo Cozinha Sem As Mãos</Text>
                <Text style={styles.bannerSubtitle}>
                  Troque os passos das receitas acenando a mão diante da câmera ou por voz sem sujar a tela!
                </Text>
              </TouchableOpacity>

              {/* TÍTULO DA SEÇÃO */}
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Recomendadas para Você</Text>
                <Text style={styles.sectionCountBadge}>{filteredRecipes.length} receitas</Text>
              </View>

              {/* GRID DE CARDS DE RECEITA */}
              <View style={styles.recipesGridContainer}>
                {filteredRecipes.map((recipe) => (
                  <TouchableOpacity
                    key={recipe.id}
                    activeOpacity={0.85}
                    style={styles.recipeCard}
                    onPress={() => openRecipeModal(recipe)}
                  >
                    <View style={styles.recipeCardHero}>
                      <Image
                        source={{ uri: recipe.imageUrl }}
                        style={styles.recipeImage}
                        resizeMode="cover"
                      />
                      <View style={styles.timeTag}>
                        <ClockIcon size={12} color={theme.colors.blackContour} />
                        <Text style={styles.timeTagText}>{recipe.time}</Text>
                      </View>
                      <View style={styles.ratingTag}>
                        <StarIcon size={12} color={theme.colors.blackContour} />
                        <Text style={styles.ratingTagText}>{recipe.rating}</Text>
                      </View>
                    </View>

                    <View style={styles.recipeCardBody}>
                      <Text style={styles.recipeCategory}>{recipe.category}</Text>

                      <Text style={styles.recipeTitle} numberOfLines={2}>
                        {recipe.title}
                      </Text>

                      <View style={styles.recipeTagsRow}>
                        {recipe.tags.slice(0, 3).map((tag, idx) => (
                          <View key={idx} style={styles.recipeTagBadge}>
                            <Text style={styles.recipeTagBadgeText}>{tag}</Text>
                          </View>
                        ))}
                      </View>

                      <View style={styles.recipeCardFooter}>
                        <Text style={styles.recipeDifficulty}>{recipe.difficulty}</Text>
                        <View style={styles.startCookingBtn}>
                          <Text style={styles.startCookingBtnText}>Cozinhar</Text>
                          <ArrowRightIcon size={12} color={theme.colors.blackContour} />
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* --- CONTEÚDO TAB: SEARCH (PÁGINA DE PESQUISA E CATEGORIAS) --- */}
          {activeTab === 'search' && (
            <View style={{ gap: theme.spacing.md }}>
              
              {selectedCategory ? (
                /* PÁGINA EXCLUSIVA DA CATEGORIA SELECIONADA NO MOBILE */
                <View style={{ gap: theme.spacing.md }}>
                  <TouchableOpacity
                    onPress={handleBackFromCategoryMobile}
                    style={styles.backCategoryBtn}
                  >
                    <Text style={styles.backCategoryBtnText}>← Voltar para Categorias Populares</Text>
                  </TouchableOpacity>

                  <View style={styles.categoryHeroBannerMobile}>
                    <Image source={{ uri: selectedCategory.img }} style={styles.categoryHeroBgImageMobile} resizeMode="cover" />
                    <View style={styles.categoryHeroOverlayMobile} />

                    <View style={{ zIndex: 2 }}>
                      <Text style={styles.categoryHeroBadgeTagMobile}>{selectedCategory.tag}</Text>
                      <Text style={styles.categoryHeroTitleMobile}>{selectedCategory.name}</Text>
                      <Text style={styles.categoryHeroDescMobile}>{selectedCategory.description}</Text>
                    </View>
                  </View>

                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Pratos da Categoria</Text>
                    <Text style={styles.sectionCountBadge}>{filteredRecipes.length} receitas</Text>
                  </View>

                  <View style={styles.recipesGridContainer}>
                    {filteredRecipes.map((recipe) => (
                      <TouchableOpacity
                        key={recipe.id}
                        activeOpacity={0.85}
                        style={styles.recipeCard}
                        onPress={() => openRecipeModal(recipe)}
                      >
                        <View style={styles.recipeCardHero}>
                          <Image
                            source={{ uri: recipe.imageUrl }}
                            style={styles.recipeImage}
                            resizeMode="cover"
                          />
                          <View style={styles.timeTag}>
                            <ClockIcon size={12} color={theme.colors.blackContour} />
                            <Text style={styles.timeTagText}>{recipe.time}</Text>
                          </View>
                          <View style={styles.ratingTag}>
                            <StarIcon size={12} color={theme.colors.blackContour} />
                            <Text style={styles.ratingTagText}>{recipe.rating}</Text>
                          </View>
                        </View>

                        <View style={styles.recipeCardBody}>
                          <Text style={styles.recipeCategory}>{recipe.category}</Text>

                          <Text style={styles.recipeTitle} numberOfLines={2}>
                            {recipe.title}
                          </Text>

                          <View style={styles.recipeTagsRow}>
                            {recipe.tags.slice(0, 3).map((tag, idx) => (
                              <View key={idx} style={styles.recipeTagBadge}>
                                <Text style={styles.recipeTagBadgeText}>{tag}</Text>
                              </View>
                            ))}
                          </View>

                          <View style={styles.recipeCardFooter}>
                            <Text style={styles.recipeDifficulty}>{recipe.difficulty}</Text>
                            <View style={styles.startCookingBtn}>
                              <Text style={styles.startCookingBtnText}>Cozinhar</Text>
                              <ArrowRightIcon size={12} color={theme.colors.blackContour} />
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : (
                /* HUB PRINCIPAL DE BUSCA MOBILE */
                <>
                  <View style={styles.tabContainerBox}>
                    <Text style={styles.tabHeadingTitle}>O que você quer cozinhar hoje?</Text>
                    <Text style={styles.tabHeadingSubtitle}>
                      Pesquise por pratos, ingredientes ou toque na categoria inteira para abrir!
                    </Text>

                    <View style={styles.searchBarContainer}>
                      <SearchIcon size={18} color={theme.colors.blackContour} />
                      <TextInput
                        style={styles.searchInput}
                        placeholder="Buscar pratos (ex: Frango, Salmão, Risoto)..."
                        placeholderTextColor={theme.colors.textSecondary}
                        value={searchQuery}
                        onChangeText={(val) => handleExecuteSearch(val)}
                      />
                      {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={handleClearAllSearchFilters} style={styles.clearSearchBtn}>
                          <CloseIcon size={16} color="#DC2626" />
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity onPress={() => handleExecuteSearch('Frango')} style={{ paddingLeft: 6 }}>
                        <MicrophoneIcon size={18} color="#0284C7" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleExecuteSearch('Salmão')} style={{ paddingLeft: 6 }}>
                        <CameraIcon size={18} color={theme.colors.blackContour} />
                      </TouchableOpacity>
                    </View>

                    {searchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={handleClearAllSearchFilters}
                        style={styles.clearAllBtnMobile}
                      >
                        <Text style={styles.clearAllBtnTextMobile}>Limpar Busca ✕</Text>
                      </TouchableOpacity>
                    )}

                    {/* BUSCAS RECENTES */}
                    {recentSearches.length > 0 && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#787878', alignSelf: 'center' }}>
                          Recentes:
                        </Text>
                        {recentSearches.map((item, idx) => (
                          <TouchableOpacity
                            key={idx}
                            onPress={() => handleExecuteSearch(item)}
                            style={styles.recentSearchChip}
                          >
                            <Text style={styles.recentSearchText}>{item}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>

                  {/* GRID DE CATEGORIAS POPULARES */}
                  {!searchQuery && (
                    <View>
                      <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>
                        Categorias Populares (Toque para abrir a página)
                      </Text>
                      <View style={styles.categoriesGrid}>
                        {categoriesList.map((cat, idx) => (
                          <TouchableOpacity
                            key={idx}
                            activeOpacity={0.85}
                            onPress={() => handleSelectCategoryMobile(cat)}
                            style={styles.categoryCard}
                          >
                            <Image source={{ uri: cat.img }} style={styles.categoryCardBgImage} resizeMode="cover" />
                            <View style={styles.categoryCardOverlay} />

                            <View style={{ zIndex: 2 }}>
                              <Text style={styles.categoryBadgeText}>{cat.tag}</Text>
                            </View>

                            <View style={{ zIndex: 2 }}>
                              <Text style={styles.categoryTitleText}>{cat.name}</Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}

                  {/* RESULTADOS DA BUSCA */}
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Pratos Encontrados</Text>
                    <Text style={styles.sectionCountBadge}>{filteredRecipes.length} receitas</Text>
                  </View>

                  <View style={styles.recipesGridContainer}>
                    {filteredRecipes.map((recipe) => (
                      <TouchableOpacity
                        key={recipe.id}
                        activeOpacity={0.85}
                        style={styles.recipeCard}
                        onPress={() => openRecipeModal(recipe)}
                      >
                        <View style={styles.recipeCardHero}>
                          <Image
                            source={{ uri: recipe.imageUrl }}
                            style={styles.recipeImage}
                            resizeMode="cover"
                          />
                          <View style={styles.timeTag}>
                            <ClockIcon size={12} color={theme.colors.blackContour} />
                            <Text style={styles.timeTagText}>{recipe.time}</Text>
                          </View>
                          <View style={styles.ratingTag}>
                            <StarIcon size={12} color={theme.colors.blackContour} />
                            <Text style={styles.ratingTagText}>{recipe.rating}</Text>
                          </View>
                        </View>

                        <View style={styles.recipeCardBody}>
                          <Text style={styles.recipeCategory}>{recipe.category}</Text>

                          <Text style={styles.recipeTitle} numberOfLines={2}>
                            {recipe.title}
                          </Text>

                          <View style={styles.recipeTagsRow}>
                            {recipe.tags.slice(0, 3).map((tag, idx) => (
                              <View key={idx} style={styles.recipeTagBadge}>
                                <Text style={styles.recipeTagBadgeText}>{tag}</Text>
                              </View>
                            ))}
                          </View>

                          <View style={styles.recipeCardFooter}>
                            <Text style={styles.recipeDifficulty}>{recipe.difficulty}</Text>
                            <View style={styles.startCookingBtn}>
                              <Text style={styles.startCookingBtnText}>Cozinhar</Text>
                              <ArrowRightIcon size={12} color={theme.colors.blackContour} />
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

            </View>
          )}

          {/* --- CONTEÚDO TAB: GELADEIRA IA --- */}
          {activeTab === 'aiFridge' && (
            <View style={styles.tabContainerBox}>
              <View style={styles.tabTitleRow}>
                <SparklesIcon size={24} color={theme.colors.secondary} />
                <Text style={styles.tabHeadingTitle}>Geladeira Inteligente IA</Text>
              </View>
              <Text style={styles.tabHeadingSubtitle}>
                Insira os ingredientes disponíveis na sua casa e a IA do Tempera gera uma receita sob medida!
              </Text>

              <View style={styles.ingredientChipsRow}>
                {userIngredients.map((item) => (
                  <View key={item} style={styles.ingredientChipItem}>
                    <CheckIcon size={12} color="#16A34A" />
                    <Text style={styles.ingredientChipText}>{item}</Text>
                    <TouchableOpacity onPress={() => handleRemoveFridgeIngredient(item)}>
                      <CloseIcon size={12} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.addIngredientInputRow}>
                <TextInput
                  style={styles.addIngredientInput}
                  placeholder="Digitar ingrediente (ex: Espinafre, Alho)..."
                  placeholderTextColor={theme.colors.textSecondary}
                  value={fridgeInput}
                  onChangeText={setFridgeInput}
                />
                <TouchableOpacity onPress={handleAddFridgeIngredient} style={styles.addIngredientBtn}>
                  <Text style={styles.addIngredientBtnText}>+ Add</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleGenerateAiRecipe}
                disabled={isGeneratingAi || userIngredients.length === 0}
                style={[styles.generateAiBtn, (isGeneratingAi || userIngredients.length === 0) && { opacity: 0.5 }]}
              >
                <SparklesIcon size={18} color={theme.colors.whiteChef} />
                <Text style={styles.generateAiBtnText}>
                  {isGeneratingAi ? 'Gerando Receita com IA...' : 'Gerar Receita com IA Inteligente'}
                </Text>
                <ArrowRightIcon size={16} color={theme.colors.whiteChef} />
              </TouchableOpacity>
            </View>
          )}

          {/* --- CONTEÚDO TAB: HANDS-FREE --- */}
          {activeTab === 'handsFree' && (
            <View style={styles.tabContainerBox}>
              <View style={styles.tabTitleRow}>
                <HandGestureIcon size={24} color="#0284C7" />
                <Text style={styles.tabHeadingTitle}>Controle Hands-Free (Gestos & Voz)</Text>
              </View>
              <Text style={styles.tabHeadingSubtitle}>
                Prepare pratos sem engordurar o seu celular usando visão de câmera MediaPipe e reconhecimento de voz!
              </Text>

              <View style={styles.handsFreeGuideCard}>
                <View style={styles.guideCardTitleRow}>
                  <CameraIcon size={18} color="#0284C7" />
                  <Text style={styles.guideCardTitle}>Comandos de Gestos com a Mão:</Text>
                </View>
                <Text style={styles.guideCardItem}>• Acenar para a Direita: Avança para o próximo passo</Text>
                <Text style={styles.guideCardItem}>• Acenar para a Esquerda: Retorna ao passo anterior</Text>
                <Text style={styles.guideCardItem}>• Palma Aberta Parada: Pausa o tempo do cronômetro</Text>
              </View>

              <View style={styles.handsFreeGuideCardYellow}>
                <View style={styles.guideCardTitleRow}>
                  <MicrophoneIcon size={18} color={theme.colors.blackContour} />
                  <Text style={styles.guideCardTitle}>Comandos por Voz:</Text>
                </View>
                <Text style={styles.guideCardItem}>• &quot;Próximo passo&quot;: Lê a próxima instrução</Text>
                <Text style={styles.guideCardItem}>• &quot;Repetir ingredientes&quot;: Lê a lista em áudio</Text>
                <Text style={styles.guideCardItem}>• &quot;Temporizador de 5 minutos&quot;: Liga o timer</Text>
              </View>
            </View>
          )}

          {/* --- CONTEÚDO TAB: PERFIL --- */}
          {activeTab === 'profile' && (
            <View style={styles.tabContainerBox}>
              <View style={styles.profileHeaderRow}>
                <View style={styles.profileBigAvatar}>
                  <Text style={styles.profileBigAvatarText}>TP</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileNameText}>Chef Tempera</Text>
                  <View style={styles.profileLevelBadge}>
                    <TrophyIcon size={12} color="#16A34A" />
                    <Text style={styles.profileLevelBadgeText}>Nível 3: Mestre Culinário</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.profileSectionTitle}>Restrições Alimentares Salvas:</Text>
              <View style={styles.profileTagsRow}>
                <View style={styles.profileTagBadge}>
                  <MilkIcon size={14} color={theme.colors.blackContour} />
                  <Text style={styles.profileTagText}>Zero Lactose</Text>
                </View>
                <View style={styles.profileTagBadge}>
                  <WheatIcon size={14} color={theme.colors.blackContour} />
                  <Text style={styles.profileTagText}>Sem Glúten</Text>
                </View>
                <View style={styles.profileTagBadge}>
                  <FlameIcon size={14} color={theme.colors.secondary} />
                  <Text style={styles.profileTagText}>Anti-inflamatório</Text>
                </View>
              </View>

              <Text style={styles.profileSectionTitle}>Estatísticas da Cozinha:</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>14</Text>
                  <Text style={styles.statLabel}>Pratos Cozinhados</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>28h</Text>
                  <Text style={styles.statLabel}>Cozinha Sem Sujeira</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>4.9</Text>
                  <Text style={styles.statLabel}>Nota Média</Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  if (onNavigateToLogin) onNavigateToLogin();
                }}
                style={styles.logoutBtn}
              >
                <LogOutIcon size={16} color="#DC2626" />
                <Text style={styles.logoutBtnText}>Sair da Conta / Desconectar</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* NAVBAR INFERIOR ANIMADA */}
      <BottomTabBar activeTab={activeTab} onTabChange={handleTabChangeWithAnimation} />

      {/* MODAL DE RECEITAS */}
      {selectedRecipe && (
        <Modal
          visible={!!selectedRecipe}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setSelectedRecipe(null)}
        >
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setSelectedRecipe(null)}
                style={styles.modalCloseBtn}
              >
                <CloseIcon size={16} color={theme.colors.blackContour} />
                <Text style={styles.modalCloseBtnText}>Voltar</Text>
              </TouchableOpacity>
              <Text style={styles.modalHeaderTitle} numberOfLines={1}>
                {selectedRecipe.title}
              </Text>
            </View>

            <ScrollView contentContainerStyle={styles.modalScrollContent}>
              <View style={styles.modalImageContainer}>
                <Image
                  source={{ uri: selectedRecipe.imageUrl }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
                <View style={styles.modalImageOverlay}>
                  <Text style={styles.modalImageCategory}>{selectedRecipe.category}</Text>
                  <Text style={styles.modalImageTime}>{selectedRecipe.time} • {selectedRecipe.calories}</Text>
                </View>
              </View>

              <View style={styles.handsFreeModalBadge}>
                <HandGestureIcon size={20} color="#0284C7" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.handsFreeModalBadgeTitle}>
                    Suporte a Controle por Voz & Gestos
                  </Text>
                  <Text style={styles.handsFreeModalBadgeSubtitle}>
                    Acene com a mão diante da câmera ou diga &quot;Próximo Passo&quot; sem tocar na tela.
                  </Text>
                </View>
              </View>

              {isCookingStepMode ? (
                <View style={styles.cookingStepBox}>
                  <View style={styles.cookingStepHeaderRow}>
                    <Text style={styles.cookingStepBadgeText}>
                      Passo {activeStepIndex + 1} de {selectedRecipe.steps.length}
                    </Text>
                    <TouchableOpacity onPress={() => setIsCookingStepMode(false)}>
                      <Text style={styles.exitCookingText}>Sair do Modo Cozinha</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.cookingStepTitle}>
                    {selectedRecipe.steps[activeStepIndex]?.title}
                  </Text>
                  <Text style={styles.cookingStepDescription}>
                    {selectedRecipe.steps[activeStepIndex]?.description}
                  </Text>

                  {selectedRecipe.steps[activeStepIndex]?.tip && (
                    <View style={styles.tipBox}>
                      <Text style={styles.tipText}>
                        Dica: {selectedRecipe.steps[activeStepIndex]?.tip}
                      </Text>
                    </View>
                  )}

                  <View style={styles.stepControlsRow}>
                    <TouchableOpacity
                      disabled={activeStepIndex === 0}
                      onPress={() => setActiveStepIndex(activeStepIndex - 1)}
                      style={[styles.stepNavBtn, activeStepIndex === 0 && { opacity: 0.4 }]}
                    >
                      <Text style={styles.stepNavBtnText}>← Anterior</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={activeStepIndex === selectedRecipe.steps.length - 1}
                      onPress={() => setActiveStepIndex(activeStepIndex + 1)}
                      style={[styles.stepNavBtnNext, activeStepIndex === selectedRecipe.steps.length - 1 && { opacity: 0.4 }]}
                    >
                      <Text style={styles.stepNavBtnNextText}>Próximo Passo →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Sobre a Receita</Text>
                    <Text style={styles.modalDescriptionText}>{selectedRecipe.description}</Text>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>
                      Ingredientes ({selectedRecipe.ingredients.length} itens)
                    </Text>
                    {selectedRecipe.ingredients.map((ing, idx) => (
                      <View key={idx} style={styles.ingredientRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <CheckIcon size={12} color="#16A34A" />
                          <Text style={styles.ingredientItemText}>{ing.item}</Text>
                        </View>
                        <Text style={styles.ingredientAmountText}>{ing.amount}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>
                      Passos de Preparo ({selectedRecipe.steps.length} etapas)
                    </Text>
                    {selectedRecipe.steps.map((step) => (
                      <View key={step.stepNumber} style={styles.stepPreviewRow}>
                        <View style={styles.stepNumberBadge}>
                          <Text style={styles.stepNumberText}>{step.stepNumber}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.stepTitleText}>{step.title}</Text>
                          <Text style={styles.stepDescText}>{step.description}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Informações Nutricionais</Text>
                    <View style={styles.nutritionGrid}>
                      <View style={styles.nutritionCard}>
                        <Text style={styles.nutritionLabel}>Carboidratos</Text>
                        <Text style={styles.nutritionValue}>{selectedRecipe.nutrition.carbs}</Text>
                      </View>
                      <View style={styles.nutritionCard}>
                        <Text style={styles.nutritionLabel}>Proteínas</Text>
                        <Text style={styles.nutritionValue}>{selectedRecipe.nutrition.protein}</Text>
                      </View>
                      <View style={styles.nutritionCard}>
                        <Text style={styles.nutritionLabel}>Gorduras</Text>
                        <Text style={styles.nutritionValue}>{selectedRecipe.nutrition.fat}</Text>
                      </View>
                      <View style={styles.nutritionCard}>
                        <Text style={styles.nutritionLabel}>Fibras</Text>
                        <Text style={styles.nutritionValue}>{selectedRecipe.nutrition.fiber}</Text>
                      </View>
                    </View>
                  </View>
                </>
              )}

              {!isCookingStepMode && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.startHandsFreeCookingBtn}
                  onPress={() => {
                    setIsCookingStepMode(true);
                    setActiveStepIndex(0);
                  }}
                >
                  <HandGestureIcon size={20} color={theme.colors.whiteChef} />
                  <Text style={styles.startHandsFreeCookingBtnText}>
                    Iniciar Modo Cozinha Hands-Free
                  </Text>
                  <ArrowRightIcon size={18} color={theme.colors.whiteChef} />
                </TouchableOpacity>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
};

const ANDROID_STATUS_BAR = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 30) : 0;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === 'android' ? ANDROID_STATUS_BAR + 6 : 0,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },

  /* HEADER */
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.xs,
  },
  greetingCol: {
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greetingTitle: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  profileCalibratedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
    marginRight: 6,
  },
  profileCalibratedText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  createAccountBtnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  createAccountBtnText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  userAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  /* TAB BOX CONTAINER */
  tabContainerBox: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  tabTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  tabHeadingTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  tabHeadingSubtitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
    lineHeight: 18,
  },

  /* BUSCA IFOOD ESTILIZADA MOBILE */
  recentSearchChip: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  recentSearchText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  clearAllBtnMobile: {
    backgroundColor: '#F57820',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignSelf: 'flex-end',
    marginBottom: 6,
  },
  clearAllBtnTextMobile: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
  },

  /* PÁGINA DE CATEGORIA MOBILE */
  backCategoryBtn: {
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: 'flex-start',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  backCategoryBtnText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  categoryHeroBannerMobile: {
    height: 150,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: theme.spacing.md,
  },
  categoryHeroBgImageMobile: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  categoryHeroOverlayMobile: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  categoryHeroBadgeTagMobile: {
    fontSize: 9,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    backgroundColor: theme.colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
    marginBottom: 4,
  },
  categoryHeroTitleMobile: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
    marginBottom: 2,
  },
  categoryHeroDescMobile: {
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    color: '#E2E8F0',
  },

  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  categoryCard: {
    width: '48%',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    height: 135,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    padding: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  categoryCardBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  categoryCardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  categoryBadgeText: {
    fontSize: 9,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    backgroundColor: theme.colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
  },
  categoryTitleText: {
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
    marginTop: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  ingredientChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: theme.spacing.md,
  },
  ingredientChipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ingredientChipText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  addIngredientInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  addIngredientInput: {
    flex: 1,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.blackContour,
  },
  addIngredientBtn: {
    backgroundColor: theme.colors.blackContour,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: theme.borderRadius.md,
  },
  addIngredientBtnText: {
    color: theme.colors.whiteChef,
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
  },
  generateAiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.secondary,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
  },
  generateAiBtnText: {
    color: theme.colors.whiteChef,
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
  },

  /* HANDS FREE GUIDE */
  handsFreeGuideCard: {
    backgroundColor: '#E0F2FE',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  handsFreeGuideCardYellow: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  guideCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  guideCardTitle: {
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  guideCardItem: {
    fontSize: 12,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.blackContour,
    marginBottom: 4,
  },

  /* PROFILE VIEW */
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  profileBigAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBigAvatarText: {
    fontSize: 20,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  profileNameText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  profileLevelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  profileLevelBadgeText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  profileSectionTitle: {
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 6,
    marginTop: 6,
  },
  profileTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: theme.spacing.md,
  },
  profileTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  profileTagText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.sm,
    padding: 8,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 14,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.secondary,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 12,
    marginTop: theme.spacing.sm,
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
    color: '#DC2626',
  },

  /* SEARCH BAR */
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    paddingHorizontal: theme.spacing.md,
    height: 50,
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  clearSearchBtn: {
    padding: 4,
  },

  /* FILTROS SCROLL */
  filtersScrollContainer: {
    paddingBottom: theme.spacing.md,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
  },
  filterChipUnselected: {
    backgroundColor: theme.colors.whiteChef,
  },
  filterChipSelected: {
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  filterChipText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
  },
  filterChipTextUnselected: {
    color: theme.colors.blackContour,
  },
  filterChipTextSelected: {
    color: theme.colors.blackContour,
  },

  /* HERO DESTAQUE */
  featuredHeroCard: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  featuredImageWrapper: {
    height: 180,
    width: '100%',
    position: 'relative',
  },
  featuredImage: {
    width: '100%',
    height: '100%',
  },
  featuredBadgeTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  featuredBadgeTopText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
  },
  featuredTimeOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  overlayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  featuredTimeOverlayText: {
    color: theme.colors.whiteChef,
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
  },
  featuredBody: {
    padding: theme.spacing.md,
  },
  featuredCategory: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  featuredTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 4,
  },
  featuredDescription: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    lineHeight: 18,
  },
  featuredFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.xs,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  featuredAuthorText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  startCookingBtnFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
  },
  startCookingBtnFeaturedText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  /* HANDS FREE BANNER */
  handsFreeBannerCard: {
    backgroundColor: '#E0F2FE',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  handsFreeBadge: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  handsFreeBadgeText: {
    fontSize: 9,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
  },
  iconsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 2,
  },
  bannerSubtitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.blackContour,
    lineHeight: 16,
  },

  /* SELEÇÃO E LISTA DE RECEITAS */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  sectionCountBadge: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
  },

  recipesGridContainer: {
    gap: theme.spacing.md,
  },
  recipeCard: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  recipeCardHero: {
    height: 140,
    position: 'relative',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.blackContour,
    backgroundColor: '#0C0A09',
  },
  recipeImage: {
    width: '100%',
    height: '100%',
  },
  timeTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.whiteChef,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  timeTagText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  ratingTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  ratingTagText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  recipeCardBody: {
    padding: theme.spacing.md,
  },
  recipeCategory: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  recipeTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
    lineHeight: 20,
  },
  recipeTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: theme.spacing.sm,
  },
  recipeTagBadge: {
    backgroundColor: '#FFF9F2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
  },
  recipeTagBadgeText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },

  recipeCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.xs,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  recipeDifficulty: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  startCookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
  },
  startCookingBtnText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  /* MODAL MODES */
  modalSafeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.whiteChef,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.blackContour,
  },
  modalCloseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    marginRight: 10,
  },
  modalCloseBtnText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  modalHeaderTitle: {
    flex: 1,
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  modalScrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },

  modalImageContainer: {
    height: 200,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    position: 'relative',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    padding: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalImageCategory: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
  },
  modalImageTime: {
    color: theme.colors.whiteChef,
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
  },

  handsFreeModalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#E0F2FE',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  handsFreeModalBadgeTitle: {
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 2,
  },
  handsFreeModalBadgeSubtitle: {
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.blackContour,
  },

  modalSection: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  modalSectionTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.sm,
  },
  modalDescriptionText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },

  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  ingredientItemText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  ingredientAmountText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.secondary,
  },

  stepPreviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 10,
  },
  stepNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
  },
  stepTitleText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  stepDescText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },

  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  nutritionCard: {
    flex: 1,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.sm,
    padding: 6,
    alignItems: 'center',
  },
  nutritionLabel: {
    fontSize: 8,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  nutritionValue: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginTop: 2,
  },

  startHandsFreeCookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.secondary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginTop: theme.spacing.xs,
  },
  startHandsFreeCookingBtnText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
  },

  /* MODO PASSO A PASSO NO MODAL */
  cookingStepBox: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cookingStepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  cookingStepBadgeText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  exitCookingText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
    textDecorationLine: 'underline',
  },
  cookingStepTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 6,
  },
  cookingStepDescription: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.blackContour,
    lineHeight: 18,
    marginBottom: 10,
  },
  tipBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.sm,
    padding: 8,
    marginBottom: 10,
  },
  tipText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  stepControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  stepNavBtn: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  stepNavBtnText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  stepNavBtnNext: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
  },
  stepNavBtnNextText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default HomeScreen;
