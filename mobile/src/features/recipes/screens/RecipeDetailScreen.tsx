import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { GUEST_SURVEY_STORAGE_KEY } from '../../onboarding/utils/preferencesMapper';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import { RecipeVideoModal } from '../../../components/common/RecipeVideoModal';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { getFriendlyErrorMessage, sanitizeErrorMessage } from '../../../utils/friendlyError';
import {
  ClockIcon,
  FlameIcon,
  ChefHatIcon,
  StarIcon,
  CookingSpoonIcon,
  ArrowRightIcon,
  CloseIcon,
  CheckIcon,
  PlayIcon,
  CameraIcon,
  SparklesIcon,
  MicrophoneIcon,
  HeartIcon,
  TrashIcon,
  EditIcon,
  ShoppingCartIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { Recipe, Review, ReviewsSummary, SubstitutionOption } from '../../../types/api';
import { RecipeReviewModal } from '../../reviews/components/RecipeReviewModal';
import { RecipeReviewsSection } from '../../reviews/components/RecipeReviewsSection';
import { ChefNanoSubstitutionModal } from '../components/ChefNanoSubstitutionModal';
import { useVoiceControl } from '../../../services/voice/useVoiceControl';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { VoiceRecognitionBridge } from '../../../services/voice/VoiceRecognitionBridge';
import { formatDifficulty } from '../../../utils/formatters';
import { useAuth } from '../../../contexts/AuthContext';

interface RecipeDetailScreenProps {
  route: { params: { recipeId: string } };
  navigation: any;
}

const MOBILE_DETAIL_TAG_LABELS: Record<string, string> = {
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
  vegan: 'Vegano',
  vegetariano: 'Vegetariano',
  vegetarian: 'Vegetariano',
  'low-carb': 'Baixo em Carboidratos',
  lowcarb: 'Baixo em Carboidratos',
  'baixo-em-carboidratos': 'Baixo em Carboidratos',
  'sem-acucar': 'Sem Açúcar',
  semacucar: 'Sem Açúcar',
  'baixo-sodio': 'Baixo Sódio',
  baixosodio: 'Baixo Sódio',
  proteico: 'Proteico',
  'textura-macia': 'Textura Macia',
  'cafe-da-manha': 'Café da Manhã',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  sobremesa: 'Sobremesa',
};

const formatMobileRecipeTag = (raw: string): string => {
  const stripped = String(raw || '').replace(/^#+/, '').trim();
  if (!stripped) return '';
  const norm = stripped
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\s]+/g, '-');
  if (MOBILE_DETAIL_TAG_LABELS[norm]) return MOBILE_DETAIL_TAG_LABELS[norm];
  return stripped
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const scaleIngredientQuantity = (
  quantityStr: string,
  baseServings: number,
  targetPortions: number
): string => {
  const safeBase = baseServings > 0 ? baseServings : 2;
  const factor = targetPortions / safeBase;
  if (Math.abs(factor - 1) < 0.001) return quantityStr;

  const trimmed = (quantityStr || '').trim();
  if (!trimmed) return trimmed;

  const fractionMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)(.*)$/);
  if (fractionMatch) {
    const num = Number(fractionMatch[1]);
    const den = Number(fractionMatch[2]);
    if (den > 0) {
      const scaled = (num / den) * factor;
      const formatted = Number.isInteger(scaled)
        ? String(scaled)
        : Number(scaled.toFixed(1)).toString();
      return `${formatted}${fractionMatch[3]}`;
    }
  }

  const numberMatch = trimmed.match(/^(\d+(?:[.,]\d+)?)(.*)$/);
  if (numberMatch) {
    const val = Number(numberMatch[1].replace(',', '.'));
    if (!Number.isNaN(val)) {
      const scaled = val * factor;
      const formatted = Number.isInteger(scaled)
        ? String(scaled)
        : Number(scaled.toFixed(1)).toString();
      return `${formatted}${numberMatch[2]}`;
    }
  }

  return quantityStr;
};

export const RecipeDetailScreen: React.FC<RecipeDetailScreenProps> = ({ route, navigation }) => {
  const recipeId = route?.params?.recipeId || '1';
  const { isGuest, isAuthenticated, user, navigateToAuth } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const preferredUserPortions =
    !isGuest && user?.defaultPortions && Number(user.defaultPortions) >= 1
      ? Math.max(1, Math.round(Number(user.defaultPortions)))
      : null;
  const hasCustomDefaultPortionsRef = useRef<boolean>(preferredUserPortions !== null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ingredients' | 'nutrition'>('ingredients');
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [portions, setPortions] = useState(preferredUserPortions ?? 2);
  const [sendingToShoppingList, setSendingToShoppingList] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [reviewsSummary, setReviewsSummary] = useState<ReviewsSummary | null>(null);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [togglingFavorite, setTogglingFavorite] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const { width: windowWidth } = useWindowDimensions();
  const [heroWidth, setHeroWidth] = useState(Math.max(280, windowWidth - 32));
  const mediaListRef = useRef<FlatList<any>>(null);
  const [showChefNanoModal, setShowChefNanoModal] = useState(false);
  const [videoPlayerState, setVideoPlayerState] = useState<{ url: string; title: string } | null>(null);
  const [initialVoiceQuery, setInitialVoiceQuery] = useState('');
  const [voiceWakeEnabled, setVoiceWakeEnabled] = useState(false);
  const [swappedDetails, setSwappedDetails] = useState<
    Record<number, { originalName: string; originalQuantity: string; newName: string; ratio: string }>
  >({});

  const voice = useVoiceControl({
    enabled: voiceWakeEnabled || showChefNanoModal,
    onAskChefNano: (rawTranscript) => {
      if (!showChefNanoModal) {
        setInitialVoiceQuery(rawTranscript || '');
        setShowChefNanoModal(true);
      }
    },
    onTranscriptChange: (text) => {
      if (
        !showChefNanoModal &&
        /\b(ei chef|oi chef|ola chef|ei chefe|oi chefe|ola chefe|chef nano|chefe nano|ei nano|oi nano|trocar|substituir)\b/i.test(
          text
        )
      ) {
        setInitialVoiceQuery(text);
        setShowChefNanoModal(true);
      }
    },
  });

  const areIngredientsRelated = (a: string, b: string): boolean => {
    if (!a || !b) return false;
    if (a.includes(b) || b.includes(a)) return true;
    const groups = [
      ['mandioca', 'mandioquinha', 'baroa', 'aipim', 'macaxeira'],
      ['curcuma', 'acafrao'],
      ['shoyu', 'soja', 'aminos'],
      ['salsinha', 'cebolinha', 'cheiro-verde', 'cheiro verde', 'coentro', 'ervas'],
      ['ovo', 'ovos', 'clara', 'gema'],
      ['cogumelo', 'cogumelos', 'shimeji', 'paris'],
    ];
    return groups.some(
      (grp) => grp.some((k) => a.includes(k)) && grp.some((k) => b.includes(k))
    );
  };

  const handleApplySubstitution = (originalIngredientName: string, option: SubstitutionOption) => {
    if (!recipe) return;
    const normTarget = originalIngredientName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    let matchedIdx = -1;
    const updatedIngredients = (recipe.ingredients || []).map((ing, idx) => {
      const priorOrig = swappedDetails[idx]?.originalName || ing.name;
      const normOriginal = priorOrig
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
      const normCurrent = ing.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

      if (
        matchedIdx === -1 &&
        (areIngredientsRelated(normOriginal, normTarget) ||
          areIngredientsRelated(normCurrent, normTarget))
      ) {
        matchedIdx = idx;
        const baseQuantity = swappedDetails[idx]?.originalQuantity || ing.quantity;
        return {
          ...ing,
          name: option.name,
          quantity: baseQuantity,
        };
      }
      return ing;
    });

    if (matchedIdx !== -1) {
      const origName = swappedDetails[matchedIdx]?.originalName || recipe.ingredients[matchedIdx].name;
      const origQty = swappedDetails[matchedIdx]?.originalQuantity || recipe.ingredients[matchedIdx].quantity;
      setSwappedDetails((prev) => ({
        ...prev,
        [matchedIdx]: {
          originalName: origName,
          originalQuantity: origQty,
          newName: option.name,
          ratio: option.ratio,
        },
      }));
      setRecipe({ ...recipe, ingredients: updatedIngredients });
    }
  };

  const handleUndoSubstitution = (originalIngredientName: string) => {
    if (!recipe) return;
    const normTarget = originalIngredientName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    let undoIdx = -1;
    for (const [idxStr, detail] of Object.entries(swappedDetails)) {
      const normOrig = detail.originalName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
      if (normOrig.includes(normTarget) || normTarget.includes(normOrig)) {
        undoIdx = Number(idxStr);
        break;
      }
    }

    if (undoIdx !== -1 && swappedDetails[undoIdx]) {
      const restored = swappedDetails[undoIdx];
      const updatedIngredients = (recipe.ingredients || []).map((ing, idx) =>
        idx === undoIdx
          ? { ...ing, name: restored.originalName, quantity: restored.originalQuantity }
          : ing
      );
      setSwappedDetails((prev) => {
        const next = { ...prev };
        delete next[undoIdx];
        return next;
      });
      setRecipe({ ...recipe, ingredients: updatedIngredients });
    }
  };

  const swappedSummaryList = useMemo(
    () =>
      Object.values(swappedDetails).map((d) => ({
        originalName: d.originalName,
        newName: d.newName,
        ratio: d.ratio,
      })),
    [swappedDetails]
  );
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    buttonText?: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onClose?: () => void;
  }>({
    visible: false,
    message: '',
  });

  // Animação interativa da colher mexendo a panela ao iniciar o preparo
  const spoonRotateAnim = useRef(new Animated.Value(0)).current;
  const spoonScaleAnim = useRef(new Animated.Value(1)).current;
  const [isStartingCooking, setIsStartingCooking] = useState(false);

  const handleStartCooking = () => {
    if (isStartingCooking || !recipe) return;
    setIsStartingCooking(true);

    // Efeito de mexer a colher vigorosamente na panela antes de redirecionar
    Animated.parallel([
      Animated.sequence([
        Animated.timing(spoonScaleAnim, {
          toValue: 0.88,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.spring(spoonScaleAnim, {
          toValue: 1.18,
          friction: 3,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(spoonScaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(spoonRotateAnim, {
          toValue: -30,
          duration: 90,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(spoonRotateAnim, {
          toValue: 34,
          duration: 110,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(spoonRotateAnim, {
          toValue: -24,
          duration: 90,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(spoonRotateAnim, {
          toValue: 18,
          duration: 90,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(spoonRotateAnim, {
          toValue: 0,
          duration: 90,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      navigation.navigate('CookingMode', { recipeId: recipe.id, recipe });
      setTimeout(() => {
        setIsStartingCooking(false);
      }, 500);
    });
  };

  const spoonRotation = spoonRotateAnim.interpolate({
    inputRange: [-45, 45],
    outputRange: ['-45deg', '45deg'],
  });

  const allImages: string[] = useMemo(() => {
    if (!recipe) return [];
    const list = [recipe.imageUrl, ...(recipe.images || [])]
      .map((url) => resolveMediaUrl(url))
      .filter((url): url is string => Boolean(url));
    return Array.from(new Set(list));
  }, [recipe]);

  const mediaSlides = useMemo(() => {
    if (!recipe) return [] as Array<{ type: 'image' | 'video'; url: string; label: string; posterUrl: string | null }>;
    const seen = new Set<string>();
    const slides: Array<{ type: 'image' | 'video'; url: string; label: string; posterUrl: string | null }> = [];

    for (const url of allImages) {
      if (seen.has(url)) continue;
      seen.add(url);
      const count = slides.filter((s) => s.type === 'image').length;
      slides.push({
        type: 'image',
        url,
        label: `Foto ${count + 1}`,
        posterUrl: url,
      });
    }

    const poster = allImages[0] || null;
    const hasZeroBasedStep = (recipe.steps || []).some((step) => step.order === 0);
    const videoCandidates: Array<{ raw?: string | null; label: string }> = [
      { raw: recipe.videoUrl, label: 'Vídeo Principal' },
      ...(recipe.videos || []).map((raw, idx) => ({ raw, label: `Vídeo ${idx + 2}` })),
      ...(recipe.steps || []).map((step, idx) => ({
        raw: step.videoUrl,
        label: `Passo ${!hasZeroBasedStep && step.order > 0 ? step.order : idx + 1}`,
      })),
    ];

    for (const candidate of videoCandidates) {
      const resolved = resolveMediaUrl(candidate.raw);
      if (!resolved || seen.has(resolved)) continue;
      seen.add(resolved);
      slides.push({
        type: 'video',
        url: resolved,
        label: candidate.label,
        posterUrl: poster,
      });
    }

    return slides;
  }, [recipe, allImages]);

  useEffect(() => {
    setSelectedMediaIndex(0);
    mediaListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [recipe?.id]);

  const scrollToMediaIndex = (targetIdx: number) => {
    const bounded = Math.max(0, Math.min(mediaSlides.length - 1, targetIdx));
    setSelectedMediaIndex(bounded);
    mediaListRef.current?.scrollToIndex({ index: bounded, animated: true });
  };

  const handleOpenVideo = (url?: string | null, label?: string) => {
    const resolved = resolveMediaUrl(url);
    if (!resolved) {
      setAlertConfig({
        visible: true,
        title: 'Vídeo Indisponível',
        message: 'Não foi possível carregar o endereço deste vídeo.',
        buttonText: 'Entendido',
        variant: 'info',
        onClose: closeAlert,
      });
      return;
    }

    // Pausa voz se estiver lendo passo antes de abrir o vídeo
    if (voice.isSpeaking) {
      voice.stopSpeaking();
    }

    setVideoPlayerState({
      url: resolved,
      title: label || recipe?.title || 'Vídeo da Receita',
    });
  };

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
    setEditingReview(myReview);
    setShowReviewModal(true);
  };

  const loadReviews = async () => {
    try {
      setLoadingReviews(true);
      const summary = await api.reviews.getSummary(recipeId);
      setReviewsSummary(summary);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              averageRating: summary.averageRating,
              totalReviews: summary.totalReviews,
            }
          : prev
      );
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

  const loadRecipeAndDetails = useCallback(async () => {
    let data: Recipe | null = null;
    try {
      try {
        data = await api.recipes.getById(recipeId);
      } catch (fetchErr) {
        try {
          const aiRecipe = await api.ai.getRecipe(recipeId);
          if (aiRecipe) {
            data = {
              id: aiRecipe.id,
              title: aiRecipe.title,
              description: aiRecipe.description,
              difficultyLevel: aiRecipe.difficultyLevel || 'BEGINNER',
              estimatedTimeMinutes: aiRecipe.estimatedTimeMinutes || 20,
              servings: 2,
              imageUrl: null,
              images: [],
              tags: aiRecipe.tags || ['IA Tempera', 'Geladeira Inteligente'],
              isOfficial: false,
              authorName: 'Chef Nano (IA)',
              nutrition: aiRecipe.nutrition,
              ingredients: (aiRecipe.ingredients || []).map((i) => ({
                name: i.name,
                quantity: i.quantity || 'A gosto',
              })),
              steps: (aiRecipe.steps || []).map((s, idx) => ({
                order: idx + 1,
                instruction: s.instruction,
                estimatedTimeMinutes: s.estimatedTimeMinutes || 5,
              })),
              createdBy: aiRecipe.createdBy,
              createdAt: aiRecipe.createdAt,
              updatedAt: aiRecipe.updatedAt,
            };
          }
        } catch {
          throw fetchErr;
        }
      }
      if (!data) throw new Error('Receita não encontrada.');
      setRecipe(data);
      if (!hasCustomDefaultPortionsRef.current) {
        setPortions((prev) => (prev > 0 ? prev : Math.max(1, Number(data?.servings) || 2)));
      }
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
  }, [recipeId]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    if (preferredUserPortions !== null) {
      hasCustomDefaultPortionsRef.current = true;
      setPortions(preferredUserPortions);
    } else if (isGuest) {
      hasCustomDefaultPortionsRef.current = false;
      setPortions(0);
      AsyncStorage.getItem(GUEST_SURVEY_STORAGE_KEY)
        .then((raw) => {
          if (!active || !raw) return;
          const parsed = JSON.parse(raw) as { portions?: number };
          if (parsed?.portions && Number(parsed.portions) >= 1) {
            hasCustomDefaultPortionsRef.current = true;
            setPortions(Math.max(1, Math.round(Number(parsed.portions))));
          }
        })
        .catch(() => {});
    } else {
      hasCustomDefaultPortionsRef.current = false;
      setPortions(0);
    }

    loadRecipeAndDetails().then(() => {});
    loadReviews();

    if (isAuthenticated && !isGuest) {
      api.favorites
        .getStatus(recipeId)
        .then((res) => {
          if (active) setIsFavorite(Boolean(res.isFavorite));
        })
        .catch(() => {
          if (active) setIsFavorite(false);
        });
    } else {
      setIsFavorite(false);
    }

    return () => {
      active = false;
    };
  }, [recipeId, isAuthenticated, isGuest, preferredUserPortions, loadRecipeAndDetails]);

  useFocusEffect(
    useCallback(() => {
      if (Object.keys(swappedDetails).length === 0) {
        loadRecipeAndDetails();
      }
      loadReviews();
    }, [loadRecipeAndDetails, swappedDetails])
  );

  const handleToggleFavorite = async () => {
    if (togglingFavorite || !recipe) return;
    if (isGuest || !isAuthenticated) {
      setAlertConfig({
        visible: true,
        title: 'Entre para Salvar Receitas',
        message: 'Crie uma conta gratuita ou faça login para salvar receitas em Pratos Salvos.',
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

    const previous = isFavorite;
    setIsFavorite(!previous);
    setTogglingFavorite(true);
    try {
      const res = await api.favorites.toggle(recipe.id);
      setIsFavorite(Boolean(res.isFavorite));
    } catch {
      setIsFavorite(previous);
      setAlertConfig({
        visible: true,
        title: 'Ops!',
        message: 'Não foi possível salvar esta receita agora.',
        buttonText: 'Entendi!',
        variant: 'confused',
        onClose: closeAlert,
      });
    } finally {
      setTogglingFavorite(false);
    }
  };

  const canDelete = Boolean(
    !isGuest &&
      isAuthenticated &&
      user &&
      recipe &&
      (user.role === 'ADMIN' ||
        (recipe.createdBy && recipe.createdBy === user.uid))
  );

  const handleEditRecipe = () => {
    if (!recipe) return;
    navigation.navigate('CreateRecipe', { recipeId: recipe.id });
  };

  const handleSendToShoppingList = async () => {
    if (!recipe || sendingToShoppingList) return;
    if (isGuest || !isAuthenticated) {
      setAlertConfig({
        visible: true,
        title: 'Entre para Usar a Lista',
        message:
          'Faça login ou crie sua conta gratuita para enviar os ingredientes proporcionais diretamente para sua Lista de Compras.',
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

    const baseServings = recipe.servings || 2;
    const missingIngredients = (recipe.ingredients || []).filter((_, idx) => !checkedIngredients[idx]);

    if (missingIngredients.length === 0) {
      setAlertConfig({
        visible: true,
        title: 'Tudo Já em Casa!',
        message:
          'Todos os ingredientes já estão marcados como disponíveis. Desmarque os que deseja comprar antes de enviar.',
        buttonText: 'Entendi',
        variant: 'info',
        onClose: closeAlert,
      });
      return;
    }

    const scaledIngredients = missingIngredients.map((ing) => ({
      name: ing.name,
      quantity: scaleIngredientQuantity(ing.quantity, baseServings, portions),
    }));

    try {
      setSendingToShoppingList(true);
      await api.shoppingList.addRecipe({
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        ingredients: scaledIngredients,
      });
      setAlertConfig({
        visible: true,
        title: 'Lista Atualizada!',
        message: `Os ${scaledIngredients.length} ingredientes de "${recipe.title}" (${portions} ${
          portions === 1 ? 'porção' : 'porções'
        }) foram enviados para sua Lista de Compras.`,
        buttonText: 'Ótimo!',
        variant: 'success',
        onClose: closeAlert,
      });
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'exportar');
      setAlertConfig({
        visible: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        onClose: closeAlert,
      });
    } finally {
      setSendingToShoppingList(false);
    }
  };

  const syncSummaryAndRecipeRating = (nextSummary: ReviewsSummary | null) => {
    setReviewsSummary(nextSummary);
    setRecipe((prev) =>
      prev
        ? {
            ...prev,
            averageRating: nextSummary?.averageRating ?? 0,
            totalReviews: nextSummary?.totalReviews ?? 0,
          }
        : prev
    );
  };

  const handleDeleteReview = (rev: Review) => {
    if (!recipe) return;
    const isOwn = Boolean(user?.uid && rev.userId === user.uid);
    setAlertConfig({
      visible: true,
      title: 'Excluir Avaliação?',
      message: isOwn
        ? 'Tem certeza que deseja apagar sua avaliação desta receita?'
        : `Tem certeza que deseja excluir a avaliação de "${rev.userDisplayName || 'membro'}"?`,
      buttonText: 'Excluir',
      variant: 'angry',
      secondaryButtonText: 'Cancelar',
      onSecondaryPress: closeAlert,
      onClose: async () => {
        closeAlert();
        try {
          await api.reviews.delete(recipe.id, rev.userId);
          if (isOwn || myReview?.id === rev.id) {
            setMyReview(null);
          }
          if (reviewsSummary) {
            const remaining = (reviewsSummary.reviews || []).filter(
              (r) => !(r.userId === rev.userId || (rev.id && r.id === rev.id))
            );
            const nextTotal = Math.max(0, (reviewsSummary.totalReviews || remaining.length + 1) - 1);
            let nextAvg = 0;
            if (nextTotal > 0) {
              const prevTotal = reviewsSummary.totalReviews || remaining.length + 1;
              const sumRatings = (reviewsSummary.averageRating || 0) * prevTotal - Number(rev.rating || 0);
              nextAvg = Math.max(0, Math.round((sumRatings / nextTotal) * 10) / 10);
            }
            syncSummaryAndRecipeRating({
              ...reviewsSummary,
              totalReviews: nextTotal,
              averageRating: nextAvg,
              reviews: remaining,
            });
          }
          await loadReviews();
        } catch (err: any) {
          setAlertConfig({
            visible: true,
            title: 'Erro ao Excluir',
            message: sanitizeErrorMessage(err, 'Não foi possível excluir a avaliação agora.', 'avaliar'),
            buttonText: 'Entendi',
            variant: 'angry',
            onClose: closeAlert,
          });
        }
      },
    });
  };

  const handleDeleteRecipe = () => {
    if (!recipe || isDeleting) return;
    setAlertConfig({
      visible: true,
      title: 'Apagar receita?',
      message: `Tem certeza que deseja apagar "${recipe.title}"? Essa ação não pode ser desfeita.`,
      buttonText: 'Apagar',
      variant: 'angry',
      secondaryButtonText: 'Cancelar',
      onSecondaryPress: closeAlert,
      onClose: async () => {
        closeAlert();
        setIsDeleting(true);
        try {
          await api.recipes.delete(recipe.id);
          navigation.navigate('Main', { screen: 'FeedTab' });
        } catch (err: any) {
          const friendly = getFriendlyErrorMessage(err, 'remover');
          setAlertConfig({
            visible: true,
            title: friendly.title,
            message: friendly.message,
            buttonText: friendly.buttonText,
            variant: 'angry',
            onClose: closeAlert,
          });
        } finally {
          setIsDeleting(false);
        }
      },
    });
  };

  const toggleIngredientCheck = (idx: number) => {
    setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleBack = () => {
    const routes = navigation.getState?.()?.routes;
    const prevRoute = Array.isArray(routes) && routes.length >= 2 ? routes[routes.length - 2] : null;
    if (navigation.canGoBack() && prevRoute?.name !== 'CookingMode') {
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
    <SafeAreaView
      testID="recipe-detail-screen"
      style={[styles.container, { backgroundColor: a11yColors.background }]}
    >
      {/* Barra Superior */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <TouchableOpacity
          testID="recipe-detail-back"
          style={[
            styles.circleBtn,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
          ]}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <CloseIcon size={18} color={a11yColors.textPrimary} />
        </TouchableOpacity>
        <Text
          style={[
            styles.topBarTitle,
            { color: a11yColors.textPrimary, fontSize: scaleFont(16) },
          ]}
          numberOfLines={1}
        >
          {recipe.title}
        </Text>
        <View style={styles.topBarActions}>
          {canDelete && (
            <>
              <TouchableOpacity
                testID="recipe-detail-edit-button"
                style={[
                  styles.circleBtn,
                  styles.circleBtnEdit,
                  highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
                ]}
                onPress={handleEditRecipe}
                activeOpacity={0.7}
                accessibilityLabel="Editar receita"
              >
                <EditIcon size={17} color={highContrastMode ? '#FDE68A' : '#0C0A09'} />
              </TouchableOpacity>
              <TouchableOpacity
                testID="recipe-detail-delete-button"
                style={[
                  styles.circleBtn,
                  styles.circleBtnDelete,
                  highContrastMode && { backgroundColor: '#2A1215', borderColor: '#F87171' },
                ]}
                onPress={handleDeleteRecipe}
                disabled={isDeleting}
                activeOpacity={0.7}
                accessibilityLabel="Apagar receita"
              >
                <TrashIcon size={17} color={highContrastMode ? '#FCA5A5' : '#DC2626'} />
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity
            testID="recipe-detail-favorite"
            style={[
              styles.circleBtn,
              highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              isFavorite && styles.circleBtnFavorite,
              highContrastMode && isFavorite && { backgroundColor: '#2A1215', borderColor: '#F87171' },
            ]}
            onPress={handleToggleFavorite}
            disabled={togglingFavorite}
            activeOpacity={0.7}
            accessibilityLabel={isFavorite ? 'Remover dos Pratos Salvos' : 'Salvar receita'}
          >
            <HeartIcon size={17} color={isFavorite ? (highContrastMode ? '#F87171' : '#DC2626') : a11yColors.textPrimary} filled={isFavorite} />
          </TouchableOpacity>
          <TouchableOpacity
            testID="recipe-detail-review-button"
            style={[
              styles.circleBtn,
              highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              myReview && styles.circleBtnRated,
              highContrastMode && myReview && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
            ]}
            onPress={handleOpenReviewModal}
            activeOpacity={0.7}
            accessibilityLabel={myReview ? 'Editar avaliação da receita' : 'Avaliar receita'}
          >
            <StarIcon
              size={18}
              color={myReview ? (highContrastMode ? '#FED74C' : '#F57820') : a11yColors.textPrimary}
              filled={Boolean(myReview)}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Carrossel Deslizável de Fotos e Vídeos + Badges */}
        <View
          style={styles.imageCard}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (w > 0 && w !== heroWidth) setHeroWidth(w);
          }}
        >
          <View style={styles.carouselWrapper}>
            {mediaSlides.length > 0 ? (
              <FlatList
                ref={mediaListRef}
                data={mediaSlides}
                keyExtractor={(item, idx) => `${item.type}-${item.url}-${idx}`}
                horizontal
                pagingEnabled
                bounces={false}
                decelerationRate="fast"
                showsHorizontalScrollIndicator={false}
                snapToInterval={heroWidth}
                snapToAlignment="start"
                getItemLayout={(_, index) => ({
                  length: heroWidth,
                  offset: heroWidth * index,
                  index,
                })}
                onMomentumScrollEnd={(e) => {
                  if (heroWidth <= 0) return;
                  const nextIdx = Math.round(e.nativeEvent.contentOffset.x / heroWidth);
                  setSelectedMediaIndex(Math.max(0, Math.min(mediaSlides.length - 1, nextIdx)));
                }}
                onScrollToIndexFailed={({ index }) => {
                  mediaListRef.current?.scrollToOffset({ offset: index * heroWidth, animated: true });
                }}
                renderItem={({ item }) =>
                  item.type === 'image' ? (
                    <Image
                      source={{ uri: item.url }}
                      style={{ width: heroWidth, height: 260 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <TouchableOpacity
                      testID="recipe-detail-video-button"
                      activeOpacity={0.9}
                      onPress={() => handleOpenVideo(item.url, `${recipe.title} · ${item.label}`)}
                      style={[styles.videoSlideBox, { width: heroWidth, height: 260 }]}
                    >
                      {item.posterUrl ? (
                        <Image
                          source={{ uri: item.posterUrl }}
                          style={styles.videoSlidePoster}
                          resizeMode="cover"
                        />
                      ) : null}
                      <View style={styles.videoSlideScrim} />
                      <View style={styles.videoSlideCenter}>
                        <View style={styles.videoSlidePlayCircle}>
                          <PlayIcon size={28} color="#0C0A09" />
                        </View>
                        <View style={styles.videoSlideBadge}>
                          <Text style={styles.videoSlideBadgeText}>
                            {item.label} · Toque para assistir
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  )
                }
              />
            ) : (
              <View style={[styles.recipeHeroImage, styles.imagePlaceholder]}>
                <ChefHatIcon size={48} color="#0C0A09" />
              </View>
            )}

            {/* Setas laterais rápidas */}
            {mediaSlides.length > 1 && selectedMediaIndex > 0 && (
              <TouchableOpacity
                style={[styles.carouselArrowBtn, styles.carouselArrowLeft]}
                onPress={() => scrollToMediaIndex(selectedMediaIndex - 1)}
                activeOpacity={0.85}
                accessibilityLabel="Mídia anterior"
              >
                <Text style={styles.carouselArrowText}>‹</Text>
              </TouchableOpacity>
            )}
            {mediaSlides.length > 1 && selectedMediaIndex < mediaSlides.length - 1 && (
              <TouchableOpacity
                style={[styles.carouselArrowBtn, styles.carouselArrowRight]}
                onPress={() => scrollToMediaIndex(selectedMediaIndex + 1)}
                activeOpacity={0.85}
                accessibilityLabel="Próxima mídia"
              >
                <Text style={styles.carouselArrowText}>›</Text>
              </TouchableOpacity>
            )}

            {/* Indicador contador no topo direito */}
            {mediaSlides.length > 1 && (
              <View style={styles.galleryBadge}>
                {mediaSlides[selectedMediaIndex]?.type === 'video' ? (
                  <PlayIcon size={11} color="#FED74C" />
                ) : (
                  <CameraIcon size={12} color="#FFFFFF" />
                )}
                <Text style={styles.galleryBadgeText}>
                  {selectedMediaIndex + 1}/{mediaSlides.length}
                  {mediaSlides[selectedMediaIndex]?.type === 'video'
                    ? ` · ${mediaSlides[selectedMediaIndex]?.label}`
                    : ''}
                </Text>
              </View>
            )}

            {/* Bolinhas de paginação na base da mídia */}
            {mediaSlides.length > 1 && (
              <View style={styles.dotsRow}>
                {mediaSlides.map((slide, idx) => {
                  const isActive = idx === selectedMediaIndex;
                  return (
                    <TouchableOpacity
                      key={`dot-${idx}`}
                      onPress={() => scrollToMediaIndex(idx)}
                      style={[
                        styles.dotItem,
                        slide.type === 'video' && styles.dotItemVideo,
                        isActive && styles.dotItemActive,
                      ]}
                      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                    />
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.heroMetaFooter}>
            <View style={styles.heroBadge}>
              <ClockIcon size={14} color="#0C0A09" />
              <Text style={styles.heroBadgeText}>{recipe.estimatedTimeMinutes} min</Text>
            </View>
            {recipe.nutrition?.calories ? (
              <View style={styles.heroBadge}>
                <FlameIcon size={14} color="#0C0A09" />
                <Text style={styles.heroBadgeText}>{recipe.nutrition.calories}</Text>
              </View>
            ) : null}
            <View style={[styles.heroBadge, { backgroundColor: '#FED74C' }]}>
              <ChefHatIcon size={14} color="#0C0A09" />
              <Text style={styles.heroBadgeText}>{formatDifficulty(recipe.difficultyLevel)}</Text>
            </View>
            <View style={styles.heroBadge}>
              <StarIcon size={13} color="#F57820" />
              <Text style={styles.heroBadgeText}>
                {recipe.totalReviews && recipe.totalReviews > 0
                  ? `${Number(recipe.averageRating || 0).toFixed(1)} (${recipe.totalReviews})`
                  : 'Sem avaliações'}
              </Text>
            </View>
          </View>
        </View>

        {/* Miniaturas da Galeria (Fotos e Vídeos) */}
        {mediaSlides.length > 1 && (
          <View style={styles.galleryStripWrapper}>
            <Text style={styles.galleryTitle}>Galeria · Fotos e Vídeos ({mediaSlides.length})</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.galleryStripContent}
            >
              {mediaSlides.map((slide, idx) => {
                const isSelected = idx === selectedMediaIndex;
                return (
                  <TouchableOpacity
                    key={`thumb-${idx}`}
                    testID={slide.type === 'video' ? 'recipe-detail-video-thumb' : undefined}
                    style={[styles.galleryThumbCard, isSelected && styles.galleryThumbCardActive]}
                    onPress={() => {
                      scrollToMediaIndex(idx);
                      if (slide.type === 'video') {
                        handleOpenVideo(slide.url, `${recipe.title} · ${slide.label}`);
                      }
                    }}
                    activeOpacity={0.75}
                  >
                    {slide.type === 'image' ? (
                      <Image source={{ uri: slide.url }} style={styles.galleryThumbImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.galleryThumbVideoBox}>
                        {slide.posterUrl ? (
                          <Image
                            source={{ uri: slide.posterUrl }}
                            style={[styles.galleryThumbImg, { opacity: 0.45 }]}
                            resizeMode="cover"
                          />
                        ) : null}
                        <View style={styles.galleryThumbPlayPill}>
                          <PlayIcon size={12} color="#0C0A09" />
                        </View>
                        <Text style={styles.galleryThumbVideoLabel} numberOfLines={1}>
                          Vídeo
                        </Text>
                      </View>
                    )}
                    {isSelected && <View style={styles.galleryThumbActiveIndicator} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Título & Descrição */}
        <View
          style={[
            styles.detailsCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text style={[styles.recipeTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(22) }]}>
            {recipe.title}
          </Text>
          <Text style={[styles.recipeDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(14) }]}>
            {recipe.description}
          </Text>

          {/* Tags de Inclusão e Alérgenos */}
          <View style={styles.tagsRow}>
            {Array.from(
              new Set((recipe.tags || []).map(formatMobileRecipeTag).filter(Boolean))
            ).map((tag, i) => (
              <View
                key={i}
                style={[
                  styles.tagChip,
                  highContrastMode && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                ]}
              >
                <Text style={[styles.tagChipText, highContrastMode && { color: '#BBF7D0' }]}>{tag}</Text>
              </View>
            ))}
          </View>

          {canDelete && (
            <View style={styles.manageRecipeRow}>
              <TouchableOpacity
                style={styles.manageEditBtn}
                onPress={handleEditRecipe}
                activeOpacity={0.85}
              >
                <EditIcon size={15} color="#0C0A09" />
                <Text style={styles.manageEditBtnText}>Editar Receita</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.manageDeleteBtn}
                onPress={handleDeleteRecipe}
                disabled={isDeleting}
                activeOpacity={0.85}
              >
                <TrashIcon size={15} color="#DC2626" />
                <Text style={styles.manageDeleteBtnText}>Excluir Receita</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Botão de Ação CTA: Modo Cozinha Hands-Free com Colher Animada */}
          <TouchableOpacity
            testID="recipe-detail-cook-button"
            style={[styles.ctaCookingBtn, isStartingCooking && styles.ctaCookingBtnActive]}
            onPress={handleStartCooking}
            activeOpacity={0.88}
            disabled={isStartingCooking}
            accessibilityLabel="Iniciar Modo Cozinha Hands-Free por voz e gestos"
          >
            <View style={styles.ctaIconBox}>
              <Animated.View
                style={{
                  transform: [
                    { scale: spoonScaleAnim },
                    { rotate: spoonRotation },
                  ],
                }}
              >
                <CookingSpoonIcon size={28} color="#0C0A09" />
              </Animated.View>
            </View>
            <View style={styles.ctaTextBox}>
              <View style={styles.ctaTitleRow}>
                <Text style={styles.ctaTitle}>Modo Cozinha</Text>
                <View style={styles.ctaHandsFreeBadge}>
                  <Text style={styles.ctaHandsFreeBadgeText}>HANDS-FREE</Text>
                </View>
              </View>
              <Text style={styles.ctaSub}>
                Passo a passo por voz e gestos — sem tocar na tela
              </Text>
            </View>
            <View style={styles.ctaArrowCircle}>
              <ArrowRightIcon size={16} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          {/* Card / Botão IA: Trocar Ingredientes por Voz ou Toque */}
          <View style={styles.chefNanoTriggerCard}>
            <TouchableOpacity
              style={styles.chefNanoTriggerMain}
              onPress={() => {
                setInitialVoiceQuery('');
                setShowChefNanoModal(true);
              }}
              activeOpacity={0.85}
              accessibilityLabel="Abrir assistente Chef Nano para trocar ingredientes desta receita com IA"
            >
              <View style={styles.chefNanoIconBox}>
                <SparklesIcon size={20} color="#0C0A09" />
              </View>
              <View style={styles.chefNanoTextBox}>
                <View style={styles.chefNanoTitleRow}>
                  <Text style={styles.chefNanoTitle}>Trocar Ingredientes com IA</Text>
                  <View style={styles.chefNanoAiBadge}>
                    <Text style={styles.chefNanoAiBadgeText}>CHEF NANO</Text>
                  </View>
                </View>
                <Text style={styles.chefNanoSub}>
                  {voice.isListening
                    ? 'Diga "Ei Chef Nano" (ou "Trocar ingrediente") para substituir por voz'
                    : 'Toque para adaptar ingredientes desta receita'}
                </Text>
                {voice.transcript ? (
                  <Text style={styles.chefNanoTranscriptPreview} numberOfLines={1}>
                    Ouvindo: "{voice.transcript}"
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.chefNanoMicToggle,
                voice.isListening && styles.chefNanoMicToggleActive,
              ]}
              onPress={() => {
                const next = !voiceWakeEnabled;
                setVoiceWakeEnabled(next);
                if (next) {
                  voice.startListening();
                } else {
                  voice.stopListening();
                }
              }}
              accessibilityLabel="Ativar ou desativar escuta de voz Ei Chef Nano"
            >
              <MicrophoneIcon size={16} color={voice.isListening ? '#FFFFFF' : '#0C0A09'} />
              <Text
                style={[
                  styles.chefNanoMicToggleText,
                  voice.isListening && { color: '#FFFFFF' },
                ]}
              >
                {voice.isListening ? 'VOZ ON' : 'VOZ OFF'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Abas: Ingredientes vs Nutrição */}
        <View
          style={[
            styles.tabsCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <View style={[styles.tabsSwitch, highContrastMode && { borderBottomColor: a11yColors.border }]}>
            <TouchableOpacity
              testID="recipe-detail-tab-ingredients"
              style={[
                styles.tabSwitchBtn,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted },
                activeTab === 'ingredients' && styles.tabSwitchBtnActive,
                highContrastMode && activeTab === 'ingredients' && { backgroundColor: '#FED74C' },
              ]}
              onPress={() => setActiveTab('ingredients')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabSwitchText,
                  highContrastMode && { color: a11yColors.textPrimary },
                  activeTab === 'ingredients' && styles.tabSwitchTextActive,
                  highContrastMode && activeTab === 'ingredients' && { color: '#09090B' },
                ]}
              >
                Ingredientes ({recipe.ingredients?.length || 0})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              testID="recipe-detail-tab-nutrition"
              style={[
                styles.tabSwitchBtn,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted },
                activeTab === 'nutrition' && styles.tabSwitchBtnActive,
                highContrastMode && activeTab === 'nutrition' && { backgroundColor: '#FED74C' },
              ]}
              onPress={() => setActiveTab('nutrition')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabSwitchText,
                  highContrastMode && { color: a11yColors.textPrimary },
                  activeTab === 'nutrition' && styles.tabSwitchTextActive,
                  highContrastMode && activeTab === 'nutrition' && { color: '#09090B' },
                ]}
              >
                Tabela Nutricional
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'ingredients' ? (
            <View style={styles.ingredientsList}>
              <View
                style={[
                  styles.portionsControlBar,
                  highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                ]}
              >
                <Text style={[styles.portionsLabel, { color: a11yColors.textPrimary }]}>Rendimento:</Text>
                <View style={styles.portionsStepper}>
                  <TouchableOpacity
                    style={styles.portionBtn}
                    onPress={() => setPortions((p) => Math.max(1, p - 1))}
                    activeOpacity={0.75}
                    accessibilityLabel="Diminuir porções"
                  >
                    <Text style={styles.portionBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={[styles.portionValueText, { color: a11yColors.textPrimary }]}>
                    {portions} {portions === 1 ? 'porção' : 'porções'}
                  </Text>
                  <TouchableOpacity
                    style={styles.portionBtn}
                    onPress={() => setPortions((p) => p + 1)}
                    activeOpacity={0.75}
                    accessibilityLabel="Aumentar porções"
                  >
                    <Text style={styles.portionBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.ingredientsHeaderRow}>
                <Text style={[styles.checklistTip, { color: a11yColors.textSecondary }]}>
                  Marque os itens disponíveis ou substitua com IA:
                </Text>
              </View>
              {recipe.ingredients?.map((ing, idx) => {
                const isChecked = !!checkedIngredients[idx];
                const replacedDetail = swappedDetails[idx];
                const scaledQty = scaleIngredientQuantity(
                  ing.quantity,
                  recipe.servings || 2,
                  portions
                );
                return (
                  <View
                    key={idx}
                    style={[
                      styles.ingItem,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                      isChecked && styles.ingItemChecked,
                      highContrastMode && isChecked && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                      replacedDetail ? styles.ingItemSwapped : null,
                      highContrastMode && replacedDetail ? { backgroundColor: '#261C0A', borderColor: '#FBBF24' } : null,
                    ]}
                  >
                    <TouchableOpacity
                      testID={`recipe-ingredient-check-${idx}`}
                      style={styles.ingCheckArea}
                      onPress={() => toggleIngredientCheck(idx)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                        {isChecked && <CheckIcon size={12} color="#0C0A09" />}
                      </View>
                      <View style={styles.ingInfoColumn}>
                        <Text
                          style={[
                            styles.ingName,
                            { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
                            isChecked && styles.ingNameChecked,
                            highContrastMode && isChecked && { color: a11yColors.textSecondary },
                          ]}
                          numberOfLines={2}
                        >
                          {ing.name}
                        </Text>
                        {replacedDetail ? (
                          <View style={styles.swappedBadge}>
                            <Text style={styles.swappedBadgeText} numberOfLines={2}>
                              Substituto de {replacedDetail.originalName} ({replacedDetail.ratio})
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.ingQty, { color: a11yColors.textSecondary }]} numberOfLines={1}>
                        {scaledQty}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.swapIngQuickBtn,
                        highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                        replacedDetail ? styles.swapIngQuickBtnReplaced : null,
                      ]}
                      onPress={() => {
                        setInitialVoiceQuery(
                          replacedDetail ? replacedDetail.originalName : ing.name
                        );
                        setShowChefNanoModal(true);
                      }}
                      accessibilityLabel={`Substituir ${ing.name} com IA`}
                    >
                      <Text
                        style={[
                          styles.swapIngQuickBtnText,
                          highContrastMode && { color: a11yColors.textPrimary },
                          replacedDetail ? styles.swapIngQuickBtnTextReplaced : null,
                        ]}
                      >
                        {replacedDetail ? 'Ajustar' : 'Trocar'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}

              <TouchableOpacity
                testID="recipe-detail-send-shopping"
                style={[styles.shoppingExportBtn, sendingToShoppingList && styles.shoppingExportBtnDisabled]}
                onPress={handleSendToShoppingList}
                disabled={sendingToShoppingList}
                activeOpacity={0.85}
              >
                {sendingToShoppingList ? (
                  <ActivityIndicator size="small" color="#0C0A09" />
                ) : (
                  <ShoppingCartIcon size={17} color="#0C0A09" />
                )}
                <Text style={styles.shoppingExportBtnText}>
                  {sendingToShoppingList ? 'Enviando...' : 'Enviar para Lista de Compras'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.nutritionGrid}>
              <View style={[styles.nutriCard, highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border }]}>
                <Text style={[styles.nutriValue, { color: a11yColors.textPrimary }]}>{recipe.nutrition?.calories || '—'}</Text>
                <Text style={[styles.nutriLabel, { color: a11yColors.textSecondary }]}>Calorias</Text>
              </View>
              <View style={[styles.nutriCard, highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border }]}>
                <Text style={[styles.nutriValue, { color: a11yColors.textPrimary }]}>{recipe.nutrition?.carbs || '—'}</Text>
                <Text style={[styles.nutriLabel, { color: a11yColors.textSecondary }]}>Carboidratos</Text>
              </View>
              <View style={[styles.nutriCard, highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border }]}>
                <Text style={[styles.nutriValue, { color: a11yColors.textPrimary }]}>{recipe.nutrition?.protein || '—'}</Text>
                <Text style={[styles.nutriLabel, { color: a11yColors.textSecondary }]}>Proteínas</Text>
              </View>
              <View style={[styles.nutriCard, highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border }]}>
                <Text style={[styles.nutriValue, { color: a11yColors.textPrimary }]}>{recipe.nutrition?.fat || '—'}</Text>
                <Text style={[styles.nutriLabel, { color: a11yColors.textSecondary }]}>Gorduras</Text>
              </View>
              <View style={[styles.nutriCard, highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border }]}>
                <Text style={[styles.nutriValue, { color: a11yColors.textPrimary }]}>{recipe.nutrition?.fiber || '—'}</Text>
                <Text style={[styles.nutriLabel, { color: a11yColors.textSecondary }]}>Fibras</Text>
              </View>
            </View>
          )}
        </View>

        {/* Seção Completa de Avaliações da Comunidade */}
        <RecipeReviewsSection
          summary={reviewsSummary}
          myReview={myReview}
          loading={loadingReviews}
          currentUserId={user?.uid}
          currentUserRole={user?.role}
          onOpenReviewModal={handleOpenReviewModal}
          onEditReview={(rev) => {
            setEditingReview(rev);
            setShowReviewModal(true);
          }}
          onDeleteReview={handleDeleteReview}
          onDeleteMyReview={() => myReview && handleDeleteReview(myReview)}
        />
      </ScrollView>

      {/* Modal de Avaliação */}
      <RecipeReviewModal
        visible={showReviewModal}
        recipeId={recipe.id}
        recipeTitle={recipe.title}
        initialReview={editingReview}
        onClose={() => {
          setShowReviewModal(false);
          setEditingReview(null);
        }}
        onSuccess={(updatedReview) => {
          if (updatedReview) {
            if (!editingReview || (user?.uid && updatedReview.userId === user.uid)) {
              setMyReview(updatedReview);
            }
            const baseReviews = reviewsSummary?.reviews || [];
            const prevTotal = reviewsSummary?.totalReviews || baseReviews.length;
            const prevAvg = reviewsSummary?.averageRating || 0;
            const existingIdx = baseReviews.findIndex(
              (r) =>
                (updatedReview.userId && r.userId === updatedReview.userId) ||
                r.id === updatedReview.id
            );
            const nextList =
              existingIdx >= 0
                ? baseReviews.map((r, i) => (i === existingIdx ? updatedReview : r))
                : [updatedReview, ...baseReviews];
            let nextTotal = prevTotal;
            let nextAvg = Number(updatedReview.rating) || 0;
            if (existingIdx >= 0 && prevTotal > 0) {
              const oldRating = Number(baseReviews[existingIdx].rating) || 0;
              nextAvg =
                Math.round(
                  ((prevAvg * prevTotal - oldRating + Number(updatedReview.rating)) / prevTotal) *
                    10
                ) / 10;
            } else {
              nextTotal = prevTotal + 1;
              nextAvg =
                Math.round(
                  ((prevAvg * prevTotal + Number(updatedReview.rating)) / nextTotal) * 10
                ) / 10;
            }
            syncSummaryAndRecipeRating({
              recipeId: recipe.id,
              averageRating: nextAvg,
              totalReviews: nextTotal,
              starsBreakdown: reviewsSummary?.starsBreakdown || {},
              topInclusiveTags: reviewsSummary?.topInclusiveTags || [],
              reviews: nextList,
            });
          }
          setEditingReview(null);
          loadReviews();
        }}
        onDelete={() => {
          if (!editingReview || (user?.uid && editingReview.userId === user.uid)) {
            setMyReview(null);
          }
          setEditingReview(null);
          loadReviews();
        }}
      />

      {/* Modal de Substituição Inteligente Chef Nano (Com Contexto da Receita e Substituição Automática) */}
      <ChefNanoSubstitutionModal
        visible={showChefNanoModal}
        onClose={() => setShowChefNanoModal(false)}
        recipe={recipe}
        initialVoiceQuery={initialVoiceQuery}
        isVoiceListening={voice.isListening}
        voiceTranscript={voice.transcript}
        isTranscriptFinal={voice.isTranscriptFinal}
        transcriptSeq={voice.transcriptSeq}
        onToggleVoice={voice.toggleListening}
        onSpeakText={voice.speak}
        onApplySubstitution={handleApplySubstitution}
        onUndoSubstitution={handleUndoSubstitution}
        swappedSummary={swappedSummaryList}
      />

      {/* Bridge de Reconhecimento de Voz On-Device (Escuta "Ei Chef Nano" e transcrição no modal) */}
      <VoiceRecognitionBridge
        ref={voice.bridgeRef}
        onMessage={voice.handleBridgeMessage}
        active={voiceWakeEnabled || showChefNanoModal}
      />

      <RecipeVideoModal
        visible={Boolean(videoPlayerState)}
        videoUrl={videoPlayerState?.url ?? null}
        title={videoPlayerState?.title || recipe.title}
        posterUrl={allImages[0] || recipe.imageUrl}
        onClose={() => setVideoPlayerState(null)}
      />

      {/* Alerta Customizado Neo-Brutalist da Tela */}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttonText={alertConfig.buttonText}
        variant={alertConfig.variant}
        secondaryButtonText={alertConfig.secondaryButtonText}
        onSecondaryPress={alertConfig.onSecondaryPress}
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
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleBtnFavorite: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  circleBtnDelete: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  circleBtnEdit: {
    backgroundColor: '#FEF9C3',
    borderColor: '#0C0A09',
  },
  manageRecipeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  manageEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF9C3',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingVertical: 9,
  },
  manageEditBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  manageDeleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingVertical: 9,
  },
  manageDeleteBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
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
  carouselWrapper: {
    position: 'relative',
    width: '100%',
    height: 260,
    backgroundColor: '#0C0A09',
  },
  recipeHeroImage: {
    width: '100%',
    height: 260,
  },
  videoSlideBox: {
    backgroundColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  videoSlidePoster: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.48,
  },
  videoSlideScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 10, 9, 0.45)',
  },
  videoSlideCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  videoSlidePlayCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  videoSlideBadge: {
    backgroundColor: 'rgba(12, 10, 9, 0.85)',
    borderWidth: 1.5,
    borderColor: '#FED74C',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  videoSlideBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  carouselArrowBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  carouselArrowLeft: {
    left: 10,
  },
  carouselArrowRight: {
    right: 10,
  },
  carouselArrowText: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '900',
    color: '#0C0A09',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dotItem: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: '#0C0A09',
  },
  dotItemVideo: {
    backgroundColor: '#F57820',
  },
  dotItemActive: {
    width: 22,
    backgroundColor: '#FED74C',
  },
  heroMetaFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFF9F2',
    borderTopWidth: 2,
    borderTopColor: '#0C0A09',
    gap: 8,
  },
  imagePlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlayBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  ctaCookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  ctaCookingBtnActive: {
    backgroundColor: '#F59E0B',
    transform: [{ scale: 0.98 }],
  },
  ctaIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  ctaTextBox: {
    flex: 1,
    justifyContent: 'center',
  },
  ctaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  ctaTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: -0.2,
  },
  ctaHandsFreeBadge: {
    backgroundColor: '#0C0A09',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ctaHandsFreeBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FED74C',
    letterSpacing: 0.4,
  },
  ctaSub: {
    fontSize: 12,
    color: '#854D0E',
    fontWeight: '800',
    marginTop: 2,
  },
  ctaArrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FAFAF9',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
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
  ingInfoColumn: {
    flex: 1,
    marginRight: 8,
  },
  ingName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0C0A09',
    lineHeight: 18,
  },
  ingNameChecked: {
    textDecorationLine: 'line-through',
    color: '#9CA3AF',
  },
  swappedBadge: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  swappedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  ingQty: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
    maxWidth: 90,
    textAlign: 'right',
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
  galleryBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(12, 10, 9, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FED74C',
  },
  galleryBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  galleryStripWrapper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  galleryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 8,
  },
  galleryStripContent: {
    gap: 8,
  },
  galleryThumbCard: {
    width: 66,
    height: 66,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    position: 'relative',
  },
  galleryThumbCardActive: {
    borderColor: '#F57820',
    borderWidth: 2.5,
  },
  galleryThumbImg: {
    width: '100%',
    height: '100%',
  },
  galleryThumbVideoBox: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  galleryThumbPlayPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryThumbVideoLabel: {
    marginTop: 2,
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    backgroundColor: 'rgba(12, 10, 9, 0.7)',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  galleryThumbActiveIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#F57820',
  },
  videoTrailerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  videoPlayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoTrailerTextBox: {
    flex: 1,
    marginLeft: 12,
  },
  videoTrailerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  videoTrailerSub: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '600',
    marginTop: 2,
  },
  stepContainer: {
    gap: 6,
  },
  stepVideoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginLeft: 36,
    gap: 6,
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepVideoIconCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVideoText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0C0A09',
  },
  additionalVideosCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 10,
  },
  additionalVideosTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  extraVideoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAFAF9',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    padding: 10,
  },
  extraVideoIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  extraVideoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  extraVideoSub: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  chefNanoTriggerCard: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5D6',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 10,
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  chefNanoTriggerMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chefNanoIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F2C94C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chefNanoTextBox: {
    flex: 1,
    minWidth: 0,
  },
  chefNanoTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  chefNanoTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
    flexShrink: 1,
  },
  chefNanoAiBadge: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  chefNanoAiBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  chefNanoSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3F3B36',
    marginTop: 2,
  },
  chefNanoTranscriptPreview: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E7E34',
    marginTop: 3,
  },
  chefNanoMicToggle: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  chefNanoMicToggleActive: {
    backgroundColor: '#27AE60',
  },
  chefNanoMicToggleText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0C0A09',
  },
  ingredientsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  ingItemSwapped: {
    backgroundColor: '#F0FDF4',
    borderColor: '#22C55E',
  },
  ingCheckArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swapIngQuickBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  swapIngQuickBtnReplaced: {
    backgroundColor: '#BBF7D0',
    borderColor: '#15803D',
  },
  swapIngQuickBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  swapIngQuickBtnTextReplaced: {
    color: '#14532D',
  },
  portionsControlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF9F2',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 4,
  },
  portionsLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  portionsStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  portionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portionBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0C0A09',
    lineHeight: 17,
  },
  portionValueText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
    minWidth: 70,
    textAlign: 'center',
  },
  shoppingExportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  shoppingExportBtnDisabled: {
    opacity: 0.65,
  },
  shoppingExportBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
});
