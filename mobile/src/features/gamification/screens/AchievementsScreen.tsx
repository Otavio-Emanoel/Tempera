import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import {
  TrophyIcon,
  CloseIcon,
  CheckIcon,
  LockIcon,
  LeafIcon,
  ChefHatIcon,
  HandGestureIcon,
  ShoppingCartIcon,
  FlameIcon,
  StarIcon,
  EditIcon,
  BowlIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import type { AchievementsResponse, Achievement } from '../../../types/api';

const ACHIEVEMENT_CATEGORIES = [
  { key: 'all', label: 'Todos os Troféus', aliases: [] as string[] },
  { key: 'milestone', label: 'Marcos', aliases: ['milestone', 'início', 'inicio', 'organização', 'organizacao'] },
  { key: 'handsFree', label: 'Hands-Free', aliases: ['handsfree', 'acessibilidade'] },
  { key: 'nutrition', label: 'Nutrição & Saúde', aliases: ['nutrition', 'saúde', 'saude'] },
  { key: 'speed', label: 'Agilidade', aliases: ['speed', 'agilidade'] },
];

const formatCategoryLabel = (category: string): string => {
  const lower = category.toLowerCase();
  const match = ACHIEVEMENT_CATEGORIES.find(
    (c) => c.key !== 'all' && c.aliases.includes(lower)
  );
  return match ? match.label : category;
};

const renderAchievementIcon = (icon: string, id?: string) => {
  const normalized = icon || '';
  const idUpper = (id || '').toUpperCase();

  if (normalized === '🍳' || idUpper === 'FIRST_DISH' || normalized === 'chef-hat' || normalized === '1') {
    return <ChefHatIcon size={22} color="#0C0A09" />;
  }
  if (normalized === '🖐️' || idUpper === 'HANDS_FREE_MASTER' || normalized === 'hand' || normalized === '2') {
    return <HandGestureIcon size={22} color="#0C0A09" />;
  }
  if (normalized === '🌿' || idUpper === 'INCLUSIVE_CHEF' || normalized === 'leaf' || normalized === '3') {
    return <LeafIcon size={22} color="#0C0A09" />;
  }
  if (normalized === 'cart' || normalized === '4') {
    return <ShoppingCartIcon size={22} color="#0C0A09" />;
  }
  if (normalized === '⚡' || idUpper === 'SPEEDY_CHEF' || normalized === 'lightning' || normalized === '5') {
    return <FlameIcon size={22} color="#0C0A09" />;
  }
  if (normalized === '👑' || idUpper === 'MASTER_CHEF') {
    return <TrophyIcon size={22} color="#0C0A09" />;
  }
  if (normalized === '✍️' || idUpper === 'RECIPE_CREATOR') {
    return <EditIcon size={22} color="#0C0A09" />;
  }
  if (normalized === '🥗' || idUpper === 'NUTRITION_PRO') {
    return <BowlIcon size={22} color="#0C0A09" />;
  }
  return <StarIcon size={22} color="#0C0A09" />;
};

interface AchievementsScreenProps {
  navigation: any;
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({ navigation }) => {
  const { isGuest, isAuthenticated } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const [data, setData] = useState<AchievementsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [errorAlert, setErrorAlert] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });

  useFocusEffect(
    useCallback(() => {
      if (isGuest || !isAuthenticated) {
        setLoading(false);
        return;
      }
      let active = true;
      const load = async () => {
        try {
          setLoading(true);
          const res = await api.gamification.getAchievements();
          if (active) setData(res);
        } catch (err: any) {
          if (active) {
            setErrorAlert({
              visible: true,
              message: sanitizeErrorMessage(err, 'Falha ao carregar conquistas.', 'geral'),
            });
          }
        } finally {
          if (active) setLoading(false);
        }
      };
      load();
      return () => {
        active = false;
      };
    }, [isGuest, isAuthenticated])
  );

  const achievements = data?.achievements || [];
  const activeFilterDef = ACHIEVEMENT_CATEGORIES.find((c) => c.key === selectedCategory);
  const filtered =
    selectedCategory === 'all' || !activeFilterDef
      ? achievements
      : achievements.filter((a) =>
          activeFilterDef.aliases.includes(a.category.toLowerCase())
        );

  const totalTrophies = typeof data?.total === 'number' && data.total > 0 ? data.total : 0;
  const unlockedTrophies = typeof data?.unlockedCount === 'number' && data.unlockedCount > 0 ? data.unlockedCount : 0;
  const points =
    typeof data?.points === 'number'
      ? data.points
      : achievements.reduce((sum, item) => (item.unlocked ? sum + (item.points ?? 100) : sum), 0);
  const level = data?.level ?? 1;
  const levelTitle = data?.levelTitle ?? 'Aprendiz da Cozinha';
  const nextLevelPoints = data?.nextLevelPoints === undefined ? 100 : data.nextLevelPoints;
  const rawPercent =
    typeof data?.levelProgressPercent === 'number'
      ? data.levelProgressPercent
      : totalTrophies > 0
      ? (unlockedTrophies / totalTrophies) * 100
      : 0;
  const progressPercent = Math.min(100, Math.max(0, Math.round(rawPercent)));

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'ProfileTab' });
    }
  };

  if (isGuest) {
    return (
      <SafeAreaView testID="achievements-screen" style={[styles.container, { backgroundColor: a11yColors.background }]}>
        <View
          style={[
            styles.topBar,
            { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
          ]}
        >
          <TouchableOpacity
            testID="achievements-back-btn"
            style={[
              styles.backBtn,
              highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
            ]}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <CloseIcon size={18} color={a11yColors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.topBarTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(17) }]}>
            Conquistas do Nano
          </Text>
          <View style={{ width: 38 }} />
        </View>
        <GuestLockView
          icon={<TrophyIcon size={38} color="#EA580C" />}
          badgeText="CONTA NECESSÁRIA"
          title="Conquistas do Nano"
          subtitle="Desbloqueie troféus e pontos na cozinha"
          description="Crie sua conta gratuita para acumular pontos de preparo, subir de nível e colecionar troféus."
          benefits={[
            { title: 'Troféus Exclusivos', description: 'Ganhe medalhas ao publicar receitas e concluir preparos.' },
            { title: 'Progresso Salvo', description: 'Seus pontos e conquistas ficam sincronizados na nuvem.' },
          ]}
          primaryButtonText="Criar Conta Gratuita"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView testID="achievements-screen" style={[styles.container, { backgroundColor: a11yColors.background }]}>
      <AlertModal
        visible={errorAlert.visible}
        title="Conquistas"
        message={errorAlert.message}
        variant="angry"
        buttonText="Entendi"
        onClose={() => setErrorAlert({ visible: false, message: '' })}
      />
      {/* TopBar */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <TouchableOpacity
          testID="achievements-back-btn"
          style={[
            styles.backBtn,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
          ]}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <CloseIcon size={18} color={a11yColors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(17) }]}>
          Conquistas do Nano
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Banner do Mascote Nano */}
        <View
          style={[
            styles.nanoBanner,
            { backgroundColor: a11yColors.surface, borderColor: highContrastMode ? '#FED74C' : a11yColors.border },
          ]}
        >
          <View style={styles.bannerTopBadges}>
            <View style={styles.nanoBadge}>
              <TrophyIcon size={14} color="#0C0A09" />
              <Text style={styles.nanoBadgeText}>NÍVEL {level} · {levelTitle.toUpperCase()}</Text>
            </View>
            <View
              style={[
                styles.pointsBadge,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderWidth: 1, borderColor: a11yColors.border },
              ]}
            >
              <Text style={styles.pointsBadgeText}>{points} pts</Text>
            </View>
          </View>
          <Text style={[styles.nanoBannerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(18) }]}>
            Celebre cada vitória culinária!
          </Text>
          <Text style={[styles.nanoBannerSub, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]}>
            Você acumulou {points} pontos e {unlockedTrophies} de {totalTrophies} troféus preparando receitas no Tempera.
          </Text>

          {data && (
            <View
              style={[
                styles.progressBox,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              ]}
            >
              <View style={styles.progressHeader}>
                <Text style={[styles.progressLabel, { color: a11yColors.textPrimary }]}>
                  {nextLevelPoints !== null ? `Rumo ao Nível ${level + 1}` : 'Nível Máximo'}
                </Text>
                <Text style={[styles.progressCount, highContrastMode && { color: '#FFA94D' }]}>
                  {nextLevelPoints !== null
                    ? `${points} / ${nextLevelPoints} pts (${progressPercent}%)`
                    : `${points} pts (100%)`}
                </Text>
              </View>
              <View
                style={[
                  styles.progressTrack,
                  highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                ]}
              >
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              </View>
            </View>
          )}
        </View>

        {/* Filtros por Categoria */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {ACHIEVEMENT_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.filterChip,
                highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                selectedCategory === cat.key && styles.filterChipActive,
                highContrastMode && selectedCategory === cat.key && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
              ]}
              onPress={() => setSelectedCategory(cat.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterChipText,
                  highContrastMode && { color: a11yColors.textPrimary },
                  selectedCategory === cat.key && styles.filterChipTextActive,
                  highContrastMode && selectedCategory === cat.key && { color: '#09090B' },
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Grade de Conquistas */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: a11yColors.textSecondary }]}>
              Carregando galeria de troféus...
            </Text>
          </View>
        ) : (
          <View style={styles.achievementsGrid}>
            {filtered.length === 0 ? (
              <View
                style={[
                  styles.emptyCategoryBox,
                  highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                ]}
              >
                <Text style={[styles.emptyCategoryText, { color: a11yColors.textSecondary }]}>
                  Nenhuma conquista encontrada nesta categoria.
                </Text>
              </View>
            ) : (
              filtered.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.achievementCard,
                  { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                  !item.unlocked && styles.achievementCardLocked,
                  highContrastMode && !item.unlocked && { backgroundColor: '#101014', opacity: 0.72 },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    item.unlocked ? styles.iconCircleUnlocked : styles.iconCircleLocked,
                    highContrastMode && !item.unlocked && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#52525B' },
                  ]}
                >
                  {renderAchievementIcon(item.icon, item.id)}
                  {item.unlocked ? (
                    <View style={styles.badgeUnlocked}>
                      <CheckIcon size={10} color="#0C0A09" />
                    </View>
                  ) : (
                    <View style={styles.badgeLocked}>
                      <LockIcon size={10} color="#FFFFFF" />
                    </View>
                  )}
                </View>

                <View style={styles.cardDetails}>
                  <View style={styles.cardTitleRow}>
                    <Text
                      style={[
                        styles.achievementTitle,
                        { color: a11yColors.textPrimary, fontSize: scaleFont(15) },
                        !item.unlocked && styles.textLocked,
                        highContrastMode && !item.unlocked && { color: a11yColors.textSecondary },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <View style={styles.pillGroup}>
                      {typeof item.points === 'number' && (
                        <View
                          style={[
                            styles.trophyPointsPill,
                            highContrastMode && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                          ]}
                        >
                          <Text style={[styles.trophyPointsText, highContrastMode && { color: '#BBF7D0' }]}>
                            +{item.points} pts
                          </Text>
                        </View>
                      )}
                      <View
                        style={[
                          styles.categoryPill,
                          highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                        ]}
                      >
                        <Text style={[styles.categoryPillText, { color: a11yColors.textPrimary }]}>
                          {formatCategoryLabel(item.category)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.achievementDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
                    {item.description}
                  </Text>
                </View>
              </View>
            ))
          )}
          </View>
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
  nanoBanner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  nanoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  bannerTopBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  pointsBadge: {
    backgroundColor: '#0C0A09',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pointsBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FED74C',
  },
  pillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trophyPointsPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  trophyPointsText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  nanoBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  nanoBannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 4,
  },
  nanoBannerSub: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
    marginBottom: 14,
  },
  progressBox: {
    backgroundColor: '#FAFAF9',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0C0A09',
  },
  progressCount: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F57820',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22C55E',
  },
  filterScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  filterChipActive: {
    backgroundColor: '#FED74C',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  filterChipTextActive: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: '#787878',
    fontWeight: '600',
  },
  achievementsGrid: {
    gap: 12,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 14,
  },
  achievementCardLocked: {
    backgroundColor: '#F9FAFB',
    opacity: 0.75,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleUnlocked: {
    backgroundColor: '#FED74C',
  },
  iconCircleLocked: {
    backgroundColor: '#E5E7EB',
  },
  badgeUnlocked: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLocked: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#6B7280',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDetails: {
    flex: 1,
    gap: 4,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  achievementTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  textLocked: {
    color: '#6B7280',
  },
  categoryPill: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  categoryPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0C0A09',
  },
  achievementDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 16,
  },
  emptyCategoryBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  emptyCategoryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    textAlign: 'center',
  },
});
