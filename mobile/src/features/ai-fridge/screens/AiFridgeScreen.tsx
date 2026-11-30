import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PlusIcon,
  CloseIcon,
  ClockIcon,
  ChefHatIcon,
  ArrowRightIcon,
  CheckIcon,
  FridgeIcon,
  SearchIcon,
  ShoppingCartIcon,
} from '../../../components/common/VectorIcons';
import api, { sortMatchedRecipesByEase } from '../../../services/api';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import type { MatchedRecipe } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { AlertModal } from '../../../components/common/AlertModal';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import {
  getItemSuggestions,
  getRecentSavedItems,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  removeSavedItem,
  type SavedItemEntry,
} from '../../../utils/itemCatalog';
import { formatDifficulty } from '../../../utils/formatters';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

interface AiFridgeScreenProps {
  onNavigateToRecipe: (recipeId: string) => void;
}

const QUICK_INGREDIENTS = [
  'Ovos',
  'Tomate',
  'Frango',
  'Cenoura',
  'Arroz',
  'Batata',
  'Abobrinha',
  'Azeite',
  'Cebola',
  'Alho',
];

function matchLocalFallbackRecipes(ingredients: string[]): MatchedRecipe[] {
  const searchedKeys = ingredients
    .map((item) => normalizeIngredientKey(item) || item.trim().toLowerCase())
    .filter(Boolean);

  if (searchedKeys.length === 0) return [];

  const matchedList = MOCK_RECIPES.map((r) => {
    const mappedIngredients = r.ingredients.map((ing) => ({ name: ing.item, quantity: ing.amount }));
    const matchedIngredients: string[] = [];
    const missingIngredients: string[] = [];

    for (const ing of mappedIngredients) {
      const ingKey = normalizeIngredientKey(ing.name) || ing.name.trim().toLowerCase();
      if (searchedKeys.some((k) => ingKey.includes(k) || k.includes(ingKey))) {
        matchedIngredients.push(ing.name);
      } else {
        missingIngredients.push(ing.name);
      }
    }

    const total = mappedIngredients.length || 1;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      difficultyLevel:
        r.difficulty === 'Fácil'
          ? 'BEGINNER'
          : r.difficulty === 'Intermediário'
            ? 'INTERMEDIATE'
            : 'ADVANCED',
      estimatedTimeMinutes: parseInt(r.time, 10) || 20,
      servings: r.servings,
      tags: r.tags,
      imageUrl: r.imageUrl,
      images: r.images || [],
      videoUrl: r.videoUrl,
      videos: r.videos || [],
      ingredients: mappedIngredients,
      steps: r.steps.map((st, idx) => ({
        order: typeof st.stepNumber === 'number' && st.stepNumber >= 1 ? st.stepNumber : idx + 1,
        instruction: st.description,
        estimatedTimeMinutes: 5,
      })),
      nutrition: {
        calories: r.calories,
        carbs: r.nutrition.carbs,
        protein: r.nutrition.protein,
        fat: r.nutrition.fat,
        fiber: r.nutrition.fiber,
      },
      matchedIngredients,
      missingIngredients,
      matchPercentage: Math.round((matchedIngredients.length / total) * 100),
      matchedCount: matchedIngredients.length,
    } as MatchedRecipe;
  })
    .filter((item) => item.matchedCount > 0);
  return sortMatchedRecipesByEase(matchedList);
}

export const AiFridgeScreen: React.FC<AiFridgeScreenProps> = ({ onNavigateToRecipe }) => {
  const { isGuest, navigateToAuth } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [matchedRecipes, setMatchedRecipes] = useState<MatchedRecipe[]>([]);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [addingRecipeId, setAddingRecipeId] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);

  useEffect(() => {
    loadSavedCatalog().then(setCatalog).catch(() => {});
  }, []);

  useEffect(() => {
    if (!duplicateNotice) return;
    const timer = setTimeout(() => setDuplicateNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [duplicateNotice]);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    buttonText?: string;
    secondaryButtonText?: string;
    onConfirm?: () => void;
    onSecondaryPress?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'confused',
  });

  const fridgeSuggestions = useMemo(
    () =>
      getItemSuggestions(
        customInput,
        catalog,
        selectedIngredients.map((name) => ({ name })),
        6
      ),
    [customInput, catalog, selectedIngredients]
  );

  const recentSavedFridge = useMemo(() => getRecentSavedItems(catalog, 8), [catalog]);

  const toggleIngredient = (ing: string) => {
    const trimmed = ing.trim();
    if (!trimmed) return;
    const targetKey = normalizeIngredientKey(trimmed);
    const exists = selectedIngredients.some((i) =>
      targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setSelectedIngredients(
        selectedIngredients.filter((i) =>
          targetKey ? normalizeIngredientKey(i) !== targetKey : i.toLowerCase() !== trimmed.toLowerCase()
        )
      );
    } else {
      setDuplicateNotice(null);
      const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      setSelectedIngredients([...selectedIngredients, formatted]);
      recordSavedItem({ name: formatted }).then(setCatalog).catch(() => {});
    }
  };

  const addIngredientFromSuggestion = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    const targetKey = normalizeIngredientKey(trimmed);
    const existing = selectedIngredients.find((i) =>
      targetKey ? normalizeIngredientKey(i) === targetKey : i.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      setDuplicateNotice(`"${existing}" já está na geladeira!`);
      setCustomInput('');
      setShowSuggestions(false);
      return;
    }
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    setDuplicateNotice(null);
    setSelectedIngredients((prev) => [...prev, formatted]);
    recordSavedItem({ name: formatted }).then(setCatalog).catch(() => {});
    setCustomInput('');
    setShowSuggestions(false);
  };

  const addCustomIngredient = () => {
    const raw = customInput.trim();
    if (!raw) return;

    const parts = raw.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
    const duplicatesSkipped: string[] = [];
    const addedFormatted: string[] = [];
    const updated = [...selectedIngredients];

    for (const part of parts) {
      if (updated.length >= 20) break;
      const sanitized = part.replace(/[<>{}\\]/g, '').trim().slice(0, 60);
      if (sanitized.length < 2) continue;
      const formatted = sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
      const key = normalizeIngredientKey(formatted);
      const existingMatch = updated.find((i) =>
        key ? normalizeIngredientKey(i) === key : i.toLowerCase() === formatted.toLowerCase()
      );
      if (existingMatch) {
        duplicatesSkipped.push(existingMatch);
      } else {
        updated.push(formatted);
        addedFormatted.push(formatted);
      }
    }

    if (addedFormatted.length > 0) {
      setSelectedIngredients(updated);
      Promise.all(addedFormatted.map((name) => recordSavedItem({ name })))
        .then((results) => {
          const last = results[results.length - 1];
          if (last) setCatalog(last);
        })
        .catch(() => {});
    }

    if (duplicatesSkipped.length > 0 && addedFormatted.length === 0) {
      setDuplicateNotice(`"${duplicatesSkipped[0]}" já está na sua geladeira!`);
    } else if (selectedIngredients.length >= 20 && addedFormatted.length === 0) {
      setDuplicateNotice('Limite de 20 ingredientes atingido.');
    } else {
      setDuplicateNotice(null);
    }

    setCustomInput('');
    setShowSuggestions(false);
  };

  const handleSearchRecipes = async () => {
    if (selectedIngredients.length === 0) {
      setAlertConfig({
        visible: true,
        title: 'Geladeira Vazia?',
        message: 'Escolha pelo menos 1 ingrediente que você tem em mãos para buscar receitas no catálogo!',
        variant: 'confused',
        buttonText: 'Entendi!',
      });
      return;
    }

    try {
      setIsSearching(true);
      setHasSearched(true);
      setSearchNotice(null);
      const res = await api.recipes.matchByIngredients(selectedIngredients, 12);
      const normalized = (res.items || []).map((item) => ({
        ...item,
        steps: (item.steps || []).map((st, idx) => ({
          ...st,
          order: typeof st.order === 'number' && st.order >= 1 ? st.order : idx + 1,
        })),
      }));
      setMatchedRecipes(sortMatchedRecipesByEase(normalized));
    } catch (err: any) {
      const isNetworkErr = err?.statusCode === 0 || err?.errorCode === 'NETWORK_ERROR' || err?.errorCode === 'TIMEOUT';
      if (isNetworkErr) {
        setSearchNotice('Sem conexão no momento: exibindo receitas compatíveis salvas no aplicativo.');
        setMatchedRecipes(matchLocalFallbackRecipes(selectedIngredients));
      } else {
        setMatchedRecipes([]);
        setAlertConfig({
          visible: true,
          title: 'Erro ao Buscar Receitas',
          message: sanitizeErrorMessage(
            err,
            'Não foi possível consultar o catálogo de receitas agora. Tente novamente.',
            'carregar-receita'
          ),
          variant: 'angry',
          buttonText: 'Entendi',
        });
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddMissingToShoppingList = async (recipe: MatchedRecipe) => {
    if (recipe.missingIngredients.length === 0 || addingRecipeId) return;

    if (isGuest) {
      setAlertConfig({
        visible: true,
        title: 'Entre na sua conta',
        message: 'Faça login para enviar os ingredientes faltantes diretamente para sua Lista de Compras sincronizada.',
        variant: 'info',
        buttonText: 'Fazer Login',
        secondaryButtonText: 'Agora não',
        onConfirm: () => navigateToAuth('Login'),
        onSecondaryPress: () => setAlertConfig((prev) => ({ ...prev, visible: false })),
      });
      return;
    }

    try {
      setAddingRecipeId(recipe.id);
      const res = await api.shoppingList.addRecipe({
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        selectedIngredients: recipe.missingIngredients,
        ingredients: recipe.missingIngredients.map((name) => ({
          name,
          quantity: 'A gosto',
        })),
      });
      const count = res?.addedCount ?? recipe.missingIngredients.length;
      setAlertConfig({
        visible: true,
        title: 'Lista de Compras Atualizada!',
        message: `${count} ${count === 1 ? 'ingrediente faltante adicionado' : 'ingredientes faltantes adicionados'} com sucesso.`,
        variant: 'success',
        buttonText: 'Ótimo!',
      });
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Não foi possível adicionar',
        message: sanitizeErrorMessage(
          err,
          'Falha ao enviar os ingredientes faltantes para a Lista de Compras.',
          'exportar'
        ),
        variant: 'angry',
        buttonText: 'Entendi',
      });
    } finally {
      setAddingRecipeId(null);
    }
  };

  return (
    <SafeAreaView testID="ai-fridge-screen" style={[styles.container, { backgroundColor: a11yColors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <FridgeIcon size={24} color="#0C0A09" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]} numberOfLines={1}>
              O que tem na geladeira?
            </Text>
            <Text style={[styles.headerSubtitle, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]} numberOfLines={1}>
              Encontre receitas reais do catálogo Tempera
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner explicativo */}
        <View
          style={[
            styles.introCard,
            highContrastMode && { backgroundColor: '#16161B', borderColor: '#FED74C' },
          ]}
        >
          <Text style={[styles.introTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(17) }]}>
            Busque com o que você tem em casa
          </Text>
          <Text style={[styles.introDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]}>
            Selecione ou digite os itens da sua bancada para encontrar receitas compatíveis no catálogo, ver o que falta e adicionar à sua Lista de Compras.
          </Text>
        </View>

        {/* Input Customizado + Sugestões ao Digitar */}
        <View
          style={[
            styles.inputCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text style={[styles.cardLabel, { color: a11yColors.textPrimary }]}>Adicionar Ingrediente:</Text>
          <View style={styles.inputRow}>
            <TextInput
              testID="fridge-custom-input"
              style={[
                styles.textInput,
                highContrastMode && { backgroundColor: a11yColors.background, borderColor: a11yColors.border, color: a11yColors.textPrimary },
              ]}
              placeholder="Ex: Mandioquinha, Salmão, Espinafre..."
              placeholderTextColor="#9CA3AF"
              value={customInput}
              onFocus={() => setShowSuggestions(true)}
              onChangeText={(txt) => {
                setCustomInput(txt);
                setShowSuggestions(true);
              }}
              onSubmitEditing={addCustomIngredient}
            />
            <TouchableOpacity testID="fridge-add-custom-btn" style={styles.addBtn} onPress={addCustomIngredient} activeOpacity={0.8}>
              <PlusIcon size={18} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {duplicateNotice && (
            <View style={styles.duplicateToast}>
              <Text style={styles.duplicateToastText}>{duplicateNotice}</Text>
              <TouchableOpacity onPress={() => setDuplicateNotice(null)} hitSlop={8}>
                <Text style={styles.duplicateToastClose}>✕</Text>
              </TouchableOpacity>
            </View>
          )}

          {showSuggestions && customInput.trim().length > 0 && fridgeSuggestions.length > 0 && (
            <View
              style={[
                styles.autocompleteBox,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              ]}
            >
              {fridgeSuggestions.map((sug) => (
                <View key={sug.key} style={styles.autocompleteRow}>
                  <TouchableOpacity
                    style={styles.autocompleteTouch}
                    onPress={() => addIngredientFromSuggestion(sug.name)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.autocompleteName, { color: a11yColors.textPrimary }]}>{sug.name}</Text>
                    {sug.source === 'user' && (
                      <View style={styles.autocompleteSavedBadge}>
                        <Text style={styles.autocompleteSavedText}>Salvo</Text>
                      </View>
                    )}
                    <Text
                      style={[
                        styles.autocompleteHint,
                        sug.inCurrentList && styles.autocompleteHintPresent,
                      ]}
                    >
                      {sug.inCurrentList ? '✓ Já selecionado' : '+ Adicionar'}
                    </Text>
                  </TouchableOpacity>
                  {sug.source === 'user' && (
                    <TouchableOpacity
                      onPress={() => removeSavedItem(sug.key).then(setCatalog)}
                      hitSlop={6}
                      style={{ paddingHorizontal: 4 }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: a11yColors.textSecondary }}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}

          {recentSavedFridge.length > 0 && (
            <View style={styles.recentSavedWrap}>
              <Text style={[styles.recentSavedLabel, { color: a11yColors.textSecondary }]}>Salvos no aparelho:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
                keyboardShouldPersistTaps="handled"
              >
                {recentSavedFridge.map((saved) => {
                  const isAdded = selectedIngredients.some(
                    (sel) => normalizeIngredientKey(sel) === saved.key
                  );
                  return (
                    <TouchableOpacity
                      key={saved.key}
                      style={[
                        styles.recentChip,
                        highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                        isAdded && styles.recentChipActive,
                        highContrastMode && isAdded && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                      ]}
                      onPress={() => toggleIngredient(saved.name)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.recentChipText,
                          highContrastMode && { color: isAdded ? '#09090B' : a11yColors.textPrimary },
                        ]}
                      >
                        {isAdded ? `✓ ${saved.name}` : `+ ${saved.name}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Chips de Ingredientes Selecionados */}
        <View
          style={[
            styles.selectedSection,
            highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text style={[styles.cardLabel, { color: a11yColors.textPrimary }]}>
            Itens na Geladeira ({selectedIngredients.length}):
          </Text>
          {selectedIngredients.length === 0 ? (
            <Text style={[styles.emptyText, { color: a11yColors.textSecondary }]}>Nenhum ingrediente selecionado ainda.</Text>
          ) : (
            <View style={styles.chipsWrap}>
              {selectedIngredients.map((item) => (
                <View key={item} style={styles.selectedChip}>
                  <Text style={styles.selectedChipText}>{item}</Text>
                  <TouchableOpacity onPress={() => toggleIngredient(item)} activeOpacity={0.7}>
                    <CloseIcon size={12} color="#0C0A09" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Sugestões Rápidas */}
        <View
          style={[
            styles.suggestionsCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text style={[styles.cardLabel, { color: a11yColors.textPrimary }]}>Sugestões Rápidas da Cozinha:</Text>
          <View style={styles.chipsWrap}>
            {QUICK_INGREDIENTS.map((ing) => {
              const ingKey = normalizeIngredientKey(ing);
              const isSelected = selectedIngredients.some((i) =>
                ingKey ? normalizeIngredientKey(i) === ingKey : i.toLowerCase() === ing.toLowerCase()
              );
              return (
                <TouchableOpacity
                  key={ing}
                  style={[
                    styles.quickChip,
                    highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                    isSelected && styles.quickChipSelected,
                    highContrastMode && isSelected && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                  ]}
                  onPress={() => toggleIngredient(ing)}
                  activeOpacity={0.7}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {isSelected ? (
                      <CheckIcon size={11} color="#0C0A09" />
                    ) : (
                      <Text style={[styles.quickChipText, highContrastMode && { color: a11yColors.textPrimary }]}>+</Text>
                    )}
                    <Text
                      style={[
                        styles.quickChipText,
                        highContrastMode && { color: a11yColors.textPrimary },
                        isSelected && styles.quickChipTextSelected,
                        highContrastMode && isSelected && { color: '#09090B' },
                      ]}
                    >
                      {ing}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Botão Buscar Receitas */}
        <TouchableOpacity
          testID="fridge-search-btn"
          style={[
            styles.searchBtn,
            highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
            isSearching && styles.buttonDisabled,
          ]}
          onPress={handleSearchRecipes}
          disabled={isSearching}
          activeOpacity={0.85}
        >
          {isSearching ? (
            <View style={styles.searchingRow}>
              <ActivityIndicator size="small" color="#0C0A09" />
              <Text style={styles.searchBtnText}>Buscando receitas no catálogo...</Text>
            </View>
          ) : (
            <>
              <SearchIcon size={18} color="#0C0A09" />
              <Text style={styles.searchBtnText}>Buscar Receitas</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Resultados do Catálogo */}
        {hasSearched && !isSearching && (
          <View style={styles.resultsSection}>
            <View style={styles.resultsHeaderRow}>
              <Text style={[styles.resultsSectionTitle, { color: a11yColors.textPrimary }]}>
                Receitas encontradas no catálogo
              </Text>
              <View style={styles.resultsCountBadge}>
                <Text style={styles.resultsCountText}>{matchedRecipes.length}</Text>
              </View>
            </View>

            {searchNotice && (
              <View
                style={[
                  styles.noticeBox,
                  highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
                ]}
              >
                <Text style={[styles.noticeBoxText, highContrastMode && { color: '#FDE68A' }]}>{searchNotice}</Text>
              </View>
            )}

            {matchedRecipes.length === 0 ? (
              <View
                style={[
                  styles.emptyResultsCard,
                  { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                ]}
              >
                <Text style={[styles.emptyResultsTitle, { color: a11yColors.textPrimary }]}>
                  Nenhuma receita encontrada
                </Text>
                <Text style={[styles.emptyResultsDesc, { color: a11yColors.textSecondary }]}>
                  Tente adicionar mais ingredientes básicos (como Ovos, Frango, Tomate ou Arroz) para ampliar os resultados.
                </Text>
              </View>
            ) : (
              matchedRecipes.map((recipe) => {
                const imageUri = resolveMediaUrl(recipe.imageUrl);
                const cleanTags = (recipe.tags || [])
                  .map((t) => t.replace(/^#+/, '').trim())
                  .filter(Boolean);

                return (
                  <View
                    key={recipe.id}
                    style={[
                      styles.recipeResultCard,
                      { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                    ]}
                  >
                    <View style={styles.resultTopRow}>
                      {imageUri ? (
                        <Image source={{ uri: imageUri }} style={styles.resultImage} />
                      ) : (
                        <View style={[styles.resultImage, styles.resultImagePlaceholder, highContrastMode && { backgroundColor: a11yColors.surfaceMuted }]}>
                          <ChefHatIcon size={24} color={a11yColors.textPrimary} />
                        </View>
                      )}

                      <View style={styles.resultTopInfo}>
                        <View
                          style={[
                            styles.matchBadge,
                            recipe.matchPercentage >= 70 && styles.matchBadgeHigh,
                          ]}
                        >
                          <Text style={styles.matchBadgeText}>
                            {recipe.matchPercentage}% compatível ({recipe.matchedCount}/{recipe.ingredients?.length || recipe.matchedCount})
                          </Text>
                        </View>
                        <Text style={[styles.resultTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(16) }]} numberOfLines={2}>
                          {recipe.title}
                        </Text>
                      </View>
                    </View>

                    {recipe.description ? (
                      <Text style={[styles.resultDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]} numberOfLines={2}>
                        {recipe.description}
                      </Text>
                    ) : null}

                    <View style={styles.resultMetaRow}>
                      <View style={styles.metaItem}>
                        <ClockIcon size={12} color={a11yColors.textSecondary} />
                        <Text style={[styles.metaItemText, { color: a11yColors.textSecondary }]}>
                          {recipe.estimatedTimeMinutes} min
                        </Text>
                      </View>
                      <View style={styles.metaItem}>
                        <ChefHatIcon size={12} color={a11yColors.textSecondary} />
                        <Text style={[styles.metaItemText, { color: a11yColors.textSecondary }]}>
                          {formatDifficulty(recipe.difficultyLevel)}
                        </Text>
                      </View>
                    </View>

                    {cleanTags.length > 0 && (
                      <View style={styles.tagsWrap}>
                        {cleanTags.map((tag, idx) => (
                          <View
                            key={`${recipe.id}-tag-${idx}`}
                            style={[
                              styles.tagPill,
                              highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
                            ]}
                          >
                            <Text style={[styles.tagPillText, highContrastMode && { color: '#FDE68A' }]}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Ingredientes compatíveis vs faltantes */}
                    <View
                      style={[
                        styles.matchDetailsBox,
                        highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                      ]}
                    >
                      <Text style={[styles.matchSubLabel, { color: a11yColors.textPrimary }]}>
                        Você já tem ({recipe.matchedIngredients.length}):
                      </Text>
                      <Text style={[styles.matchedListText, highContrastMode && { color: '#BBF7D0' }]}>
                        {recipe.matchedIngredients.join(', ')}
                      </Text>

                      <Text style={[styles.matchSubLabel, { marginTop: 6, color: highContrastMode ? '#FCD34D' : '#B45309' }]}>
                        {recipe.missingIngredients.length === 0
                          ? 'Você tem todos os ingredientes!'
                          : `Faltam (${recipe.missingIngredients.length}):`}
                      </Text>
                      {recipe.missingIngredients.length > 0 && (
                        <Text style={[styles.missingListText, { color: a11yColors.textSecondary }]}>
                          {recipe.missingIngredients.join(', ')}
                        </Text>
                      )}
                    </View>

                    <View style={styles.cardActionsCol}>
                      <TouchableOpacity
                        style={[
                          styles.openRecipeBtn,
                          highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                        ]}
                        onPress={() => onNavigateToRecipe(recipe.id)}
                        activeOpacity={0.8}
                      >
                        <ChefHatIcon size={16} color="#0C0A09" />
                        <Text style={styles.openRecipeBtnText}>Ver Receita Completa</Text>
                        <ArrowRightIcon size={14} color="#0C0A09" />
                      </TouchableOpacity>

                      {recipe.missingIngredients.length > 0 && (
                        <TouchableOpacity
                          testID="fridge-add-missing-btn"
                          style={[
                            styles.addMissingBtn,
                            highContrastMode && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                            addingRecipeId === recipe.id && styles.buttonDisabled,
                          ]}
                          onPress={() => handleAddMissingToShoppingList(recipe)}
                          disabled={addingRecipeId === recipe.id}
                          activeOpacity={0.8}
                        >
                          {addingRecipeId === recipe.id ? (
                            <ActivityIndicator size="small" color={highContrastMode ? '#BBF7D0' : '#0C0A09'} />
                          ) : (
                            <>
                              <ShoppingCartIcon size={15} color={highContrastMode ? '#BBF7D0' : '#0C0A09'} />
                              <Text style={[styles.addMissingBtnText, highContrastMode && { color: '#BBF7D0' }]}>
                                Adicionar faltantes à Lista de Compras
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        variant={alertConfig.variant}
        buttonText={alertConfig.buttonText || 'Entendido!'}
        secondaryButtonText={alertConfig.secondaryButtonText}
        onSecondaryPress={alertConfig.onSecondaryPress}
        onClose={() => {
          const cb = alertConfig.onConfirm;
          setAlertConfig((prev) => ({ ...prev, visible: false }));
          if (cb) cb();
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
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0C0A09',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#787878',
    fontWeight: '500',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  introCard: {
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
  introTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 4,
  },
  introDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    flex: 1,
    height: 42,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#0C0A09',
    backgroundColor: '#FAFAF9',
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  emptyText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  suggestionsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  quickChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickChipSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#0C0A09',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  quickChipTextSelected: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    paddingVertical: 14,
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: 4,
  },
  searchBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  searchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  resultsSection: {
    gap: 12,
    marginTop: 6,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultsSectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0C0A09',
  },
  resultsCountBadge: {
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  resultsCountText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  noticeBox: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 10,
  },
  noticeBoxText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0C0A09',
  },
  emptyResultsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyResultsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  emptyResultsDesc: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },
  recipeResultCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 10,
  },
  resultTopRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  resultImage: {
    width: 72,
    height: 72,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
  },
  resultImagePlaceholder: {
    backgroundColor: '#FED74C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTopInfo: {
    flex: 1,
    gap: 6,
  },
  matchBadge: {
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  matchBadgeHigh: {
    backgroundColor: '#DCFCE7',
  },
  matchBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0C0A09',
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0C0A09',
  },
  resultDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  resultMetaRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItemText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#44403C',
  },
  matchDetailsBox: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 10,
  },
  matchSubLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  matchedListText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0C0A09',
    marginTop: 2,
  },
  missingListText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
    marginTop: 2,
  },
  cardActionsCol: {
    gap: 8,
    marginTop: 2,
  },
  openRecipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 6,
  },
  openRecipeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  addMissingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF9F2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 6,
  },
  addMissingBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  duplicateToast: {
    marginTop: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  duplicateToastText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  duplicateToastClose: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  autocompleteBox: {
    marginTop: 8,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    backgroundColor: '#FFFDF9',
    overflow: 'hidden',
  },
  autocompleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  autocompleteTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  autocompleteName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  autocompleteSavedBadge: {
    backgroundColor: '#FED74C',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  autocompleteSavedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  autocompleteHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  autocompleteHintPresent: {
    color: '#15803D',
  },
  recentSavedWrap: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 6,
  },
  recentSavedLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#78716C',
  },
  recentChip: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  recentChipActive: {
    backgroundColor: '#FED74C',
  },
  recentChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
});
