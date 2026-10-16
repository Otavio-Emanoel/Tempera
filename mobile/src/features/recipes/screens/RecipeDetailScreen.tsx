import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import { getFriendlyErrorMessage } from '../../../utils/friendlyError';
import {
  ClockIcon,
  FlameIcon,
  ChefHatIcon,
  StarIcon,
  HandGestureIcon,
  ArrowRightIcon,
  CloseIcon,
  CheckIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { Recipe, Review, ReviewsSummary } from '../../../types/api';
import { RecipeReviewModal } from '../../reviews/components/RecipeReviewModal';
import { RecipeReviewsSection } from '../../reviews/components/RecipeReviewsSection';
import { formatDifficulty } from '../../../utils/formatters';
import { useAuth } from '../../../contexts/AuthContext';

interface RecipeDetailScreenProps {
  route: { params: { recipeId: string } };
  navigation: any;
}

export const RecipeDetailScreen: React.FC<RecipeDetailScreenProps> = ({ route, navigation }) => {
  const recipeId = route?.params?.recipeId || '1';
  const { isGuest, isAuthenticated, navigateToAuth } = useAuth();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ingredients' | 'nutrition'>('ingredients');
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewsSummary, setReviewsSummary] = useState<ReviewsSummary | null>(null);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    buttonText?: string;
    variant?: 'angry' | 'success' | 'info';
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onClose?: () => void;
  }>({
    visible: false,
    message: '',
  });

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, visible: false }));
  };

  const handleOpenReviewModal = () => {
    if (isGuest || !isAuthenticated) {
      setAlertConfig({
        visible: true,
        title: 'Faça Login para Avaliar',
        message:
          'Você precisa estar conectado à sua conta para avaliar e deixar suas dicas nesta receita.',
        buttonText: 'Fazer Login',
        variant: 'info',
        secondaryButtonText: 'Agora Não',
        onSecondaryPress: closeAlert,
        onClose: () => {
          closeAlert();
          navigateToAuth('Login');
        },
      });
      return;
    }
    setShowReviewModal(true);
  };

  const loadReviews = async () => {
    try {
      setLoadingReviews(true);
      const summary = await api.reviews.getSummary(recipeId);
      setReviewsSummary(summary);
    } catch {
      // Silencioso
    } finally {
      setLoadingReviews(false);
    }

    if (isAuthenticated && !isGuest) {
      try {
        const mine = await api.reviews.getMyReview(recipeId);
        setMyReview(mine);
      } catch {
        // Silencioso
      }
    } else {
      setMyReview(null);
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await api.recipes.getById(recipeId);
        setRecipe(data);
      } catch (err: any) {
        const friendly = getFriendlyErrorMessage(err, 'carregar-receita');
        setAlertConfig({
          visible: true,
          title: friendly.title,
          message: friendly.message,
          buttonText: friendly.buttonText,
          variant: 'angry',
          onClose: () => {
            closeAlert();
            handleBack();
          },
        });
      } finally {
        setLoading(false);
      }
    };

    load();
    loadReviews();
  }, [recipeId, isAuthenticated, isGuest]);

  const toggleIngredientCheck = (idx: number) => {
    setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'FeedTab' });
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Carregando receita...</Text>
      </SafeAreaView>
    );
  }

  if (!recipe) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <Text style={styles.notFoundText}>Receita não encontrada.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Text style={styles.backBtnText}>Voltar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Barra Superior */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.circleBtn} onPress={handleBack} activeOpacity={0.7}>
          <CloseIcon size={18} color="#0C0A09" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {recipe.title}
        </Text>
        <TouchableOpacity
          style={[styles.circleBtn, myReview && styles.circleBtnRated]}
          onPress={handleOpenReviewModal}
          activeOpacity={0.7}
        >
          <StarIcon size={18} color={myReview ? '#F57820' : '#0C0A09'} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Imagem do Prato com Badges */}
        <View style={styles.imageCard}>
          {recipe.imageUrl ? (
            <Image source={{ uri: recipe.imageUrl }} style={styles.recipeHeroImage} />
          ) : (
            <View style={[styles.recipeHeroImage, styles.imagePlaceholder]}>
              <ChefHatIcon size={48} color="#0C0A09" />
            </View>
          )}

          <View style={styles.heroOverlayBadges}>
            <View style={styles.heroBadge}>
              <ClockIcon size={14} color="#0C0A09" />
              <Text style={styles.heroBadgeText}>{recipe.estimatedTimeMinutes} min</Text>
            </View>
            <View style={styles.heroBadge}>
              <FlameIcon size={14} color="#0C0A09" />
              <Text style={styles.heroBadgeText}>{recipe.nutrition?.calories || '350 kcal'}</Text>
            </View>
            <View style={[styles.heroBadge, { backgroundColor: '#FED74C' }]}>
              <ChefHatIcon size={14} color="#0C0A09" />
              <Text style={styles.heroBadgeText}>{formatDifficulty(recipe.difficultyLevel)}</Text>
            </View>
          </View>
        </View>

        {/* Título & Descrição */}
        <View style={styles.detailsCard}>
          <Text style={styles.recipeTitle}>{recipe.title}</Text>
          <Text style={styles.recipeDesc}>{recipe.description}</Text>

          {/* Tags de Inclusão e Alérgenos */}
          <View style={styles.tagsRow}>
            {recipe.tags?.map((tag, i) => (
              <View key={i} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{tag}</Text>
              </View>
            ))}
          </View>

          {/* Botão de Ação CTA: Modo Cozinha Hands-Free */}
          <TouchableOpacity
            style={styles.ctaHandsFreeBtn}
            onPress={() => navigation.navigate('CookingMode', { recipeId: recipe.id, recipe })}
            activeOpacity={0.8}
          >
            <View style={styles.ctaIconBox}>
              <HandGestureIcon size={24} color="#0C0A09" />
            </View>
            <View style={styles.ctaTextBox}>
              <Text style={styles.ctaTitle}>Iniciar Modo Cozinha</Text>
              <Text style={styles.ctaSub}>Comandos por Voz e Gestos Hands-Free</Text>
            </View>
            <ArrowRightIcon size={20} color="#0C0A09" />
          </TouchableOpacity>
        </View>

        {/* Abas: Ingredientes vs Nutrição */}
        <View style={styles.tabsCard}>
          <View style={styles.tabsSwitch}>
            <TouchableOpacity
              style={[styles.tabSwitchBtn, activeTab === 'ingredients' && styles.tabSwitchBtnActive]}
              onPress={() => setActiveTab('ingredients')}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabSwitchText, activeTab === 'ingredients' && styles.tabSwitchTextActive]}>
                Ingredientes ({recipe.ingredients?.length || 0})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabSwitchBtn, activeTab === 'nutrition' && styles.tabSwitchBtnActive]}
              onPress={() => setActiveTab('nutrition')}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabSwitchText, activeTab === 'nutrition' && styles.tabSwitchTextActive]}>
                Tabela Nutricional
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'ingredients' ? (
            <View style={styles.ingredientsList}>
              <Text style={styles.checklistTip}>Dica: Marque os itens que você já tem na cozinha:</Text>
              {recipe.ingredients?.map((ing, idx) => {
                const isChecked = !!checkedIngredients[idx];
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.ingItem, isChecked && styles.ingItemChecked]}
                    onPress={() => toggleIngredientCheck(idx)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                      {isChecked && <CheckIcon size={12} color="#0C0A09" />}
                    </View>
                    <Text style={[styles.ingName, isChecked && styles.ingNameChecked]}>{ing.name}</Text>
                    <Text style={styles.ingQty}>{ing.quantity}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.nutritionGrid}>
              <View style={styles.nutriCard}>
                <Text style={styles.nutriValue}>{recipe.nutrition?.calories || '350 kcal'}</Text>
                <Text style={styles.nutriLabel}>Calorias</Text>
              </View>
              <View style={styles.nutriCard}>
                <Text style={styles.nutriValue}>{recipe.nutrition?.carbs || '24g'}</Text>
                <Text style={styles.nutriLabel}>Carboidratos</Text>
              </View>
              <View style={styles.nutriCard}>
                <Text style={styles.nutriValue}>{recipe.nutrition?.protein || '32g'}</Text>
                <Text style={styles.nutriLabel}>Proteínas</Text>
              </View>
              <View style={styles.nutriCard}>
                <Text style={styles.nutriValue}>{recipe.nutrition?.fiber || '5g'}</Text>
                <Text style={styles.nutriLabel}>Fibras</Text>
              </View>
            </View>
          )}
        </View>

        {/* Resumo de Passos */}
        <View style={styles.stepsPreviewCard}>
          <Text style={styles.stepsPreviewTitle}>Passos do Preparo ({recipe.steps?.length || 0})</Text>
          {recipe.steps?.map((step, index) => (
            <View key={index} style={styles.stepRow}>
              <View style={styles.stepIndexCircle}>
                <Text style={styles.stepIndexText}>{step.order || index + 1}</Text>
              </View>
              <Text style={styles.stepInstruction}>{step.instruction}</Text>
            </View>
          ))}
        </View>

        {/* Seção Completa de Avaliações da Comunidade */}
        <RecipeReviewsSection
          summary={reviewsSummary}
          myReview={myReview}
          loading={loadingReviews}
          onOpenReviewModal={handleOpenReviewModal}
        />
      </ScrollView>

      {/* Modal de Avaliação */}
      <RecipeReviewModal
        visible={showReviewModal}
        recipeId={recipe.id}
        recipeTitle={recipe.title}
        initialReview={myReview}
        onClose={() => setShowReviewModal(false)}
        onSuccess={(updatedReview) => {
          if (updatedReview) {
            setMyReview(updatedReview);
          }
          loadReviews();
        }}
      />

      {/* Alerta Customizado Neo-Brutalist da Tela */}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttonText={alertConfig.buttonText}
        variant={alertConfig.variant}
        onClose={alertConfig.onClose || closeAlert}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#787878',
  },
  notFoundText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0C0A09',
    marginBottom: 16,
  },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
  },
  backBtnText: {
    fontWeight: '800',
    color: '#0C0A09',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnRated: {
    backgroundColor: '#FEF08A',
    borderColor: '#D97706',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  imageCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  recipeHeroImage: {
    width: '100%',
    height: 220,
  },
  imagePlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlayBadges: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    gap: 8,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  recipeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 6,
  },
  recipeDesc: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 19,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  tagChip: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0C0A09',
  },
  ctaHandsFreeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 12,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  ctaIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  ctaTextBox: {
    flex: 1,
  },
  ctaTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  ctaSub: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '600',
  },
  tabsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  tabsSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
    padding: 3,
    marginBottom: 14,
  },
  tabSwitchBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabSwitchBtnActive: {
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  tabSwitchText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  tabSwitchTextActive: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  checklistTip: {
    fontSize: 11,
    color: '#787878',
    fontWeight: '600',
    marginBottom: 8,
  },
  ingredientsList: {
    gap: 8,
  },
  ingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#FAFAF9',
  },
  ingItemChecked: {
    backgroundColor: '#F3F4F6',
    opacity: 0.6,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: '#22C55E',
  },
  ingName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#0C0A09',
  },
  ingNameChecked: {
    textDecorationLine: 'line-through',
    color: '#9CA3AF',
  },
  ingQty: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nutriCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FAFAF9',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  nutriValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F57820',
  },
  nutriLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#787878',
    marginTop: 2,
  },
  stepsPreviewCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 12,
  },
  stepsPreviewTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepIndexCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepIndexText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  stepInstruction: {
    flex: 1,
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
});
