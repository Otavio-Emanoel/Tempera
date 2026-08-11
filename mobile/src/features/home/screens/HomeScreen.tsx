import React, { useState } from 'react';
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
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import {
  CameraIcon,
  MicrophoneIcon,
} from '../../../components/common/VectorIcons';
import { MOCK_RECIPES, RecipeItem } from '../../../data/mockRecipes';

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

export const HomeScreen: React.FC<HomeScreenProps> = ({
  isGuest = true,
  onNavigateToRegister,
  onNavigateToLogin,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Todas');
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isCookingStepMode, setIsCookingStepMode] = useState(false);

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
    // Filtro por texto de busca
    const matchesSearch =
      searchQuery.trim() === '' ||
      recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients.some((i) => i.item.toLowerCase().includes(searchQuery.toLowerCase()));

    // Filtro por tag / filtro selecionado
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
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. CABEÇALHO DA TELA INICIAL (SEM "PERFIL 100% CALIBRADO") */}
        <View style={styles.headerContainer}>
          <View style={styles.greetingCol}>
            <Text style={styles.greetingTitle}>Olá, Chef! 👨‍🍳</Text>
            <View style={styles.profileCalibratedBadge}>
              <View style={styles.greenPulseDot} />
              <Text style={styles.profileCalibratedText}>
                {isGuest ? 'Modo Visitante • Culinária Adaptativa' : 'Sua Cozinha Assistida'}
              </Text>
            </View>
          </View>

          {/* SE FOR VISITANTE, MOSTRA BOTÃO DE CRIAR CONTA */}
          {isGuest ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.createAccountBtnHeader}
              onPress={onNavigateToRegister}
            >
              <Text style={styles.createAccountBtnText}>Criar Conta 🔒</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.userAvatarCircle}>
              <Text style={styles.userAvatarText}>TP</Text>
            </View>
          )}
        </View>

        {/* 2. BARRA DE PESQUISA INTERATIVA */}
        <View style={styles.searchBarContainer}>
          <Text style={styles.searchIconText}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar receitas, ingredientes (ex: Frango, Banana)..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 3. FILTROS DE CATEGORIA SCROLL HORIZONTAL */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScrollContainer}
        >
          {filterOptions.map((filter) => {
            const isSelected = selectedFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                activeOpacity={0.8}
                onPress={() => setSelectedFilter(filter)}
                style={[
                  styles.filterChip,
                  isSelected ? styles.filterChipSelected : styles.filterChipUnselected,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isSelected ? styles.filterChipTextSelected : styles.filterChipTextUnselected,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* 4. CARD DE DESTAQUE DA SEMANA (HERO RECIPE) */}
        {!searchQuery && selectedFilter === 'Todas' && (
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
                <Text style={styles.featuredBadgeTopText}>🔥 Destaque da Semana</Text>
              </View>

              <View style={styles.featuredTimeOverlay}>
                <Text style={styles.featuredTimeOverlayText}>⏱️ {featuredRecipe.time}</Text>
                <Text style={styles.featuredTimeOverlayText}>⭐ {featuredRecipe.rating}</Text>
              </View>
            </View>

            <View style={styles.featuredBody}>
              <Text style={styles.featuredCategory}>{featuredRecipe.category}</Text>
              <Text style={styles.featuredTitle}>{featuredRecipe.title}</Text>
              <Text style={styles.featuredDescription} numberOfLines={2}>
                {featuredRecipe.description}
              </Text>

              <View style={styles.featuredFooterRow}>
                <Text style={styles.featuredAuthorText}>👨‍🍳 {featuredRecipe.author.name}</Text>
                <View style={styles.startCookingBtnFeatured}>
                  <Text style={styles.startCookingBtnFeaturedText}>Ver Prato →</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* 5. BANNER DE COZINHA SEM AS MÃOS 🖐️🎙️ (HANDS-FREE MEDIAPIPE) */}
        <View style={styles.handsFreeBannerCard}>
          <View style={styles.bannerHeaderRow}>
            <View style={styles.handsFreeBadge}>
              <Text style={styles.handsFreeBadgeText}>RECURSO HANDS-FREE 🚀</Text>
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
            Troque os passos das receitas acenando a mão diante da câmera ou por voz sem sujar a tela do celular!
          </Text>
        </View>

        {/* 6. TÍTULO DA SEÇÃO DE RECEITAS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recomendadas para Você</Text>
          <Text style={styles.sectionCountBadge}>{filteredRecipes.length} receitas</Text>
        </View>

        {/* 7. GRID / LISTA DE CARDS DE RECEITA COM IMAGENS REALISTAS */}
        <View style={styles.recipesGridContainer}>
          {filteredRecipes.map((recipe) => (
            <TouchableOpacity
              key={recipe.id}
              activeOpacity={0.9}
              style={styles.recipeCard}
              onPress={() => openRecipeModal(recipe)}
            >
              {/* TOPO DO CARD COM IMAGEM HD */}
              <View style={styles.recipeCardHero}>
                <Image
                  source={{ uri: recipe.imageUrl }}
                  style={styles.recipeImage}
                  resizeMode="cover"
                />
                <View style={styles.timeTag}>
                  <Text style={styles.timeTagText}>⏱️ {recipe.time}</Text>
                </View>
                <View style={styles.ratingTag}>
                  <Text style={styles.ratingTagText}>⭐ {recipe.rating}</Text>
                </View>
              </View>

              {/* CONTEÚDO DO CARD */}
              <View style={styles.recipeCardBody}>
                <View style={styles.recipeHeaderRow}>
                  <Text style={styles.recipeCategory}>{recipe.category}</Text>
                  <Text style={styles.recipeEmoji}>{recipe.emoji}</Text>
                </View>

                <Text style={styles.recipeTitle} numberOfLines={2}>
                  {recipe.title}
                </Text>

                {/* TAGS DE DIETA & SAÚDE */}
                <View style={styles.recipeTagsRow}>
                  {recipe.tags.slice(0, 3).map((tag, idx) => (
                    <View key={idx} style={styles.recipeTagBadge}>
                      <Text style={styles.recipeTagBadgeText}>{tag}</Text>
                    </View>
                  ))}
                </View>

                {/* FOOTER DO CARD COM DIFICULDADE E BOTÃO */}
                <View style={styles.recipeCardFooter}>
                  <Text style={styles.recipeDifficulty}>👨‍🍳 {recipe.difficulty}</Text>
                  <View style={styles.startCookingBtn}>
                    <Text style={styles.startCookingBtnText}>Cozinhar →</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* 8. MODAL DE DETALHES DE RECEITA E MODO COZINHA HANDS-FREE */}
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
                <Text style={styles.modalCloseBtnText}>← Voltar</Text>
              </TouchableOpacity>
              <Text style={styles.modalHeaderTitle} numberOfLines={1}>
                {selectedRecipe.title}
              </Text>
            </View>

            <ScrollView contentContainerStyle={styles.modalScrollContent}>
              {/* IMAGEM HEADER DO MODAL */}
              <View style={styles.modalImageContainer}>
                <Image
                  source={{ uri: selectedRecipe.imageUrl }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
                <View style={styles.modalImageOverlay}>
                  <Text style={styles.modalImageCategory}>{selectedRecipe.category}</Text>
                  <Text style={styles.modalImageTime}>⏱️ {selectedRecipe.time} • 🔥 {selectedRecipe.calories}</Text>
                </View>
              </View>

              {/* CARD HANDS-FREE STATUS NO MODAL */}
              <View style={styles.handsFreeModalBadge}>
                <Text style={styles.handsFreeModalBadgeTitle}>
                  🎙️ Suporte a Controle por Voz & Gestos 🖐️
                </Text>
                <Text style={styles.handsFreeModalBadgeSubtitle}>
                  Acene com a mão diante da câmera ou diga &quot;Próximo Passo&quot; sem tocar na tela.
                </Text>
              </View>

              {/* MODO COZINHA PASSO A PASSO ATIVO */}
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
                        💡 Dica: {selectedRecipe.steps[activeStepIndex]?.tip}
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
                      <Text style={styles.stepNavBtnNextText}>Próximo (Gesto 🖐️) →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  {/* DESCRIÇÃO DA RECEITA */}
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Sobre a Receita</Text>
                    <Text style={styles.modalDescriptionText}>{selectedRecipe.description}</Text>
                  </View>

                  {/* INGREDIENTES */}
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>
                      Ingredientes ({selectedRecipe.ingredients.length} itens)
                    </Text>
                    {selectedRecipe.ingredients.map((ing, idx) => (
                      <View key={idx} style={styles.ingredientRow}>
                        <Text style={styles.ingredientItemText}>
                          {ing.icon || '✓'} {ing.item}
                        </Text>
                        <Text style={styles.ingredientAmountText}>{ing.amount}</Text>
                      </View>
                    ))}
                  </View>

                  {/* ETAPAS DE PREPARO */}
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

                  {/* TABELA NUTRICIONAL */}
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

              {/* BOTÃO START COOKING HANDS-FREE */}
              {!isCookingStepMode && (
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.startHandsFreeCookingBtn}
                  onPress={() => {
                    setIsCookingStepMode(true);
                    setActiveStepIndex(0);
                  }}
                >
                  <Text style={styles.startHandsFreeCookingBtnText}>
                    Iniciar Modo Cozinha Hands-Free 🚀
                  </Text>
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
  searchIconText: {
    fontSize: 16,
    marginRight: theme.spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  clearSearchBtn: {
    padding: 4,
  },
  clearSearchText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#787878',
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
  featuredTimeOverlayText: {
    backgroundColor: 'rgba(0,0,0,0.75)',
    color: theme.colors.whiteChef,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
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
  recipeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  recipeCategory: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.secondary,
    textTransform: 'uppercase',
  },
  recipeEmoji: {
    fontSize: 18,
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
    backgroundColor: theme.colors.secondary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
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
