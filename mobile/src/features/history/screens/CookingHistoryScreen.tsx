import React, { useState, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import { GuestLockView } from '../../../components/common/GuestLockView';
import {
  ChefHatIcon,
  ClockIcon,
  CloseIcon,
  HandGestureIcon,
  TrashIcon,
  HeartIcon,
  ArrowRightIcon,
  EditIcon,
  PlusIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import { useAuth } from '../../../contexts/AuthContext';
import type { HistoryItem, HistoryStats, Recipe } from '../../../types/api';

const MOBILE_HISTORY_TAG_LABELS: Record<string, string> = {
  pratico: 'Prático',
  pratica: 'Prática',
  rapido: 'Rápido',
  rapida: 'Rápida',
  'sem-gluten': 'Sem Glúten',
  semgluten: 'Sem Glúten',
  'sem-lactose': 'Sem Lactose',
  'zero-lactose': 'Zero Lactose',
  semlactose: 'Sem Lactose',
  vegano: 'Vegano',
  vegetariano: 'Vegetariano',
  'low-carb': 'Baixo em Carboidratos',
  'baixo-em-carboidratos': 'Baixo em Carboidratos',
  'sem-acucar': 'Sem Açúcar',
  'baixo-sodio': 'Baixo Sódio',
  proteico: 'Proteico',
  'textura-macia': 'Textura Macia',
  'cafe-da-manha': 'Café da Manhã',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  sobremesa: 'Sobremesa',
};

const formatHistoryTag = (raw: string): string => {
  const stripped = String(raw || '').replace(/^#+/, '').trim();
  if (!stripped) return '';
  const norm = stripped
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\s]+/g, '-');
  if (MOBILE_HISTORY_TAG_LABELS[norm]) return MOBILE_HISTORY_TAG_LABELS[norm];
  return stripped
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

interface CookingHistoryScreenProps {
  navigation: any;
}

export const CookingHistoryScreen: React.FC<CookingHistoryScreenProps> = ({ navigation }) => {
  const { isGuest, isAuthenticated } = useAuth();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [myRecipes, setMyRecipes] = useState<Recipe[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'created' | 'saved' | 'history'>('all');
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'info' | 'success' | 'angry' | 'confused';
    buttonText: string;
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'angry',
    buttonText: 'Entendi',
  });

  const closeAlert = () => setAlertState((prev) => ({ ...prev, visible: false }));

  const loadHistory = useCallback(async () => {
    if (isGuest || !isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [listRes, statsRes, favRes, mineRes] = await Promise.allSettled([
        api.history.list(),
        api.history.getStats(),
        api.favorites.list(),
        api.recipes.listMine(),
      ]);

      if (listRes.status === 'fulfilled') setItems(listRes.value.items);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value);
      if (favRes.status === 'fulfilled') setSavedRecipes(favRes.value.items || []);
      if (mineRes.status === 'fulfilled') setMyRecipes(mineRes.value.items || []);

      if (listRes.status === 'rejected' && statsRes.status === 'rejected') {
        throw listRes.reason || statsRes.reason;
      }
    } catch (err: any) {
      setAlertState({
        visible: true,
        title: 'Erro',
        message: sanitizeErrorMessage(err, 'Falha ao carregar histórico.', 'geral'),
        variant: 'angry',
        buttonText: 'Entendi',
      });
    } finally {
      setLoading(false);
    }
  }, [isGuest, isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handleUnsaveRecipe = async (recipeId: string) => {
    const previous = savedRecipes;
    setSavedRecipes((cur) => cur.filter((r) => r.id !== recipeId));
    try {
      await api.favorites.toggle(recipeId);
    } catch {
      setSavedRecipes(previous);
    }
  };

  const handleDeleteMyRecipe = (rec: Recipe) => {
    setAlertState({
      visible: true,
      title: 'Excluir Receita?',
      message: `Tem certeza que deseja apagar "${rec.title}"? Essa ação não pode ser desfeita.`,
      variant: 'angry',
      buttonText: 'Excluir',
      secondaryButtonText: 'Cancelar',
      onSecondaryPress: closeAlert,
      onConfirm: async () => {
        closeAlert();
        try {
          await api.recipes.delete(rec.id);
          setMyRecipes((cur) => cur.filter((item) => item.id !== rec.id));
        } catch (err: any) {
          setAlertState({
            visible: true,
            title: 'Erro',
            message: sanitizeErrorMessage(err, 'Não foi possível excluir a receita.', 'receita'),
            variant: 'angry',
            buttonText: 'Entendi',
          });
        }
      },
    });
  };

  const handleDeleteHistoryItem = (item: HistoryItem) => {
    setAlertState({
      visible: true,
      title: 'Remover Registro?',
      message: `Deseja remover "${item.recipeTitle}" do seu histórico de preparos?`,
      variant: 'angry',
      buttonText: 'Remover',
      secondaryButtonText: 'Cancelar',
      onSecondaryPress: closeAlert,
      onConfirm: async () => {
        closeAlert();
        try {
          await api.history.delete(item.id);
          await loadHistory();
        } catch (err: any) {
          setAlertState({
            visible: true,
            title: 'Erro',
            message: sanitizeErrorMessage(err, 'Não foi possível remover o registro.', 'geral'),
            variant: 'angry',
            buttonText: 'Entendi',
          });
        }
      },
    });
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'ProfileTab' });
    }
  };

  if (isGuest) {
    return (
      <SafeAreaView testID="cooking-history-screen" style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="history-back-btn" style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <CloseIcon size={18} color="#0C0A09" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Meus Pratos & Histórico</Text>
          <View style={{ width: 38 }} />
        </View>
        <GuestLockView
          icon={<ChefHatIcon size={38} color="#EA580C" />}
          badgeText="CONTA NECESSÁRIA"
          title="Meus Pratos & Histórico"
          subtitle="Acesso exclusivo para contas Tempera"
          description="Entre na sua conta para salvar receitas, gerenciar criações e acompanhar seu histórico culinário."
          benefits={[
            { title: 'Receitas Autorais', description: 'Crie, edite e gerencie suas próprias receitas inclusivas.' },
            { title: 'Pratos Salvos', description: 'Acesse seus favoritos sincronizados em qualquer dispositivo.' },
          ]}
          primaryButtonText="Criar Conta Gratuita"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView testID="cooking-history-screen" style={styles.container}>
      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        buttonText={alertState.buttonText}
        secondaryButtonText={alertState.secondaryButtonText}
        onSecondaryPress={alertState.onSecondaryPress}
        onClose={() => {
          if (alertState.onConfirm) {
            alertState.onConfirm();
          } else {
            closeAlert();
          }
        }}
      />
      {/* TopBar */}
      <View style={styles.topBar}>
        <TouchableOpacity testID="history-back-btn" style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
          <CloseIcon size={18} color="#0C0A09" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Meus Pratos & Histórico</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Cartões de Métricas */}
        {stats && (
          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <Text style={styles.metricNumber}>{stats.totalCooked}</Text>
              <Text style={styles.metricLabel}>Pratos Preparados</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#FED74C' }]}>
              <Text style={styles.metricNumber}>{myRecipes.length}</Text>
              <Text style={styles.metricLabel}>Receitas Criadas</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#FEE2E2' }]}>
              <Text style={styles.metricNumber}>{savedRecipes.length}</Text>
              <Text style={styles.metricLabel}>Pratos Salvos</Text>
            </View>
          </View>
        )}

        {/* Abas de Visualização */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsBar}
        >
          {[
            { id: 'all' as const, label: 'Tudo' },
            { id: 'created' as const, label: `Minhas Receitas Criadas (${myRecipes.length})` },
            { id: 'saved' as const, label: `Pratos Salvos (${savedRecipes.length})` },
            { id: 'history' as const, label: `Histórico (${items.length})` },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Seção: Minhas Receitas Criadas */}
        {(activeTab === 'all' || activeTab === 'created') && (
          <View style={styles.savedSection}>
            <View style={styles.savedHeaderRow}>
              <View style={styles.savedTitleLeft}>
                <ChefHatIcon size={16} color="#EA580C" />
                <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
                  Minhas Receitas Criadas ({myRecipes.length})
                </Text>
              </View>
              {!isGuest && isAuthenticated && (
                <TouchableOpacity
                  style={styles.newRecipeBtn}
                  onPress={() => navigation.navigate('CreateRecipe')}
                  activeOpacity={0.8}
                >
                  <PlusIcon size={13} color="#0C0A09" />
                  <Text style={styles.newRecipeBtnText}>Nova</Text>
                </TouchableOpacity>
              )}
            </View>

            {myRecipes.length === 0 ? (
              <View style={styles.savedEmptyBox}>
                <Text style={styles.savedEmptyText}>
                  {isGuest || !isAuthenticated
                    ? 'Faça login para criar e gerenciar suas próprias receitas inclusivas.'
                    : 'Você ainda não publicou nenhuma receita autoral. Que tal compartilhar a primeira?'}
                </Text>
              </View>
            ) : (
              <View style={styles.savedList}>
                {myRecipes.map((rec) => {
                  const thumb = resolveMediaUrl(rec.imageUrl);
                  const cleanTags = Array.from(
                    new Set((rec.tags || []).map(formatHistoryTag).filter(Boolean))
                  ).slice(0, 3);
                  return (
                    <View key={rec.id} style={styles.createdCard}>
                      <TouchableOpacity
                        style={styles.savedCardTouch}
                        onPress={() => navigation.navigate('RecipeDetail', { recipeId: rec.id })}
                        activeOpacity={0.8}
                      >
                        {thumb ? (
                          <Image source={{ uri: thumb }} style={styles.savedThumb} />
                        ) : (
                          <View style={[styles.savedThumb, styles.savedThumbPlaceholder]}>
                            <ChefHatIcon size={20} color="#0C0A09" />
                          </View>
                        )}
                        <View style={styles.savedInfo}>
                          <Text style={styles.savedTitle} numberOfLines={2}>
                            {rec.title}
                          </Text>
                          <Text style={styles.savedMeta}>
                            {rec.estimatedTimeMinutes || 25} min · {rec.servings || 2} porções
                          </Text>
                          {cleanTags.length > 0 && (
                            <View style={styles.tagsWrap}>
                              {cleanTags.map((tg, idx) => (
                                <View key={idx} style={styles.miniTag}>
                                  <Text style={styles.miniTagText}>{tg}</Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                      <View style={styles.createdActionsRow}>
                        <TouchableOpacity
                          style={styles.createdActionBtn}
                          onPress={() => navigation.navigate('RecipeDetail', { recipeId: rec.id })}
                          activeOpacity={0.8}
                        >
                          <ArrowRightIcon size={13} color="#0C0A09" />
                          <Text style={styles.createdActionText}>Ver</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.createdActionBtn, { backgroundColor: '#FEF9C3' }]}
                          onPress={() => navigation.navigate('CreateRecipe', { recipeId: rec.id })}
                          activeOpacity={0.8}
                        >
                          <EditIcon size={13} color="#0C0A09" />
                          <Text style={styles.createdActionText}>Editar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.createdActionBtn, { backgroundColor: '#FEE2E2' }]}
                          onPress={() => handleDeleteMyRecipe(rec)}
                          activeOpacity={0.8}
                        >
                          <TrashIcon size={13} color="#B91C1C" />
                          <Text style={[styles.createdActionText, { color: '#B91C1C' }]}>Excluir</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Seção de Pratos Salvos (Favoritos) */}
        {(activeTab === 'all' || activeTab === 'saved') && (
          <View style={styles.savedSection}>
          <View style={styles.savedHeaderRow}>
            <View style={styles.savedTitleLeft}>
              <HeartIcon size={16} color="#DC2626" filled />
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
                Pratos Salvos ({savedRecipes.length})
              </Text>
            </View>
          </View>

          {savedRecipes.length === 0 ? (
            <View style={styles.savedEmptyBox}>
              <Text style={styles.savedEmptyText}>
                Toque no coração em qualquer receita para salvá-la aqui.
              </Text>
            </View>
          ) : (
            <View style={styles.savedList}>
              {savedRecipes.map((saved) => {
                const thumb = resolveMediaUrl(saved.imageUrl);
                return (
                  <View key={saved.id} style={styles.savedCard}>
                    <TouchableOpacity
                      style={styles.savedCardTouch}
                      onPress={() => navigation.navigate('RecipeDetail', { recipeId: saved.id })}
                      activeOpacity={0.8}
                    >
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={styles.savedThumb} />
                      ) : (
                        <View style={[styles.savedThumb, styles.savedThumbPlaceholder]}>
                          <ChefHatIcon size={20} color="#0C0A09" />
                        </View>
                      )}
                      <View style={styles.savedInfo}>
                        <Text style={styles.savedTitle} numberOfLines={2}>
                          {saved.title}
                        </Text>
                        <Text style={styles.savedMeta}>
                          {saved.estimatedTimeMinutes || 25} min · Abrir receita
                        </Text>
                      </View>
                      <ArrowRightIcon size={14} color="#0C0A09" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.unsaveBtn}
                      onPress={() => handleUnsaveRecipe(saved.id)}
                      activeOpacity={0.75}
                      accessibilityLabel={`Remover ${saved.title} dos Pratos Salvos`}
                    >
                      <HeartIcon size={15} color="#DC2626" filled />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
          </View>
        )}

        {/* Galeria Visual de Fotos */}
        {activeTab === 'all' && stats && stats.recentPhotos && stats.recentPhotos.length > 0 && (
          <View style={styles.galleryCard}>
            <Text style={styles.sectionTitle}>Galeria do Chef</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryScroll}>
              {stats.recentPhotos.map((photo) => {
                const resolvedUri = resolveMediaUrl(photo.photoUrl);
                if (!resolvedUri) return null;
                return (
                  <View key={photo.id} style={styles.photoItem}>
                    <Image source={{ uri: resolvedUri }} style={styles.photoImg} />
                    <Text style={styles.photoLabel} numberOfLines={1}>
                      {photo.recipeTitle}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Timeline dos Preparos */}
        {(activeTab === 'all' || activeTab === 'history') && (
          <>
            <Text style={styles.sectionTitle}>Linha do Tempo Culinária</Text>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Carregando pratos...</Text>
              </View>
            ) : items.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={{ marginBottom: 8 }}>
                  <ChefHatIcon size={36} color="#0C0A09" />
                </View>
                <Text style={styles.emptyTitle}>Nenhum prato registrado ainda</Text>
                <Text style={styles.emptySubtitle}>
                  Ao finalizar uma receita no Modo Cozinha, ela aparecerá aqui automaticamente!
                </Text>
                <TouchableOpacity
                  style={styles.emptyCtaButton}
                  onPress={() => navigation.navigate('Main', { screen: 'FeedTab' })}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emptyCtaText}>Explorar Receitas no Feed</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.itemsList}>
                {items.map((item) => (
                  <View key={item.id} style={styles.historyCard}>
                    <View style={styles.historyHeader}>
                      <Text style={styles.recipeTitle}>{item.recipeTitle}</Text>
                      <View style={styles.headerActionsRight}>
                        <View style={styles.timeBadge}>
                          <ClockIcon size={12} color="#787878" />
                          <Text style={styles.timeBadgeText}>
                            {new Date(item.cookedAt).toLocaleDateString('pt-BR')}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.deleteHistoryBtn}
                          onPress={() => handleDeleteHistoryItem(item)}
                          activeOpacity={0.75}
                          accessibilityLabel={`Excluir registro de ${item.recipeTitle}`}
                        >
                          <TrashIcon size={14} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {item.notes && <Text style={styles.notesText}>"{item.notes}"</Text>}

                    <View style={styles.historyFooter}>
                      <View style={styles.footerLeftBadges}>
                        {item.timeSpentMinutes ? (
                          <Text style={styles.timeSpentText}>{item.timeSpentMinutes} min dedicados</Text>
                        ) : null}
                        {item.usedHandsFree && (
                          <View style={styles.handsFreeBadge}>
                            <HandGestureIcon size={11} color="#0C0A09" />
                            <Text style={styles.handsFreeBadgeText}>Hands-Free</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.tagsWrap}>
                        {Array.from(
                          new Set((item.tags || []).map(formatHistoryTag).filter(Boolean))
                        ).map((tag, idx) => (
                          <View key={idx} style={styles.miniTag}>
                            <Text style={styles.miniTagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  metricNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0C0A09',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 2,
  },
  galleryCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 10,
  },
  galleryScroll: {
    gap: 10,
  },
  photoItem: {
    width: 110,
  },
  photoImg: {
    width: 110,
    height: 90,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#0C0A09',
  },
  photoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0C0A09',
    marginTop: 4,
  },
  loadingContainer: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#787878',
    fontWeight: '600',
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  emptyCtaButton: {
    marginTop: 16,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  emptyCtaText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  itemsList: {
    gap: 12,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  recipeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
    flex: 1,
    marginRight: 8,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteHistoryBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLeftBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  handsFreeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  handsFreeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  timeBadgeText: {
    fontSize: 11,
    color: '#787878',
    fontWeight: '600',
  },
  notesText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#4B5563',
    lineHeight: 17,
  },
  historyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  timeSpentText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0C0A09',
  },
  tagsWrap: {
    flexDirection: 'row',
    gap: 4,
  },
  miniTag: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  miniTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0C0A09',
  },
  savedSection: {
    gap: 10,
  },
  savedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savedTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savedEmptyBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  savedEmptyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
  },
  savedList: {
    gap: 10,
  },
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 10,
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  savedCardTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  savedThumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  savedThumbPlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedInfo: {
    flex: 1,
    gap: 2,
  },
  savedTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  savedMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  unsaveBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsBar: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  tabPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  tabPillActive: {
    backgroundColor: '#FED74C',
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  tabPillTextActive: {
    color: '#0C0A09',
    fontWeight: '900',
  },
  newRecipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  newRecipeBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0C0A09',
  },
  createdCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 10,
    gap: 10,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  createdActionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: '#F3F4F6',
  },
  createdActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FAFAF9',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingVertical: 7,
  },
  createdActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
});
