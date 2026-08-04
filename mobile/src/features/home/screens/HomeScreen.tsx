import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import {
  CameraIcon,
  MicrophoneIcon,
  LeafIcon,
  WheatIcon,
  MilkIcon,
  AntiInflammatoryStickerIcon,
  CheckIcon,
} from '../../../components/common/VectorIcons';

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
}

const FEATURED_RECIPES: RecipeItem[] = [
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
  },
  {
    id: '2',
    title: 'Moqueca Vegana de Banana da Terra & Palmito',
    category: 'Jantar Especial',
    time: '30 min',
    difficulty: 'Intermediário',
    calories: '320 kcal',
    tags: ['Vegano', 'Anti-inflamatório'],
    backgroundColor: '#DCFCE7',
    emoji: '🥘',
  },
  {
    id: '3',
    title: 'Smoothie Bowl Antioxidante de Frutas Vermelhas',
    category: 'Café da Manhã',
    time: '10 min',
    difficulty: 'Fácil',
    calories: '210 kcal',
    tags: ['Dieta MIND', 'Rápido'],
    backgroundColor: '#FCE7F3',
    emoji: '🫐',
  },
  {
    id: '4',
    title: 'Risoto Cremoso de Cogumelos & Cúrcuma',
    category: 'Jantar Gourmet',
    time: '35 min',
    difficulty: 'Intermediário',
    calories: '410 kcal',
    tags: ['Baixo FODMAP', 'Sem Glúten'],
    backgroundColor: '#E0F2FE',
    emoji: '🍄',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  isGuest = true,
  userPreferences,
  onNavigateToRegister,
  onNavigateToLogin,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Todas');

  const filterOptions = ['Todas', 'Rápidas ⚡', 'Sem Glúten 🌾', 'Zero Lactose 🥛', 'Veganas 🌱', 'Anti-inflamatórias 🔥'];

  const filteredRecipes = FEATURED_RECIPES.filter((recipe) => {
    if (searchQuery.trim() === '') return true;
    return recipe.title.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" backgroundColor={theme.colors.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* CABEÇALHO DA TELA INICIAL */}
        <View style={styles.headerContainer}>
          <View style={styles.greetingCol}>
            <Text style={styles.greetingTitle}>Olá, Chef! 👨‍🍳</Text>
            <View style={styles.profileCalibratedBadge}>
              <View style={styles.greenPulseDot} />
              <Text style={styles.profileCalibratedText}>
                {userPreferences ? 'Perfil 100% Calibrado' : 'Feed Adaptativo'}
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

        {/* BARRA DE PESQUISA */}
        <View style={styles.searchBarContainer}>
          <Text style={styles.searchIconText}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar receitas, ingredientes..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* FILTROS DE CATEGORIA */}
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

        {/* BANNER DE COZINHA SEM AS MÃOS 🖐️🎙️ */}
        <View style={styles.handsFreeBannerCard}>
          <View style={styles.bannerHeaderRow}>
            <View style={styles.handsFreeBadge}>
              <Text style={styles.handsFreeBadgeText}>RECURSO ATIVO 🚀</Text>
            </View>
            <View style={styles.iconsRow}>
              <View style={styles.miniIconCircle}>
                <CameraIcon size={16} color={theme.colors.blackContour} />
              </View>
              <View style={styles.miniIconCircle}>
                <MicrophoneIcon size={16} color={theme.colors.blackContour} />
              </View>
            </View>
          </View>
          <Text style={styles.bannerTitle}>Modo Cozinha Sem As Mãos</Text>
          <Text style={styles.bannerSubtitle}>
            Troque os passos das receitas acenando com a mão ou por comandos de voz sem engordurar a tela!
          </Text>
        </View>

        {/* TÍTULO DA SEÇÃO DE RECEITAS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recomendadas para Você</Text>
          <Text style={styles.sectionCountBadge}>{filteredRecipes.length} pratos</Text>
        </View>

        {/* LISTA DE CARDS DE RECEITA */}
        <View style={styles.recipesGridContainer}>
          {filteredRecipes.map((recipe) => (
            <TouchableOpacity
              key={recipe.id}
              activeOpacity={0.9}
              style={styles.recipeCard}
            >
              {/* TOPO DO CARD COM EMOJI DE PRATO */}
              <View style={[styles.recipeCardHero, { backgroundColor: recipe.backgroundColor }]}>
                <Text style={styles.recipeEmoji}>{recipe.emoji}</Text>
                <View style={styles.timeTag}>
                  <Text style={styles.timeTagText}>⏱️ {recipe.time}</Text>
                </View>
              </View>

              {/* CONTEÚDO DO CARD */}
              <View style={styles.recipeCardBody}>
                <Text style={styles.recipeCategory}>{recipe.category}</Text>
                <Text style={styles.recipeTitle}>{recipe.title}</Text>

                {/* TAGS DE DIETA & SAÚDE */}
                <View style={styles.recipeTagsRow}>
                  {recipe.tags.map((tag, idx) => (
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
    </SafeAreaView>
  );
};

const ANDROID_STATUS_BAR = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 30) : 0;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === 'android' ? ANDROID_STATUS_BAR + 10 : 0,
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
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
    marginRight: 5,
  },
  profileCalibratedText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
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
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.blackContour,
  },
  recipeEmoji: {
    fontSize: 48,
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

  recipeCardBody: {
    padding: theme.spacing.md,
  },
  recipeCategory: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.textSecondary,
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
    backgroundColor: '#F1F5F9',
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
});

export default HomeScreen;
