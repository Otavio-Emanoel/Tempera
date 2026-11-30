import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { theme } from '../../../constants/theme';
import {
  CloseIcon,
  PlusIcon,
  TrashIcon,
  ChefHatIcon,
  CameraIcon,
  PlayIcon,
  CheckIcon,
  TrophyIcon,
  FlameIcon,
} from '../../../components/common/VectorIcons';
import { AlertModal } from '../../../components/common/AlertModal';
import { RecipeVideoModal } from '../../../components/common/RecipeVideoModal';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import {
  getItemSuggestions,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  sumOrCombineQuantities,
  type SavedItemEntry,
} from '../../../utils/itemCatalog';
import api from '../../../services/api';
import type { DifficultyLevel, Nutrition } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestLockView } from '../../../components/common/GuestLockView';

const MOBILE_COVER_TEMPLATES = [
  { id: 'salgado', label: 'Prato Salgado', url: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&q=80' },
  { id: 'massa', label: 'Massa & Risoto', url: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=900&q=80' },
  { id: 'bowl', label: 'Bowl & Salada', url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80' },
  { id: 'sopa', label: 'Sopa & Caldo', url: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=900&q=80' },
  { id: 'doce', label: 'Doce & Bolo', url: 'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=900&q=80' },
];

interface CreateRecipeScreenProps {
  navigation: any;
  route?: { params?: { recipeId?: string } };
}

interface StepDraft {
  instruction: string;
  estimatedTimeMinutes: string;
  videoUrl: string;
  showVideoInput: boolean;
}

const MOBILE_TAG_LABELS: Record<string, string> = {
  pratico: 'Prático',
  pratica: 'Prática',
  rapido: 'Rápido',
  rapida: 'Rápida',
  'sem-gluten': 'Sem Glúten',
  semgluten: 'Sem Glúten',
  'sem-lactose': 'Zero Lactose',
  'zero-lactose': 'Zero Lactose',
  semlactose: 'Zero Lactose',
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

const formatMobileTag = (raw: string): string => {
  const stripped = String(raw || '').replace(/^#+/, '').trim();
  if (!stripped) return '';
  const norm = stripped
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\s]+/g, '-');
  if (MOBILE_TAG_LABELS[norm]) return MOBILE_TAG_LABELS[norm];
  return stripped
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const CreateRecipeScreen: React.FC<CreateRecipeScreenProps> = ({ navigation, route }) => {
  const { isGuest, user } = useAuth();
  const editingRecipeId = route?.params?.recipeId;
  const isEditMode = Boolean(editingRecipeId);

  const [loadingRecipe, setLoadingRecipe] = useState(Boolean(editingRecipeId));
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeMin, setTimeMin] = useState('25');
  const [servings, setServings] = useState('2');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('BEGINNER');

  // Nutrição opcional (aumenta pontuação de gamificação na criação)
  const [nutritionCalories, setNutritionCalories] = useState('');
  const [nutritionCarbs, setNutritionCarbs] = useState('');
  const [nutritionProtein, setNutritionProtein] = useState('');
  const [nutritionFat, setNutritionFat] = useState('');
  const [nutritionFiber, setNutritionFiber] = useState('');

  // Mídia da receita (Foto de capa, galeria extra, Vídeo principal e vídeos extras)
  const [imageUrl, setImageUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryUrlDraft, setGalleryUrlDraft] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [extraVideos, setExtraVideos] = useState<string[]>([]);
  const [extraVideoUrlDraft, setExtraVideoUrlDraft] = useState('');
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<{ url: string; title: string } | null>(null);

  // Ingredientes
  const [ingredients, setIngredients] = useState<{ name: string; quantity: string }[]>([
    { name: '', quantity: '' },
  ]);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [focusedIngredientIdx, setFocusedIngredientIdx] = useState<number | null>(null);

  useEffect(() => {
    loadSavedCatalog().then(setCatalog).catch(() => {});
  }, []);

  // Passos com suporte opcional a vídeo demonstrativo por passo
  const [steps, setSteps] = useState<StepDraft[]>([
    { instruction: '', estimatedTimeMinutes: '5', videoUrl: '', showVideoInput: false },
  ]);

  // Tags
  const [selectedTags, setSelectedTags] = useState<string[]>(['Sem Glúten', 'Prático']);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'angry' | 'success' | 'info' | 'confused';
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'info',
  });

  const showAlert = (
    titleText: string,
    messageText: string,
    variant: 'angry' | 'success' | 'info' | 'confused' = 'confused',
    onConfirm?: () => void
  ) => {
    setAlertState({
      visible: true,
      title: titleText,
      message: messageText,
      variant,
      onConfirm,
    });
  };

  const closeAlert = () => {
    const callback = alertState.onConfirm;
    setAlertState((prev) => ({ ...prev, visible: false, onConfirm: undefined }));
    if (callback) callback();
  };

  const availableTags = [
    'Sem Glúten',
    'Zero Lactose',
    'Vegano',
    'Vegetariano',
    'Baixo em Carboidratos',
    'Sem Açúcar',
    'Baixo Sódio',
    'Proteico',
    'Rápido',
    'Prático',
    'Textura Macia',
    'Café da Manhã',
    'Almoço',
    'Lanche',
    'Jantar',
    'Sobremesa',
  ];

  const filledNutritionCount = [
    nutritionCalories,
    nutritionCarbs,
    nutritionProtein,
    nutritionFat,
    nutritionFiber,
  ].filter((v) => v.trim().length > 0).length;
  const estimatedCreationPoints =
    30 + filledNutritionCount * 5 + (filledNutritionCount === 5 ? 10 : 0);

  useEffect(() => {
    if (!editingRecipeId || isGuest) {
      setLoadingRecipe(false);
      return;
    }

    let cancelled = false;
    const loadExistingRecipe = async () => {
      try {
        setLoadingRecipe(true);
        const existing = await api.recipes.getById(editingRecipeId);
        if (cancelled) return;

        if (
          user &&
          user.role !== 'ADMIN' &&
          existing.createdBy &&
          existing.createdBy !== user.uid
        ) {
          showAlert(
            'Sem Permissão',
            'Apenas quem criou esta receita ou um administrador pode editá-la.',
            'angry',
            () => handleBack()
          );
          return;
        }

        setTitle(existing.title || '');
        setDescription(existing.description || '');
        setTimeMin(String(existing.estimatedTimeMinutes || 25));
        setServings(String(existing.servings || 2));
        setDifficulty(existing.difficultyLevel || 'BEGINNER');
        setImageUrl(existing.imageUrl || '');
        setGalleryImages(
          (existing.images || []).filter((img) => Boolean(img) && img !== existing.imageUrl)
        );
        setVideoUrl(existing.videoUrl || '');
        setExtraVideos(
          (existing.videos || []).filter((vid) => Boolean(vid) && vid !== existing.videoUrl)
        );

        const cleanedTags = Array.from(
          new Set((existing.tags || []).map(formatMobileTag).filter(Boolean))
        );
        setSelectedTags(cleanedTags.length > 0 ? cleanedTags : ['Sem Glúten']);

        setNutritionCalories(existing.nutrition?.calories || '');
        setNutritionCarbs(existing.nutrition?.carbs || '');
        setNutritionProtein(existing.nutrition?.protein || '');
        setNutritionFat(existing.nutrition?.fat || '');
        setNutritionFiber(existing.nutrition?.fiber || '');

        if (existing.ingredients && existing.ingredients.length > 0) {
          setIngredients(
            existing.ingredients.map((ing) => ({
              name: ing.name || '',
              quantity: ing.quantity || '',
            }))
          );
        }

        if (existing.steps && existing.steps.length > 0) {
          const sortedSteps = [...existing.steps].sort(
            (a, b) => (a.order ?? 0) - (b.order ?? 0)
          );
          setSteps(
            sortedSteps.map((st) => ({
              instruction: st.instruction || '',
              estimatedTimeMinutes: String(st.estimatedTimeMinutes || 5),
              videoUrl: st.videoUrl || '',
              showVideoInput: Boolean(st.videoUrl),
            }))
          );
        }
      } catch (err: any) {
        if (!cancelled) {
          showAlert(
            'Erro ao Carregar',
            sanitizeErrorMessage(
              err,
              'Não foi possível carregar os dados da receita para edição.',
              'carregar-receita'
            ),
            'angry',
            () => handleBack()
          );
        }
      } finally {
        if (!cancelled) setLoadingRecipe(false);
      }
    };

    loadExistingRecipe();
    return () => {
      cancelled = true;
    };
  }, [editingRecipeId, isGuest]);

  /**
   * Seleciona foto ou vídeo pela câmera/galeria e envia para `/api/media/upload`.
   */
  const pickAndUploadMedia = async (
    kind: 'image' | 'video',
    source: 'library' | 'camera',
    folder: 'recipes' | 'steps',
    targetKey: string,
    onSuccess: (uploadedUrl: string) => void
  ) => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        showAlert(
          'Permissão Necessária',
          source === 'camera'
            ? 'Autorize o acesso à câmera para gravar ou fotografar sua receita.'
            : 'Autorize o acesso à galeria para escolher fotos ou vídeos da receita.',
          'confused'
        );
        return;
      }

      const pickerOptions: ImagePicker.ImagePickerOptions = {
        mediaTypes: kind === 'video' ? ['videos'] : ['images'],
        allowsEditing: kind === 'image',
        quality: 0.85,
      };

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(pickerOptions)
          : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      if (result.canceled || !result.assets?.[0]?.uri) return;

      const asset = result.assets[0];
      const fallbackExt = kind === 'video' ? 'mp4' : 'jpg';
      const fileName = asset.fileName || `tempera-${targetKey}-${Date.now()}.${fallbackExt}`;
      const fallbackMime = kind === 'video' ? 'video/mp4' : 'image/jpeg';
      const mimeType = asset.mimeType || fallbackMime;

      setUploadingTarget(targetKey);

      const formData = new FormData();
      formData.append('folder', folder);
      if (Platform.OS === 'web') {
        const blob = await (await fetch(asset.uri)).blob();
        formData.append('file', blob, fileName);
      } else {
        formData.append('file', {
          uri: asset.uri,
          name: fileName,
          type: mimeType,
        } as any);
      }

      const uploaded = await api.media.upload(formData, folder);
      onSuccess(uploaded.url);
    } catch (err: any) {
      showAlert(
        'Falha ao Enviar Arquivo',
        sanitizeErrorMessage(err, 'Não foi possível enviar o arquivo selecionado.', 'midia'),
        'angry'
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const addIngredientRow = () => {
    setIngredients([...ingredients, { name: '', quantity: '' }]);
  };

  const updateIngredient = (index: number, field: 'name' | 'quantity', value: string) => {
    const next = [...ingredients];
    next[index][field] = value;
    setIngredients(next);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length <= 1) return;
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addStepRow = () => {
    setSteps([
      ...steps,
      { instruction: '', estimatedTimeMinutes: '5', videoUrl: '', showVideoInput: false },
    ]);
  };

  const updateStepField = <K extends keyof StepDraft>(index: number, field: K, value: StepDraft[K]) => {
    setSteps((prev) => prev.map((step, idx) => (idx === index ? { ...step, [field]: value } : step)));
  };

  const removeStep = (index: number) => {
    if (steps.length <= 1) return;
    setSteps(steps.filter((_, i) => i !== index));
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const addGalleryImage = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setGalleryImages((prev) => {
      if (prev.includes(trimmed) || prev.length >= 10) return prev;
      return [...prev, trimmed];
    });
  };

  const handleAddGalleryUrl = () => {
    if (!galleryUrlDraft.trim()) return;
    addGalleryImage(galleryUrlDraft);
    setGalleryUrlDraft('');
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addExtraVideo = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setExtraVideos((prev) => {
      if (prev.includes(trimmed) || prev.length >= 5) return prev;
      return [...prev, trimmed];
    });
  };

  const handleAddExtraVideoUrl = () => {
    if (!extraVideoUrlDraft.trim()) return;
    addExtraVideo(extraVideoUrlDraft);
    setExtraVideoUrlDraft('');
  };

  const removeExtraVideo = (index: number) => {
    setExtraVideos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async () => {
    if (!title.trim() || title.trim().length < 2) {
      showAlert('Título Obrigatório', 'Informe um nome com pelo menos 2 caracteres para sua receita.');
      return;
    }

    const nonEmptyIngredients = ingredients.filter((i) => i.name.trim().length > 0 || i.quantity.trim().length > 0);
    if (nonEmptyIngredients.length === 0) {
      showAlert('Faltam Ingredientes', 'Adicione pelo menos um ingrediente para a receita.');
      return;
    }

    const incompleteIng = nonEmptyIngredients.find((i) => !i.name.trim() || !i.quantity.trim());
    if (incompleteIng) {
      showAlert(
        'Ingrediente Incompleto',
        'Preencha tanto o nome quanto a quantidade (ex: 200g) de cada ingrediente.'
      );
      return;
    }

    const validSteps = steps.filter((s) => s.instruction.trim().length > 0);
    if (validSteps.length === 0) {
      showAlert('Falta o Preparo', 'Descreva pelo menos um passo do modo de preparo.');
      return;
    }

    const parsedTime = parseInt(timeMin, 10);
    const parsedServings = parseInt(servings, 10);

    if (isNaN(parsedTime) || parsedTime <= 0) {
      showAlert('Tempo Inválido', 'Informe um tempo de preparo válido em minutos (maior que zero).');
      return;
    }

    if (isNaN(parsedServings) || parsedServings <= 0) {
      showAlert('Porções Inválidas', 'Informe um número de porções válido (maior que zero).');
      return;
    }

    const normalizedImageUrl = resolveMediaUrl(imageUrl.trim());
    const normalizedVideoUrl = resolveMediaUrl(videoUrl.trim());
    const resolvedExtraImages = Array.from(
      new Set(
        galleryImages
          .map((item) => resolveMediaUrl(item.trim()) || item.trim())
          .filter((item): item is string => Boolean(item) && item !== normalizedImageUrl)
      )
    ).slice(0, 10);
    const resolvedExtraVideos = Array.from(
      new Set(
        extraVideos
          .map((item) => resolveMediaUrl(item.trim()) || item.trim())
          .filter((item): item is string => Boolean(item) && item !== normalizedVideoUrl)
      )
    ).slice(0, 5);

    const hasStepVideo = validSteps.some((step) => Boolean(resolveMediaUrl(step.videoUrl.trim())));
    const hasAnyMedia = Boolean(
      normalizedImageUrl ||
        resolvedExtraImages.length > 0 ||
        normalizedVideoUrl ||
        resolvedExtraVideos.length > 0 ||
        hasStepVideo
    );

    if (!hasAnyMedia) {
      showAlert(
        'Mídia Obrigatória',
        'Adicione pelo menos uma foto ou um vídeo da receita para poder publicar.'
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const consolidatedMap = new Map<string, { name: string; quantity: string }>();
      for (const ing of nonEmptyIngredients) {
        const cleanName = ing.name.trim();
        const cleanQty = ing.quantity.trim();
        const key = normalizeIngredientKey(cleanName) || cleanName.toLowerCase();
        const prev = consolidatedMap.get(key);
        if (prev) {
          prev.quantity = sumOrCombineQuantities(prev.quantity, cleanQty);
        } else {
          consolidatedMap.set(key, { name: cleanName, quantity: cleanQty });
        }
      }
      const normalizedIngredients = Array.from(consolidatedMap.values());

      await Promise.all(
        normalizedIngredients.map((ing) =>
          recordSavedItem({ name: ing.name, quantity: ing.quantity })
        )
      )
        .then((res) => {
          const last = res[res.length - 1];
          if (last) setCatalog(last);
        })
        .catch(() => {});

      const cleanTags = Array.from(
        new Set(selectedTags.map(formatMobileTag).filter(Boolean))
      );

      const nutritionPayload: Partial<Nutrition> = {};
      if (nutritionCalories.trim()) nutritionPayload.calories = nutritionCalories.trim();
      if (nutritionCarbs.trim()) nutritionPayload.carbs = nutritionCarbs.trim();
      if (nutritionProtein.trim()) nutritionPayload.protein = nutritionProtein.trim();
      if (nutritionFat.trim()) nutritionPayload.fat = nutritionFat.trim();
      if (nutritionFiber.trim()) nutritionPayload.fiber = nutritionFiber.trim();
      const hasNutrition = Object.keys(nutritionPayload).length > 0;

      const payload = {
        title: title.trim(),
        description: description.trim() || 'Receita inclusiva compartilhada pela comunidade Tempera.',
        difficultyLevel: difficulty,
        estimatedTimeMinutes: parsedTime,
        servings: parsedServings,
        imageUrl: normalizedImageUrl,
        images: resolvedExtraImages,
        videoUrl: normalizedVideoUrl,
        videos: resolvedExtraVideos,
        tags: cleanTags,
        ...(hasNutrition ? { nutrition: nutritionPayload as Nutrition } : {}),
        ingredients: normalizedIngredients,
        steps: validSteps.map((st, idx) => ({
          order: idx + 1,
          instruction: st.instruction.trim(),
          estimatedTimeMinutes: Math.max(1, parseInt(st.estimatedTimeMinutes, 10) || 5),
          videoUrl: resolveMediaUrl(st.videoUrl.trim()),
        })),
      };

      if (isEditMode && editingRecipeId) {
        const updated = await api.recipes.update(editingRecipeId, payload);
        showAlert(
          'Receita Atualizada!',
          `As alterações em "${updated?.title || title.trim()}" foram salvas com sucesso!`,
          'success',
          () => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.replace('RecipeDetail', { recipeId: updated?.id || editingRecipeId });
            }
          }
        );
      } else {
        const created = await api.recipes.create(payload);
        const gamif = created.gamification;
        const unlockedList = gamif?.newAchievementsUnlocked || [];
        const achievementsLine =
          unlockedList.length > 0
            ? `\n\nConquistas desbloqueadas: ${unlockedList
                .map((a) => `${a.title} (+${a.points} pts)`)
                .join(', ')}`
            : '';
        const gamificationSummary = gamif
          ? `\n\n+${gamif.pointsEarned} pts ganhos · Total: ${gamif.totalPoints} pts (Nível ${gamif.level}${
              gamif.levelTitle ? ` · ${gamif.levelTitle}` : ''
            })${achievementsLine}`
          : '';

        showAlert(
          'Receita Publicada!',
          `Sua receita "${created.title}" já está disponível no catálogo do Tempera!${gamificationSummary}`,
          'success',
          () => {
            if (created?.id) {
              navigation.replace('RecipeDetail', { recipeId: created.id });
            } else {
              handleBack();
            }
          }
        );
      }
    } catch (err: any) {
      showAlert(
        'Erro ao Publicar',
        sanitizeErrorMessage(err, 'Não foi possível salvar a receita.', 'receita'),
        'angry'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'FeedTab' });
    }
  };

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <CloseIcon size={18} color="#0C0A09" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Criar Receita</Text>
          <View style={{ width: 38 }} />
        </View>

        <GuestLockView
          icon={<ChefHatIcon size={38} color="#EA580C" />}
          badgeText="COMUNIDADE TEMPERA"
          title="Criação de Receitas Autorais"
          subtitle="Compartilhe sua Cozinha Inclusiva"
          description="A criação e publicação de receitas com fotos e vídeos é exclusiva para membros cadastrados."
          benefits={[
            {
              title: 'Publique com Fotos e Vídeos',
              description: 'Envie demonstrações em vídeo do prato inteiro ou de cada etapa do preparo.',
            },
            {
              title: 'Receba Avaliações & Dicas',
              description: 'Construa sua reputação culinária e receba feedback sensorial da comunidade.',
            },
            {
              title: 'Caderno Digital na Nuvem',
              description: 'Mantenha todas as suas receitas autorais salvas com sincronização automática.',
            },
          ]}
          primaryButtonText="Criar Conta Gratuita"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  const resolvedCoverPreview = resolveMediaUrl(imageUrl);
  const tagOptions = Array.from(new Set([...availableTags, ...selectedTags.map(formatMobileTag).filter(Boolean)]));

  if (loadingRecipe) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <CloseIcon size={18} color="#0C0A09" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Editar Receita</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#4B5563' }}>
            Carregando dados da receita...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        onClose={closeAlert}
      />

      <RecipeVideoModal
        visible={Boolean(previewVideo)}
        videoUrl={previewVideo?.url ?? null}
        title={previewVideo?.title ?? 'Prévia do Vídeo'}
        onClose={() => setPreviewVideo(null)}
      />

      {/* TopBar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
          <CloseIcon size={18} color="#0C0A09" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>{isEditMode ? 'Editar Receita' : 'Criar Nova Receita'}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Informações Básicas */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dados do Prato</Text>
          <TextInput
            testID="create-recipe-title"
            style={styles.input}
            placeholder="Nome da receita (ex: Torta de Frango Sem Glúten)"
            placeholderTextColor="#9CA3AF"
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            testID="create-recipe-description"
            style={[styles.input, { height: 68, textAlignVertical: 'top' }]}
            placeholder="Descrição, textura ou dicas de acessibilidade..."
            placeholderTextColor="#9CA3AF"
            multiline
            value={description}
            onChangeText={setDescription}
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Tempo (min):</Text>
              <TextInput
                testID="create-recipe-time"
                style={styles.input}
                keyboardType="numeric"
                value={timeMin}
                onChangeText={setTimeMin}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Porções:</Text>
              <TextInput
                testID="create-recipe-servings"
                style={styles.input}
                keyboardType="numeric"
                value={servings}
                onChangeText={setServings}
              />
            </View>
          </View>
        </View>

        {/* Foto de Capa e Vídeo da Receita */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Foto & Vídeo da Receita *</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#9A3412', marginBottom: 8 }}>
            Obrigatório: adicione pelo menos 1 foto ou vídeo para publicar.
          </Text>

          {/* Bloco Foto */}
          <View style={styles.mediaSection}>
            <View style={styles.mediaHeaderRow}>
              <View style={styles.mediaLabelGroup}>
                <CameraIcon size={15} color="#D8620D" />
                <Text style={styles.mediaLabel}>Foto de Capa</Text>
              </View>
              <View style={styles.mediaBtnsRow}>
                <TouchableOpacity
                  style={styles.mediaActionBtn}
                  onPress={() => pickAndUploadMedia('image', 'library', 'recipes', 'cover', setImageUrl)}
                  disabled={uploadingTarget !== null}
                  activeOpacity={0.8}
                >
                  {uploadingTarget === 'cover' ? (
                    <ActivityIndicator size="small" color="#0C0A09" />
                  ) : (
                    <Text style={styles.mediaActionBtnText}>Galeria</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.mediaActionBtn}
                  onPress={() => pickAndUploadMedia('image', 'camera', 'recipes', 'cover', setImageUrl)}
                  disabled={uploadingTarget !== null}
                  activeOpacity={0.8}
                >
                  <Text style={styles.mediaActionBtnText}>Câmera</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Ou cole a URL da imagem (https://...)"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              autoCorrect={false}
              value={imageUrl}
              onChangeText={setImageUrl}
            />

            <View style={styles.templatesWrap}>
              <Text style={styles.templatesLabel}>Ou escolher foto de modelo:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.templatesRow}
                keyboardShouldPersistTaps="handled"
              >
                {MOBILE_COVER_TEMPLATES.map((tpl, idx) => {
                  const selected = imageUrl.trim() === tpl.url;
                  return (
                    <TouchableOpacity
                      key={tpl.id}
                      testID={`create-recipe-cover-template-${idx}`}
                      style={[styles.templateChip, selected && styles.templateChipActive]}
                      onPress={() => setImageUrl(selected ? '' : tpl.url)}
                      activeOpacity={0.8}
                    >
                      <Image source={{ uri: tpl.url }} style={styles.templateThumb} />
                      <Text style={styles.templateChipText}>{tpl.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {resolvedCoverPreview && (
              <View style={styles.coverPreviewBox}>
                <Image source={{ uri: resolvedCoverPreview }} style={styles.coverPreviewImg} resizeMode="cover" />
                <TouchableOpacity
                  style={styles.clearMediaBtn}
                  onPress={() => setImageUrl('')}
                  activeOpacity={0.8}
                >
                  <TrashIcon size={12} color="#EF4444" />
                  <Text style={styles.clearMediaBtnText}>Remover foto</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Galeria de Fotos Extras do Carrossel */}
            <View style={styles.extraMediaBlock}>
              <View style={styles.mediaHeaderRow}>
                <Text style={styles.extraMediaTitle}>
                  Fotos Extras ({galleryImages.length}/10)
                </Text>
                <View style={styles.mediaBtnsRow}>
                  <TouchableOpacity
                    style={styles.mediaActionBtn}
                    onPress={() => pickAndUploadMedia('image', 'library', 'recipes', 'gallery-photo', addGalleryImage)}
                    disabled={uploadingTarget !== null || galleryImages.length >= 10}
                    activeOpacity={0.8}
                  >
                    {uploadingTarget === 'gallery-photo' ? (
                      <ActivityIndicator size="small" color="#0C0A09" />
                    ) : (
                      <Text style={styles.mediaActionBtnText}>+ Galeria</Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.mediaActionBtn}
                    onPress={() => pickAndUploadMedia('image', 'camera', 'recipes', 'gallery-camera', addGalleryImage)}
                    disabled={uploadingTarget !== null || galleryImages.length >= 10}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.mediaActionBtnText}>+ Câmera</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.urlDraftRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="URL de foto extra (https://...)"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={galleryUrlDraft}
                  onChangeText={setGalleryUrlDraft}
                />
                <TouchableOpacity
                  style={styles.urlDraftAddBtn}
                  onPress={handleAddGalleryUrl}
                  activeOpacity={0.8}
                >
                  <PlusIcon size={15} color="#0C0A09" />
                </TouchableOpacity>
              </View>

              {galleryImages.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.galleryThumbRow}
                >
                  {galleryImages.map((imgUrl, idx) => {
                    const resolved = resolveMediaUrl(imgUrl) || imgUrl;
                    return (
                      <View key={`gallery-${idx}-${imgUrl}`} style={styles.galleryThumbItem}>
                        <Image source={{ uri: resolved }} style={styles.galleryThumbImg} resizeMode="cover" />
                        <TouchableOpacity
                          style={styles.galleryThumbRemove}
                          onPress={() => removeGalleryImage(idx)}
                          activeOpacity={0.85}
                        >
                          <TrashIcon size={10} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </View>

          {/* Bloco Vídeo Principal */}
          <View style={styles.mediaSection}>
            <View style={styles.mediaHeaderRow}>
              <View style={styles.mediaLabelGroup}>
                <PlayIcon size={15} color="#1E3A8A" />
                <Text style={styles.mediaLabel}>Vídeo do Preparo (MP4/YouTube)</Text>
              </View>
              <TouchableOpacity
                style={[styles.mediaActionBtn, styles.videoActionBtn]}
                onPress={() => pickAndUploadMedia('video', 'library', 'recipes', 'main-video', setVideoUrl)}
                disabled={uploadingTarget !== null}
                activeOpacity={0.8}
              >
                {uploadingTarget === 'main-video' ? (
                  <ActivityIndicator size="small" color="#1E3A8A" />
                ) : (
                  <Text style={[styles.mediaActionBtnText, { color: '#1E3A8A' }]}>Enviar Vídeo</Text>
                )}
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Ou cole link MP4 / YouTube do vídeo da receita..."
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              autoCorrect={false}
              value={videoUrl}
              onChangeText={setVideoUrl}
            />

            {videoUrl.trim().length > 0 && (
              <View style={styles.videoAttachedBar}>
                <View style={styles.videoStatusPill}>
                  <CheckIcon size={12} color="#15803D" />
                  <Text style={styles.videoStatusText}>Vídeo pronto</Text>
                </View>

                <View style={styles.mediaBtnsRow}>
                  <TouchableOpacity
                    style={styles.previewVideoBtn}
                    onPress={() =>
                      setPreviewVideo({ url: videoUrl.trim(), title: title.trim() || 'Vídeo da Receita' })
                    }
                    activeOpacity={0.8}
                  >
                    <PlayIcon size={11} color="#0C0A09" />
                    <Text style={styles.previewVideoBtnText}>Assistir</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.clearMediaBtn}
                    onPress={() => setVideoUrl('')}
                    activeOpacity={0.8}
                  >
                    <TrashIcon size={12} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Vídeos Extras do Carrossel */}
            <View style={styles.extraMediaBlock}>
              <View style={styles.mediaHeaderRow}>
                <Text style={styles.extraMediaTitle}>
                  Vídeos Extras ({extraVideos.length}/5)
                </Text>
                <TouchableOpacity
                  style={[styles.mediaActionBtn, styles.videoActionBtn]}
                  onPress={() => pickAndUploadMedia('video', 'library', 'recipes', 'extra-video', addExtraVideo)}
                  disabled={uploadingTarget !== null || extraVideos.length >= 5}
                  activeOpacity={0.8}
                >
                  {uploadingTarget === 'extra-video' ? (
                    <ActivityIndicator size="small" color="#1E3A8A" />
                  ) : (
                    <Text style={[styles.mediaActionBtnText, { color: '#1E3A8A' }]}>+ Enviar Vídeo</Text>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.urlDraftRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="URL de vídeo extra (MP4/YouTube)..."
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={extraVideoUrlDraft}
                  onChangeText={setExtraVideoUrlDraft}
                />
                <TouchableOpacity
                  style={styles.urlDraftAddBtn}
                  onPress={handleAddExtraVideoUrl}
                  activeOpacity={0.8}
                >
                  <PlusIcon size={15} color="#0C0A09" />
                </TouchableOpacity>
              </View>

              {extraVideos.map((vidUrl, idx) => (
                <View key={`extra-video-${idx}-${vidUrl}`} style={styles.videoAttachedBar}>
                  <View style={[styles.videoStatusPill, { flex: 1 }]}>
                    <PlayIcon size={11} color="#15803D" />
                    <Text style={styles.videoStatusText} numberOfLines={1}>
                      Vídeo extra #{idx + 1}
                    </Text>
                  </View>

                  <View style={styles.mediaBtnsRow}>
                    <TouchableOpacity
                      style={styles.previewVideoBtn}
                      onPress={() =>
                        setPreviewVideo({ url: vidUrl, title: `${title.trim() || 'Receita'} · Vídeo ${idx + 1}` })
                      }
                      activeOpacity={0.8}
                    >
                      <PlayIcon size={11} color="#0C0A09" />
                      <Text style={styles.previewVideoBtnText}>Assistir</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.clearMediaBtn}
                      onPress={() => removeExtraVideo(idx)}
                      activeOpacity={0.8}
                    >
                      <TrashIcon size={12} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Nível de Dificuldade */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nível de Dificuldade</Text>
          <View style={styles.tagsRow}>
            {[
              { id: 'BEGINNER' as const, label: 'Iniciante' },
              { id: 'INTERMEDIATE' as const, label: 'Intermediário' },
              { id: 'ADVANCED' as const, label: 'Avançado' },
            ].map((lvl) => {
              const isSelected = difficulty === lvl.id;
              return (
                <TouchableOpacity
                  key={lvl.id}
                  style={[styles.tagChip, isSelected && styles.tagChipSelected]}
                  onPress={() => setDifficulty(lvl.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tagChipText, isSelected && styles.tagChipTextSelected]}>
                    {lvl.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Tags Inclusivas */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tags de Inclusão Alimentar</Text>
          <View style={styles.tagsRow}>
            {tagOptions.map((tag) => {
              const normalizedSelected = selectedTags.map(formatMobileTag);
              const isSelected = normalizedSelected.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagChip, isSelected && styles.tagChipSelected]}
                  onPress={() => toggleTag(tag)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tagChipText, isSelected && styles.tagChipTextSelected]}>{tag}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Informações Nutricionais (Opcional) + Medidor de Pontos */}
        <View style={styles.card}>
          <View style={styles.cardHeaderWithBtn}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <FlameIcon size={16} color="#EA580C" />
              <Text style={styles.cardTitle}>Tabela Nutricional (Opcional)</Text>
            </View>
          </View>

          {!isEditMode && (
            <View style={styles.nutritionGamificationBox}>
              <View style={styles.gamificationHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <TrophyIcon size={15} color="#B45309" />
                  <Text style={styles.gamificationTitle}>Pontuação ao Publicar</Text>
                </View>
                <View style={styles.gamificationPtsBadge}>
                  <Text style={styles.gamificationPtsText}>+{estimatedCreationPoints} pts</Text>
                </View>
              </View>
              <View style={styles.gamificationProgressTrack}>
                <View
                  style={[
                    styles.gamificationProgressFill,
                    { width: `${Math.min(100, Math.round((estimatedCreationPoints / 65) * 100))}%` },
                  ]}
                />
              </View>
              <Text style={styles.gamificationHint}>
                +30 base pela receita · +5 por campo nutricional · +10 bônus ao completar os 5 campos ({filledNutritionCount}/5)
              </Text>
            </View>
          )}

          <View style={styles.nutritionInputsGrid}>
            <View style={styles.nutritionFieldBox}>
              <Text style={styles.fieldLabel}>Calorias</Text>
              <TextInput
                style={styles.input}
                placeholder="ex: 320 kcal"
                placeholderTextColor="#9CA3AF"
                value={nutritionCalories}
                onChangeText={setNutritionCalories}
              />
            </View>
            <View style={styles.nutritionFieldBox}>
              <Text style={styles.fieldLabel}>Carboidratos</Text>
              <TextInput
                style={styles.input}
                placeholder="ex: 28g"
                placeholderTextColor="#9CA3AF"
                value={nutritionCarbs}
                onChangeText={setNutritionCarbs}
              />
            </View>
            <View style={styles.nutritionFieldBox}>
              <Text style={styles.fieldLabel}>Proteínas</Text>
              <TextInput
                style={styles.input}
                placeholder="ex: 24g"
                placeholderTextColor="#9CA3AF"
                value={nutritionProtein}
                onChangeText={setNutritionProtein}
              />
            </View>
            <View style={styles.nutritionFieldBox}>
              <Text style={styles.fieldLabel}>Gorduras</Text>
              <TextInput
                style={styles.input}
                placeholder="ex: 12g"
                placeholderTextColor="#9CA3AF"
                value={nutritionFat}
                onChangeText={setNutritionFat}
              />
            </View>
            <View style={styles.nutritionFieldBox}>
              <Text style={styles.fieldLabel}>Fibras</Text>
              <TextInput
                style={styles.input}
                placeholder="ex: 5g"
                placeholderTextColor="#9CA3AF"
                value={nutritionFiber}
                onChangeText={setNutritionFiber}
              />
            </View>
          </View>
        </View>

        {/* Ingredientes */}
        <View style={styles.card}>
          <View style={styles.cardHeaderWithBtn}>
            <Text style={styles.cardTitle}>Ingredientes</Text>
            <TouchableOpacity style={styles.addMiniBtn} onPress={addIngredientRow} activeOpacity={0.7}>
              <PlusIcon size={14} color="#0C0A09" />
              <Text style={styles.addMiniBtnText}>Adicionar</Text>
            </TouchableOpacity>
          </View>

          {ingredients.map((ing, idx) => {
            const rowSuggestions =
              focusedIngredientIdx === idx && ing.name.trim().length > 0
                ? getItemSuggestions(
                    ing.name,
                    catalog,
                    ingredients
                      .filter((_, otherIdx) => otherIdx !== idx && Boolean(_.name.trim()))
                      .map((item) => ({ name: item.name, quantity: item.quantity })),
                    5
                  )
                : [];

            return (
              <View key={idx} style={{ gap: 6 }}>
                <View style={styles.builderRow}>
                  <TextInput
                    testID={`create-recipe-ing-name-${idx}`}
                    style={[styles.input, { flex: 2 }]}
                    placeholder="Ingrediente (ex: Farinha de Arroz)"
                    placeholderTextColor="#9CA3AF"
                    value={ing.name}
                    onFocus={() => setFocusedIngredientIdx(idx)}
                    onChangeText={(v) => {
                      setFocusedIngredientIdx(idx);
                      updateIngredient(idx, 'name', v);
                    }}
                  />
                  <TextInput
                    testID={`create-recipe-ing-qty-${idx}`}
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Qtd (ex: 200g)"
                    placeholderTextColor="#9CA3AF"
                    value={ing.quantity}
                    onChangeText={(v) => updateIngredient(idx, 'quantity', v)}
                  />
                  {ingredients.length > 1 ? (
                    <TouchableOpacity
                      style={styles.removeRowBtn}
                      onPress={() => removeIngredient(idx)}
                      activeOpacity={0.7}
                    >
                      <TrashIcon size={14} color="#EF4444" />
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.removeRowBtn, { opacity: 0 }]} pointerEvents="none">
                      <TrashIcon size={14} color="transparent" />
                    </View>
                  )}
                </View>

                {rowSuggestions.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.ingSuggestionsRow}
                    keyboardShouldPersistTaps="handled"
                  >
                    {rowSuggestions.map((sug) => (
                      <TouchableOpacity
                        key={sug.key}
                        style={[
                          styles.ingSuggestionChip,
                          sug.inCurrentList && styles.ingSuggestionChipPresent,
                        ]}
                        onPress={() => {
                          setIngredients((prev) =>
                            prev.map((row, rowIdx) =>
                              rowIdx === idx
                                ? {
                                    name: sug.name,
                                    quantity: row.quantity.trim() ? row.quantity : sug.lastQuantity,
                                  }
                                : row
                            )
                          );
                          setFocusedIngredientIdx(null);
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.ingSuggestionText}>
                          {sug.inCurrentList
                            ? `${sug.name} (já na receita · vai somar)`
                            : sug.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            );
          })}
        </View>

        {/* Passos do Modo de Preparo (com vídeo opcional por passo) */}
        <View style={styles.card}>
          <View style={styles.cardHeaderWithBtn}>
            <Text style={styles.cardTitle}>Passos do Preparo</Text>
            <TouchableOpacity style={styles.addMiniBtn} onPress={addStepRow} activeOpacity={0.7}>
              <PlusIcon size={14} color="#0C0A09" />
              <Text style={styles.addMiniBtnText}>Adicionar</Text>
            </TouchableOpacity>
          </View>

          {steps.map((st, idx) => (
            <View key={idx} style={styles.stepCardBox}>
              <View style={styles.stepBuilderRow}>
                <View style={styles.stepNumCircle}>
                  <Text style={styles.stepNumText}>{idx + 1}</Text>
                </View>
                <TextInput
                  testID={`create-recipe-step-${idx}`}
                  style={[styles.input, { flex: 1 }]}
                  placeholder={`Instrução do passo ${idx + 1}...`}
                  placeholderTextColor="#9CA3AF"
                  multiline
                  value={st.instruction}
                  onChangeText={(v) => updateStepField(idx, 'instruction', v)}
                />
                {steps.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeRowBtn}
                    onPress={() => removeStep(idx)}
                    activeOpacity={0.7}
                  >
                    <TrashIcon size={14} color="#EF4444" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Controles de tempo e vídeo do passo */}
              <View style={styles.stepExtraRow}>
                <View style={styles.stepTimeBox}>
                  <Text style={styles.stepTimeLabel}>Min:</Text>
                  <TextInput
                    style={styles.stepTimeInput}
                    keyboardType="numeric"
                    value={st.estimatedTimeMinutes}
                    onChangeText={(v) => updateStepField(idx, 'estimatedTimeMinutes', v)}
                  />
                </View>

                <View style={styles.mediaBtnsRow}>
                  <TouchableOpacity
                    style={[styles.stepVideoToggleBtn, (st.videoUrl || st.showVideoInput) && styles.stepVideoToggleBtnActive]}
                    onPress={() => updateStepField(idx, 'showVideoInput', !st.showVideoInput)}
                    activeOpacity={0.8}
                  >
                    <PlayIcon size={11} color="#1E3A8A" />
                    <Text style={styles.stepVideoToggleText}>
                      {st.videoUrl ? 'Vídeo do Passo ✓' : '+ Vídeo no Passo'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.stepUploadVideoBtn}
                    onPress={() =>
                      pickAndUploadMedia('video', 'library', 'steps', `step-${idx}`, (url) => {
                        updateStepField(idx, 'videoUrl', url);
                        updateStepField(idx, 'showVideoInput', true);
                      })
                    }
                    disabled={uploadingTarget !== null}
                    activeOpacity={0.8}
                  >
                    {uploadingTarget === `step-${idx}` ? (
                      <ActivityIndicator size="small" color="#0C0A09" />
                    ) : (
                      <Text style={styles.stepUploadVideoText}>Upload</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {(st.showVideoInput || st.videoUrl.length > 0) && (
                <View style={styles.stepVideoInputRow}>
                  <TextInput
                    style={[styles.input, { flex: 1, fontSize: 12 }]}
                    placeholder="URL do vídeo demonstrativo deste passo..."
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={st.videoUrl}
                    onChangeText={(v) => updateStepField(idx, 'videoUrl', v)}
                  />
                  {st.videoUrl.trim().length > 0 && (
                    <TouchableOpacity
                      style={styles.previewVideoBtn}
                      onPress={() =>
                        setPreviewVideo({
                          url: st.videoUrl.trim(),
                          title: `Passo ${idx + 1} - Demonstração`,
                        })
                      }
                      activeOpacity={0.8}
                    >
                      <PlayIcon size={11} color="#0C0A09" />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Botão de Envio */}
        <TouchableOpacity
          testID="create-recipe-submit"
          style={[styles.submitBtn, (isSubmitting || uploadingTarget !== null) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting || uploadingTarget !== null}
          activeOpacity={0.8}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#0C0A09" />
          ) : (
            <Text style={styles.submitBtnText}>
              {isEditMode ? 'Salvar Alterações' : 'Salvar e Publicar Receita'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.blackContour,
    backgroundColor: theme.colors.background,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  cardHeaderWithBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  mediaSection: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mediaLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  mediaLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  mediaBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mediaActionBtn: {
    backgroundColor: theme.colors.primary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  videoActionBtn: {
    backgroundColor: '#EFF6FF',
    borderColor: '#1E3A8A',
  },
  mediaActionBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  coverPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 10,
    padding: 6,
    gap: 10,
  },
  coverPreviewImg: {
    width: 68,
    height: 48,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
  },
  clearMediaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  templatesWrap: {
    gap: 6,
  },
  templatesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  templatesRow: {
    gap: 8,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  templateChipActive: {
    backgroundColor: '#FED74C',
    borderColor: theme.colors.blackContour,
  },
  templateThumb: {
    width: 22,
    height: 22,
    borderRadius: 5,
  },
  templateChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  clearMediaBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
  },
  videoAttachedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  videoStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#15803D',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  videoStatusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  previewVideoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  previewVideoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  extraMediaBlock: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1.5,
    borderTopColor: '#E5E7EB',
    gap: 8,
  },
  extraMediaTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4B5563',
  },
  urlDraftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  urlDraftAddBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    justifyContent: 'center',
    alignItems: 'center',
  },
  galleryThumbRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  galleryThumbItem: {
    position: 'relative',
    width: 72,
    height: 54,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
  },
  galleryThumbImg: {
    width: '100%',
    height: '100%',
  },
  galleryThumbRemove: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  addMiniBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  input: {
    backgroundColor: '#FAFAF9',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: theme.colors.blackContour,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  tagChipSelected: {
    backgroundColor: theme.colors.primary,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  tagChipTextSelected: {
    color: theme.colors.blackContour,
    fontWeight: '800',
  },
  builderRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  stepCardBox: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    padding: 8,
    gap: 8,
  },
  stepBuilderRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  stepExtraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 34,
    gap: 8,
  },
  stepTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepTimeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#57534E',
  },
  stepTimeInput: {
    width: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 3,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    color: theme.colors.blackContour,
  },
  stepVideoToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#1E3A8A',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepVideoToggleBtnActive: {
    backgroundColor: '#DBEAFE',
  },
  stepVideoToggleText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1E3A8A',
  },
  stepUploadVideoBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepUploadVideoText: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  stepVideoInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 34,
  },
  stepNumCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  removeRowBtn: {
    padding: 6,
  },
  ingSuggestionsRow: {
    gap: 6,
    paddingBottom: 2,
  },
  ingSuggestionChip: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  ingSuggestionChipPresent: {
    backgroundColor: '#FFEDD5',
  },
  ingSuggestionText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  submitBtn: {
    backgroundColor: theme.colors.primary,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: 6,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  nutritionGamificationBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  gamificationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gamificationTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
  gamificationPtsBadge: {
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  gamificationPtsText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  gamificationProgressTrack: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
  },
  gamificationProgressFill: {
    height: '100%',
    backgroundColor: '#22C55E',
  },
  gamificationHint: {
    fontSize: 11,
    fontWeight: '600',
    color: '#78350F',
    lineHeight: 15,
  },
  nutritionInputsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  nutritionFieldBox: {
    width: '47%',
    flexGrow: 1,
  },
});
