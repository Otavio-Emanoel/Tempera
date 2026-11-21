import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import {
  SearchIcon,
  ClockIcon,
  FlameIcon,
  ChefHatIcon,
  PlusIcon,
  ArrowRightIcon,
  PlayIcon,
  HeartIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { Recipe } from '../../../types/api';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestCreateRecipeModal } from '../../../components/common/GuestCreateRecipeModal';
import { formatDifficulty } from '../../../utils/formatters';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

function hasRecipeVideo(recipe: Recipe): boolean {
  return Boolean(
    recipe.videoUrl ||
      (recipe.videos && recipe.videos.length > 0) ||
      (recipe.steps ?? []).some((step) => Boolean(step.videoUrl)),
  );
}

interface FeedScreenProps {
  onNavigateToRecipe: (recipeId: string) => void;
  onNavigateToCreateRecipe: () => void;
}

const CATEGORIES = [
  { id: 'all', label: 'Tudo' },
  { id: 'zero-lactose', label: 'Zero Lactose' },
  { id: 'sem-gluten', label: 'Sem Glúten' },
  { id: 'rapida', label: 'Até 20min' },
  { id: 'proteico', label: 'Proteico' },
];

export const FeedScreen: React.FC<FeedScreenProps> = ({
  onNavigateToRecipe,
  onNavigateToCreateRecipe,
}) => {
  const { isGuest, navigateToAuth } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [forYouRecipe, setForYouRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [isGuestCreateModalVisible, setIsGuestCreateModalVisible] = useState(false);

  const handleCreatePress = () => {
    if (isGuest) {
      setIsGuestCreateModalVisible(true);
      return;
    }
    onNavigateToCreateRecipe();
  };

  const loadData = useCallback(async (isPullRefresh = false) => {
    try {
      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading((prev) => (recipes.length === 0 ? true : prev));
      }
      const [recipesRes, forYouRes] = await Promise.all([
        api.recipes.list({ limit: 50 }),
        api.recipes.getForYou(),
      ]);
      const rawItems: Recipe[] = recipesRes.items && recipesRes.items.length > 0 ? recipesRes.items : (MOCK_RECIPES as any);
      const seenIds = new Set<string>();
      const items = rawItems.filter((recipe) => {
        if (!recipe?.id || seenIds.has(recipe.id)) return false;
        seenIds.add(recipe.id);
        return true;
      });
      setRecipes(items);
      if (forYouRes.items && forYouRes.items.length > 0) {
        setForYouRecipe(forYouRes.items[0]);
      } else if (items.length > 0) {
        setForYouRecipe(items[0]);
      }

      if (!isGuest) {
        try {
          const favRes = await api.favorites.list();
          const favMap: Record<string, boolean> = {};
          for (const fav of favRes.items || []) {
            favMap[fav.id] = true;
          }
          setFavorites(favMap);
        } catch {
          // Ignora falha silenciosa
        }
      } else {
        setFavorites({});
      }
    } catch (err: any) {
      console.warn('Erro ao buscar receitas online, usando receitas padrão:', err?.message);
      setRecipes((prev) => (prev.length > 0 ? prev : (MOCK_RECIPES as any)));
      setForYouRecipe((prev) => prev || (MOCK_RECIPES[0] as any) || null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [recipes.length]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const handleToggleFavorite = async (recipeId: string) => {
    if (isGuest) {
      setIsGuestCreateModalVisible(true);
      return;
    }

    const prev = Boolean(favorites[recipeId]);
    setFavorites((cur) => ({ ...cur, [recipeId]: !prev }));
    try {
      const res = await api.favorites.toggle(recipeId);
      setFavorites((cur) => ({ ...cur, [recipeId]: Boolean(res.isFavorite) }));
    } catch {
      setFavorites((cur) => ({ ...cur, [recipeId]: prev }));
    }
  };

  const filteredRecipes = recipes.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (selectedCat === 'all') return true;
    if (selectedCat === 'zero-lactose') return (r.tags ?? []).some((t) => t.toLowerCase().includes('lactose'));
    if (selectedCat === 'sem-gluten') return (r.tags ?? []).some((t) => t.toLowerCase().includes('glúten') || t.toLowerCase().includes('gluten'));
    if (selectedCat === 'rapida') return r.estimatedTimeMinutes <= 20;
    if (selectedCat === 'proteico') return (r.tags ?? []).some((t) => t.toLowerCase().includes('proteico'));
    return true;
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image
            source={require('../../../../assets/logo.png')}
            style={styles.headerLogo}
            resizeMode="cover"
          />
          <View>
            <Text style={styles.headerBrand}>Tempera</Text>
            <Text style={styles.headerSub}>Cozinha Inclusiva & Assistiva</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.createBtn} onPress={handleCreatePress} activeOpacity={0.8}>
          <PlusIcon size={16} color="#0C0A09" />
          <Text style={styles.createBtnText}>Criar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Barra de Pesquisa */}
        <View style={styles.searchBox}>
          <SearchIcon size={18} color="#787878" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar receitas inclusivas, ingredientes..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Recomendação da IA (ForYou) */}
        {forYouRecipe && !search && (
          <TouchableOpacity
            style={styles.forYouCard}
            onPress={() => onNavigateToRecipe(forYouRecipe.id)}
            activeOpacity={0.85}
          >
            <View style={[styles.forYouBadge, { justifyContent: 'space-between' }]}>
              <View style={styles.forYouBadgeLeft}>
                <ChefHatIcon size={14} color="#0C0A09" />
                <Text style={styles.forYouBadgeText}>RECOMENDAÇÃO DO DIA</Text>
              </View>
              {hasRecipeVideo(forYouRecipe) && (
                <View style={styles.videoPill}>
                  <PlayIcon size={10} color="#FFFFFF" />
                  <Text style={styles.videoPillText}>VÍDEO</Text>
                </View>
              )}
            </View>

            {resolveMediaUrl(forYouRecipe.imageUrl) ? (
              <Image
                source={{ uri: resolveMediaUrl(forYouRecipe.imageUrl)! }}
                style={styles.forYouImage}
              />
            ) : (
              <View style={[styles.forYouImage, styles.imgPlaceholder]}>
                <ChefHatIcon size={32} color="#0C0A09" />
              </View>
            )}

            <View style={styles.forYouDetails}>
              <Text style={styles.forYouTitle} numberOfLines={2}>
                {forYouRecipe.title}
              </Text>
              <Text style={styles.forYouDesc} numberOfLines={2}>
                {forYouRecipe.description}
              </Text>

              <View style={styles.forYouMetaRow}>
                <View style={styles.metaItem}>
                  <ClockIcon size={13} color="#787878" />
                  <Text style={styles.metaItemText}>{forYouRecipe.estimatedTimeMinutes} min</Text>
                </View>
                <View style={styles.metaItem}>
                  <FlameIcon size={13} color="#787878" />
                  <Text style={styles.metaItemText}>{forYouRecipe.nutrition?.calories || '320 kcal'}</Text>
                </View>
                <View style={styles.metaItem}>
                  <ChefHatIcon size={13} color="#787878" />
                  <Text style={styles.metaItemText}>{formatDifficulty(forYouRecipe.difficultyLevel)}</Text>
                </View>
                <View style={styles.forYouCta}>
                  <Text style={styles.forYouCtaText}>Cozinhar agora</Text>
                  <ArrowRightIcon size={12} color="#0C0A09" />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* Categorias Rápidas */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCat === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catChip, isSelected && styles.catChipSelected]}
                onPress={() => setSelectedCat(cat.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.catText, isSelected && styles.catTextSelected]}>{cat.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Lista de Receitas */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            {selectedCat === 'all' ? 'Todas as Receitas' : 'Receitas Selecionadas'}
          </Text>
          <Text style={styles.listCount}>{filteredRecipes.length} disponíveis</Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Carregando pratos do catálogo...</Text>
          </View>
        ) : filteredRecipes.length === 0 ? (
          <View style={styles.emptyBox}>
            <SearchIcon size={36} color="#787878" />
            <Text style={styles.emptyTitle}>Nenhuma receita encontrada</Text>
            <Text style={styles.emptySub}>Tente buscar com outros termos ou selecione outra categoria.</Text>
          </View>
        ) : (
          <View style={styles.recipesList}>
            {filteredRecipes.map((item) => {
              const cardImageUri = resolveMediaUrl(item.imageUrl);
              const showVideoBadge = hasRecipeVideo(item);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.recipeCard}
                  onPress={() => onNavigateToRecipe(item.id)}
                  activeOpacity={0.8}
                >
                  {cardImageUri ? (
                    <Image source={{ uri: cardImageUri }} style={styles.cardImage} />
                  ) : (
                    <View style={[styles.cardImage, styles.imgPlaceholder]}>
                      <ChefHatIcon size={24} color="#0C0A09" />
                    </View>
                  )}

                  <View style={styles.cardContent}>
                    <View style={styles.cardTitleRow}>
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <TouchableOpacity
                        style={[styles.favMiniBtn, favorites[item.id] && styles.favMiniBtnActive]}
                        onPress={() => handleToggleFavorite(item.id)}
                        activeOpacity={0.75}
                        accessibilityLabel={favorites[item.id] ? 'Remover dos Pratos Salvos' : 'Salvar receita'}
                      >
                        <HeartIcon
                          size={14}
                          color={favorites[item.id] ? '#DC2626' : '#4B5563'}
                          filled={Boolean(favorites[item.id])}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.cardBadgesRow}>
                      <View style={styles.miniBadge}>
                        <ClockIcon size={11} color="#0C0A09" />
                        <Text style={styles.miniBadgeText}>{item.estimatedTimeMinutes} min</Text>
                      </View>
                      <View style={styles.miniBadge}>
                        <ChefHatIcon size={11} color="#0C0A09" />
                        <Text style={styles.miniBadgeText}>{formatDifficulty(item.difficultyLevel)}</Text>
                      </View>
                      {showVideoBadge && (
                        <View style={styles.videoMiniBadge}>
                          <PlayIcon size={10} color="#FFFFFF" />
                          <Text style={styles.videoMiniBadgeText}>Vídeo</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.cardTagsRow}>
                      {(item.tags ?? []).slice(0, 2).map((t, i) => (
                        <View key={i} style={styles.tagPill}>
                          <Text style={styles.tagPillText}>{t}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Customizado com Nano Chef para Visitantes */}
      <GuestCreateRecipeModal
        visible={isGuestCreateModalVisible}
        onClose={() => setIsGuestCreateModalVisible(false)}
        onCreateAccount={() => {
          setIsGuestCreateModalVisible(false);
          navigateToAuth('Register');
        }}
        onLogin={() => {
          setIsGuestCreateModalVisible(false);
          navigateToAuth('Login');
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 3,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogo: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
    overflow: 'hidden',
  },
  headerBrand: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#787878',
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  createBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0C0A09',
  },
  forYouCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  forYouBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    gap: 6,
  },
  forYouBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0C0A09',
  },
  forYouBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  videoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EA580C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  videoPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  forYouImage: {
    width: '100%',
    height: 160,
  },
  imgPlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  forYouDetails: {
    padding: 14,
    gap: 6,
  },
  forYouTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
  },
  forYouDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 17,
  },
  forYouMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItemText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  forYouCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  forYouCtaText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  catScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  catChipSelected: {
    backgroundColor: '#FED74C',
  },
  catEmoji: {
    fontSize: 14,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  catTextSelected: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
  },
  listCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#787878',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: '#787878',
    fontWeight: '600',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  emptySub: {
    fontSize: 12,
    color: '#6B7280',
  },
  recipesList: {
    gap: 12,
  },
  recipeCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  cardImage: {
    width: 100,
    height: 100,
  },
  cardContent: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
    flex: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  favMiniBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favMiniBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  cardBadgesRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  miniBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0C0A09',
  },
  videoMiniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  videoMiniBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardTagsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  tagPill: {
    backgroundColor: '#DCFCE7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
});
