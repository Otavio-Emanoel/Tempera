import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import {
  ShoppingCartIcon,
  PlusIcon,
  CheckIcon,
  TrashIcon,
  RefreshIcon,
  EditIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { ShoppingListSummary, ShoppingItem, ShoppingCategory } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { AlertModal } from '../../../components/common/AlertModal';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import {
  autoCategorizeIngredient,
  CATEGORY_SHORT_LABELS,
  getItemSuggestions,
  getRecentSavedItems,
  loadSavedCatalog,
  normalizeIngredientKey,
  recordSavedItem,
  removeSavedItem,
  sumOrCombineQuantities,
  syncCatalogFromItems,
  type ItemSuggestion,
  type SavedItemEntry,
} from '../../../utils/itemCatalog';

export { sumOrCombineQuantities };

const CATEGORY_META: Record<ShoppingCategory, { label: string; color: string; darkBg: string }> = {
  produce: { label: 'Hortifrúti', color: '#DCFCE7', darkBg: '#0B2617' },
  butchery: { label: 'Carnes & Aves', color: '#FEE2E2', darkBg: '#2A1215' },
  dairy: { label: 'Laticínios', color: '#FEF3C7', darkBg: '#261C0A' },
  pantry: { label: 'Mercearia & Grãos', color: '#E0E7FF', darkBg: '#0C1E35' },
  spices: { label: 'Temperos & Ervas', color: '#FFEDD5', darkBg: '#261C0A' },
  bakery: { label: 'Padaria & Massas', color: '#FCE7F3', darkBg: '#2E1023' },
  other: { label: 'Outros Itens', color: '#F3F4F6', darkBg: '#1F1F26' },
};

export const ShoppingListScreen: React.FC = () => {
  const { isGuest } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const [summary, setSummary] = useState<ShoppingListSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShoppingCategory>('produce');
  const [categoryManual, setCategoryManual] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const [catalog, setCatalog] = useState<SavedItemEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mergeNotice, setMergeNotice] = useState<{
    message: string;
    previousItem?: ShoppingItem;
  } | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemName, setEditItemName] = useState('');
  const [editItemQty, setEditItemQty] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    buttonText?: string;
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'angry',
  });

  const closeAlert = () => setAlertConfig((prev) => ({ ...prev, visible: false }));

  useEffect(() => {
    loadSavedCatalog().then(setCatalog).catch(() => {});
  }, []);

  useEffect(() => {
    if (!mergeNotice) return;
    const timer = setTimeout(() => setMergeNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [mergeNotice]);

  const fetchShoppingList = async () => {
    try {
      setLoading(true);
      const data = await api.shoppingList.getSummary();
      setSummary(data);
      if (Array.isArray(data.items) && data.items.length > 0) {
        const nextCat = await syncCatalogFromItems(data.items);
        setCatalog(nextCat);
      }
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Erro ao carregar',
        message: sanitizeErrorMessage(
          err,
          'Não foi possível carregar a lista de compras.',
          'lista'
        ),
        variant: 'angry',
      });
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (isGuest) {
        setLoading(false);
        return;
      }
      fetchShoppingList();
    }, [isGuest])
  );

  const handleToggleCheck = async (item: ShoppingItem) => {
    try {
      const nextChecked = !item.checked;
      // Atualização otimista
      if (summary) {
        const updatedItems = summary.items.map((i) => (i.id === item.id ? { ...i, checked: nextChecked } : i));
        const checkedCount = updatedItems.filter((i) => i.checked).length;
        setSummary({
          ...summary,
          items: updatedItems,
          checkedItems: checkedCount,
          pendingItems: updatedItems.length - checkedCount,
        });
      }
      await api.shoppingList.toggleCheck(item.id, nextChecked);
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Opa! Algo deu errado',
        message: sanitizeErrorMessage(err, 'Falha ao atualizar o item da lista.', 'lista'),
        variant: 'angry',
      });
      fetchShoppingList();
    }
  };

  const suggestions = useMemo(
    () => getItemSuggestions(newItemName, catalog, summary?.items || [], 6),
    [newItemName, catalog, summary?.items]
  );

  const recentSavedItems = useMemo(() => getRecentSavedItems(catalog, 8), [catalog]);

  const handleNameChange = (text: string) => {
    setNewItemName(text);
    setShowSuggestions(true);
    if (!categoryManual && text.trim()) {
      setSelectedCategory(autoCategorizeIngredient(text));
    }
  };

  const submitShoppingItem = async (
    rawName: string,
    rawQty: string,
    chosenCategory?: ShoppingCategory
  ) => {
    const trimmedName = rawName.trim();
    if (!trimmedName) return;

    const trimmedQty = rawQty.trim() || '1 un';
    const targetKey = normalizeIngredientKey(trimmedName);
    const existingItem = summary?.items.find((item) =>
      targetKey
        ? normalizeIngredientKey(item.name) === targetKey
        : item.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    const resolvedCategory =
      chosenCategory ||
      (categoryManual ? selectedCategory : autoCategorizeIngredient(trimmedName));

    setShowSuggestions(false);

    try {
      setIsAdding(true);

      if (existingItem) {
        const nextQty = existingItem.checked
          ? trimmedQty
          : sumOrCombineQuantities(existingItem.quantity, trimmedQty);

        await api.shoppingList.addItem({
          name: trimmedName,
          quantity: trimmedQty,
          category: existingItem.category || resolvedCategory,
        });

        setMergeNotice({
          message: existingItem.checked
            ? `"${existingItem.name}" reativado com ${nextQty}.`
            : `"${existingItem.name}" já estava na lista — somado para ${nextQty}!`,
          previousItem: existingItem,
        });

        const nextCat = await recordSavedItem({
          name: existingItem.name,
          quantity: trimmedQty,
          category: existingItem.category || resolvedCategory,
        });
        setCatalog(nextCat);
      } else {
        await api.shoppingList.addItem({
          name: trimmedName,
          quantity: trimmedQty,
          category: resolvedCategory,
        });

        const nextCat = await recordSavedItem({
          name: trimmedName,
          quantity: trimmedQty,
          category: resolvedCategory,
        });
        setCatalog(nextCat);
      }

      setNewItemName('');
      setNewItemQty('');
      setCategoryManual(false);
      await fetchShoppingList();
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Erro ao adicionar',
        message: sanitizeErrorMessage(
          err,
          'Não foi possível adicionar o item à lista.',
          'lista'
        ),
        variant: 'angry',
      });
    } finally {
      setIsAdding(false);
    }
  };

  const handleAddItem = async () => {
    await submitShoppingItem(newItemName, newItemQty, selectedCategory);
  };

  const handleSelectSuggestion = (suggestion: ItemSuggestion) => {
    setNewItemName(suggestion.name);
    if (!newItemQty.trim()) {
      setNewItemQty(suggestion.lastQuantity || '1 un');
    }
    setSelectedCategory(suggestion.category);
    setCategoryManual(true);
    setShowSuggestions(false);
  };

  const handleUndoMerge = async () => {
    if (!mergeNotice?.previousItem) {
      setMergeNotice(null);
      return;
    }
    const prev = mergeNotice.previousItem;
    setMergeNotice(null);
    try {
      await api.shoppingList.updateItem(prev.id, {
        quantity: prev.quantity,
        checked: prev.checked,
        category: prev.category,
      });
      await fetchShoppingList();
    } catch {
      // ignore rollback error
    }
  };

  const startEditingItem = (item: ShoppingItem) => {
    setEditingItemId(item.id);
    setEditItemName(item.name);
    setEditItemQty(item.quantity);
  };

  const cancelEditingItem = () => {
    setEditingItemId(null);
    setEditItemName('');
    setEditItemQty('');
  };

  const handleSaveEditItem = async (item: ShoppingItem) => {
    const nextName = editItemName.trim();
    const nextQty = editItemQty.trim();
    if (!nextName || !nextQty) return;

    const nextKey = normalizeIngredientKey(nextName);
    const collidingItem = summary?.items.find((other) => {
      if (other.id === item.id) return false;
      if (nextKey) return normalizeIngredientKey(other.name) === nextKey;
      return other.name.trim().toLowerCase() === nextName.toLowerCase();
    });

    try {
      setIsSavingEdit(true);
      setEditingItemId(null);

      if (collidingItem) {
        const mergedQty = collidingItem.checked
          ? nextQty
          : sumOrCombineQuantities(collidingItem.quantity, nextQty);
        setMergeNotice({
          message: `"${collidingItem.name}" já estava na lista — quantidades somadas para ${mergedQty}!`,
        });
      }

      const saved = await api.shoppingList.updateItem(item.id, {
        name: nextName,
        quantity: nextQty,
      });

      const nextCat = await recordSavedItem({
        name: saved.name || nextName,
        quantity: nextQty,
        category: saved.category || item.category,
      });
      setCatalog(nextCat);
      await fetchShoppingList();
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Erro ao atualizar',
        message: sanitizeErrorMessage(
          err,
          'Não foi possível salvar a edição do item.',
          'lista'
        ),
        variant: 'angry',
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      await api.shoppingList.deleteItem(id);
      await fetchShoppingList();
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Erro ao excluir',
        message: sanitizeErrorMessage(
          err,
          'Não foi possível excluir o item da lista.',
          'lista'
        ),
        variant: 'angry',
      });
    }
  };

  const handleClearChecked = () => {
    if (!summary || summary.checkedItems === 0) return;

    setAlertConfig({
      visible: true,
      title: 'Limpar Itens Concluídos',
      message: `Deseja realmente remover os ${summary.checkedItems} itens marcados como comprados da sua lista?`,
      variant: 'confused',
      buttonText: 'Sim, Limpar',
      secondaryButtonText: 'Cancelar',
      onSecondaryPress: closeAlert,
      onConfirm: async () => {
        closeAlert();
        try {
          const res = await api.shoppingList.clearChecked();
          setAlertConfig({
            visible: true,
            title: 'Lista Atualizada!',
            message: `${res.deletedCount} itens concluídos foram removidos da sua lista.`,
            variant: 'success',
            buttonText: 'Entendi!',
          });
          await fetchShoppingList();
        } catch (err: any) {
          setAlertConfig({
            visible: true,
            title: 'Erro ao limpar',
            message: sanitizeErrorMessage(
              err,
              'Falha ao limpar itens concluídos.',
              'lista'
            ),
            variant: 'angry',
            buttonText: 'Entendi!',
          });
        }
      },
    });
  };

  const progress = summary && summary.totalItems > 0 ? (summary.checkedItems / summary.totalItems) * 100 : 0;

  // Agrupa os itens da lista atual pelas categorias
  const groupedCategories = (Object.keys(CATEGORY_META) as ShoppingCategory[])
    .map((cat) => ({
      category: cat,
      meta: CATEGORY_META[cat],
      items: summary ? summary.items.filter((i) => i.category === cat) : [],
    }))
    .filter((g) => g.items.length > 0);

  if (isGuest) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: a11yColors.background }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
          ]}
        >
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <ShoppingCartIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]}>
                Lista de Compras
              </Text>
              <Text style={[styles.headerSubtitle, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
                Modo Visitante (Sem Conta)
              </Text>
            </View>
          </View>
        </View>

        <GuestLockView
          icon={<ShoppingCartIcon size={38} color="#EA580C" />}
          badgeText="RECURSO EXCLUSIVO"
          title="Lista de Compras Tempera"
          subtitle="Despensa Organizada & Sem Faltas"
          description="A lista de compras é integrada diretamente com seu cardápio semanal e receitas favoritas para facilitar sua ida ao supermercado."
          benefits={[
            {
              title: 'Exportação com 1 Toque',
              description: 'Envie ingredientes do cardápio semanal ou das receitas diretamente para a sua lista.',
            },
            {
              title: 'Organização por Corredores',
              description: 'Itens categorizados automaticamente por seções (hortifrúti, carnes, laticínios) para poupar seu tempo.',
            },
            {
              title: 'Sincronização em Tempo Real',
              description: 'Acesse e risque os itens pelo celular no supermercado com segurança na nuvem.',
            },
          ]}
          primaryButtonText="Criar Conta Gratuita"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView testID="shopping-list-screen" style={[styles.container, { backgroundColor: a11yColors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <ShoppingCartIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]}>
              Lista de Compras
            </Text>
            <Text style={[styles.headerSubtitle, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
              Organizada por corredores de mercado
            </Text>
          </View>
        </View>

        <TouchableOpacity
          testID="shopping-refresh-button"
          style={[
            styles.refreshButton,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
          ]}
          onPress={fetchShoppingList}
          activeOpacity={0.7}
        >
          <RefreshIcon size={16} color={a11yColors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Barra de Progresso e Métricas */}
        {summary && summary.totalItems > 0 && (
          <View
            style={[
              styles.progressCard,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={styles.progressHeader}>
              <Text style={[styles.progressTitle, { color: a11yColors.textPrimary }]}>Progresso no Mercado</Text>
              <Text style={[styles.progressCount, { color: a11yColors.textSecondary }]}>
                {summary.checkedItems} de {summary.totalItems} itens ({Math.round(progress)}%)
              </Text>
            </View>

            <View
              style={[
                styles.progressBarTrack,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              ]}
            >
              <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>

            {summary.checkedItems > 0 && (
              <TouchableOpacity
                testID="shopping-clear-checked"
                style={[
                  styles.clearCheckedButton,
                  highContrastMode && { backgroundColor: '#2A1215', borderColor: '#F87171' },
                ]}
                onPress={handleClearChecked}
                activeOpacity={0.8}
              >
                <TrashIcon size={14} color={highContrastMode ? '#FECACA' : '#EF4444'} />
                <Text style={[styles.clearCheckedText, highContrastMode && { color: '#FECACA' }]}>
                  Limpar itens concluídos ({summary.checkedItems})
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Toast de Soma Automática */}
        {mergeNotice && (
          <View
            style={[
              styles.mergeToast,
              highContrastMode && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
            ]}
          >
            <Text style={[styles.mergeToastText, highContrastMode && { color: '#BBF7D0' }]}>
              {mergeNotice.message}
            </Text>
            <View style={styles.mergeToastActions}>
              {mergeNotice.previousItem && (
                <TouchableOpacity onPress={handleUndoMerge} style={styles.undoButton} activeOpacity={0.8}>
                  <Text style={styles.undoButtonText}>Desfazer</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setMergeNotice(null)} hitSlop={8}>
                <Text style={[styles.toastCloseText, highContrastMode && { color: '#BBF7D0' }]}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Input de Adição Rápida + Sugestões Locais */}
        <View
          style={[
            styles.addCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text style={[styles.addCardTitle, { color: a11yColors.textPrimary }]}>Adicionar Novo Item</Text>
          <View style={styles.addRow}>
            <TextInput
              testID="shopping-add-name"
              style={[
                styles.nameInput,
                highContrastMode && { backgroundColor: a11yColors.background, borderColor: a11yColors.border, color: a11yColors.textPrimary },
              ]}
              placeholder="Ex: Tomate, Leite sem lactose, Ovos..."
              placeholderTextColor="#9CA3AF"
              value={newItemName}
              onFocus={() => setShowSuggestions(true)}
              onChangeText={handleNameChange}
              onSubmitEditing={handleAddItem}
              returnKeyType="done"
            />
            <TextInput
              testID="shopping-add-qty"
              style={[
                styles.qtyInput,
                highContrastMode && { backgroundColor: a11yColors.background, borderColor: a11yColors.border, color: a11yColors.textPrimary },
              ]}
              placeholder="Qtd (ex: 2 un)"
              placeholderTextColor="#9CA3AF"
              value={newItemQty}
              onChangeText={setNewItemQty}
              onSubmitEditing={handleAddItem}
              returnKeyType="done"
            />
            <TouchableOpacity
              testID="shopping-add-submit"
              style={[styles.addButton, isAdding && styles.buttonDisabled]}
              onPress={handleAddItem}
              disabled={isAdding}
              activeOpacity={0.8}
            >
              {isAdding ? <ActivityIndicator size="small" color="#0C0A09" /> : <PlusIcon size={18} color="#0C0A09" />}
            </TouchableOpacity>
          </View>

          {/* Corredor / Categoria detectado automaticamente */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryChipsRow}
            keyboardShouldPersistTaps="handled"
          >
            {(Object.keys(CATEGORY_SHORT_LABELS) as ShoppingCategory[]).map((catKey) => {
              const active = selectedCategory === catKey;
              return (
                <TouchableOpacity
                  key={catKey}
                  style={[
                    styles.catChip,
                    highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                    active && styles.catChipActive,
                    highContrastMode && active && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                  ]}
                  onPress={() => {
                    setCategoryManual(true);
                    setSelectedCategory(catKey);
                  }}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      highContrastMode && { color: a11yColors.textPrimary },
                      active && styles.catChipTextActive,
                      highContrastMode && active && { color: '#09090B' },
                    ]}
                  >
                    {CATEGORY_SHORT_LABELS[catKey]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Dropdown de Sugestões enquanto digita */}
          {showSuggestions && newItemName.trim().length > 0 && suggestions.length > 0 && (
            <View
              style={[
                styles.suggestionsBox,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              ]}
            >
              <View style={styles.suggestionsHeader}>
                <Text style={[styles.suggestionsHeaderText, { color: a11yColors.textSecondary }]}>
                  Sugestões ao digitar
                </Text>
                <Text style={[styles.suggestionsHeaderCount, { color: a11yColors.textSecondary }]}>
                  {suggestions.length}
                </Text>
              </View>
              {suggestions.map((suggestion) => (
                <View key={suggestion.key} style={styles.suggestionRow}>
                  <TouchableOpacity
                    style={styles.suggestionInfoTouch}
                    onPress={() => handleSelectSuggestion(suggestion)}
                    activeOpacity={0.75}
                  >
                    <View style={styles.suggestionTitleRow}>
                      <Text style={[styles.suggestionName, { color: a11yColors.textPrimary }]}>
                        {suggestion.name}
                      </Text>
                      <View
                        style={[
                          styles.suggestionQtyBadge,
                          highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                        ]}
                      >
                        <Text style={[styles.suggestionQtyText, { color: a11yColors.textPrimary }]}>
                          {suggestion.lastQuantity}
                        </Text>
                      </View>
                      {suggestion.source === 'user' && (
                        <View style={styles.savedBadge}>
                          <Text style={styles.savedBadgeText}>Salvo ({suggestion.usageCount}x)</Text>
                        </View>
                      )}
                    </View>
                    {suggestion.inCurrentList && (
                      <Text style={[styles.inListHintText, highContrastMode && { color: '#FFA94D' }]}>
                        {suggestion.inCurrentList.checked
                          ? 'Já comprado · tocar para reativar'
                          : `Na lista (${suggestion.inCurrentList.quantity}) · vai somar`}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.suggestionActions}>
                    <TouchableOpacity
                      style={styles.quickAddBadge}
                      onPress={() =>
                        submitShoppingItem(
                          suggestion.name,
                          newItemQty.trim() || suggestion.lastQuantity || '1 un',
                          suggestion.category
                        )
                      }
                      activeOpacity={0.8}
                    >
                      <Text style={styles.quickAddBadgeText}>
                        {suggestion.inCurrentList && !suggestion.inCurrentList.checked ? '+ Somar' : '+ Add'}
                      </Text>
                    </TouchableOpacity>
                    {suggestion.source === 'user' && (
                      <TouchableOpacity
                        onPress={() => removeSavedItem(suggestion.key).then(setCatalog)}
                        hitSlop={6}
                        style={styles.removeSavedBtn}
                      >
                        <Text style={[styles.removeSavedText, { color: a11yColors.textSecondary }]}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Chips rápidos de itens salvos no celular */}
          {recentSavedItems.length > 0 && (
            <View style={styles.savedSection}>
              <Text style={[styles.savedSectionLabel, { color: a11yColors.textSecondary }]}>
                Salvos no aparelho (toque para somar):
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.savedChipsRow}
                keyboardShouldPersistTaps="handled"
              >
                {recentSavedItems.map((saved) => {
                  const inList = (summary?.items || []).find(
                    (it) => normalizeIngredientKey(it.name) === saved.key
                  );
                  return (
                    <TouchableOpacity
                      key={saved.key}
                      style={[
                        styles.savedQuickChip,
                        highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                        inList && !inList.checked && styles.savedQuickChipInList,
                        highContrastMode && inList && !inList.checked && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                      ]}
                      onPress={() =>
                        submitShoppingItem(
                          saved.name,
                          saved.lastQuantity || '1 un',
                          saved.category
                        )
                      }
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.savedQuickChipText,
                          highContrastMode && { color: inList && !inList.checked ? '#09090B' : a11yColors.textPrimary },
                        ]}
                      >
                        {inList && !inList.checked
                          ? `+ ${saved.name} (${inList.quantity})`
                          : `+ ${saved.name}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: a11yColors.textSecondary }]}>Carregando itens da lista...</Text>
          </View>
        ) : summary && summary.totalItems === 0 ? (
          <View
            style={[
              styles.emptyContainer,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={styles.emptyIconCircle}>
              <ShoppingCartIcon size={32} color="#0C0A09" />
            </View>
            <Text style={[styles.emptyTitle, { color: a11yColors.textPrimary }]}>Sua lista está vazia!</Text>
            <Text style={[styles.emptyDesc, { color: a11yColors.textSecondary }]}>
              Adicione itens manualmente acima ou use a exportação direta do Planejador Semanal.
            </Text>
          </View>
        ) : (
          <View style={styles.categoriesContainer}>
            {groupedCategories.map(({ category, meta, items }) => (
              <View
                key={category}
                style={[
                  styles.categorySection,
                  { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                ]}
              >
                <View
                  style={[
                    styles.categoryHeader,
                    { backgroundColor: highContrastMode ? meta.darkBg : meta.color },
                    highContrastMode && { borderBottomColor: a11yColors.border },
                  ]}
                >
                  <Text style={[styles.categoryTitle, { color: a11yColors.textPrimary }]}>{meta.label}</Text>
                  <View
                    style={[
                      styles.categoryBadge,
                      highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                    ]}
                  >
                    <Text style={[styles.categoryBadgeText, { color: a11yColors.textPrimary }]}>{items.length}</Text>
                  </View>
                </View>

                <View style={styles.itemsList}>
                  {items.map((item) => {
                    const isEditing = editingItemId === item.id;

                    if (isEditing) {
                      return (
                        <View
                          key={item.id}
                          style={[
                            styles.editItemCard,
                            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                          ]}
                        >
                          <View style={styles.editInputsRow}>
                            <TextInput
                              style={[
                                styles.editInput,
                                { flex: 2 },
                                highContrastMode && { backgroundColor: a11yColors.background, borderColor: a11yColors.border, color: a11yColors.textPrimary },
                              ]}
                              value={editItemName}
                              onChangeText={setEditItemName}
                              placeholder="Nome do item"
                              placeholderTextColor="#9CA3AF"
                              autoFocus
                              returnKeyType="done"
                              onSubmitEditing={() => handleSaveEditItem(item)}
                            />
                            <TextInput
                              style={[
                                styles.editInput,
                                { flex: 1 },
                                highContrastMode && { backgroundColor: a11yColors.background, borderColor: a11yColors.border, color: a11yColors.textPrimary },
                              ]}
                              value={editItemQty}
                              onChangeText={setEditItemQty}
                              placeholder="Qtd"
                              placeholderTextColor="#9CA3AF"
                              returnKeyType="done"
                              onSubmitEditing={() => handleSaveEditItem(item)}
                            />
                          </View>
                          <View style={styles.editActionsRow}>
                            <TouchableOpacity
                              style={[
                                styles.cancelEditBtn,
                                highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                              ]}
                              onPress={cancelEditingItem}
                              activeOpacity={0.8}
                            >
                              <Text style={[styles.cancelEditText, { color: a11yColors.textPrimary }]}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[
                                styles.saveEditBtn,
                                highContrastMode && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                                (isSavingEdit || !editItemName.trim() || !editItemQty.trim()) &&
                                  styles.buttonDisabled,
                              ]}
                              disabled={isSavingEdit || !editItemName.trim() || !editItemQty.trim()}
                              onPress={() => handleSaveEditItem(item)}
                              activeOpacity={0.8}
                            >
                              <CheckIcon size={13} color={highContrastMode ? '#BBF7D0' : '#15803D'} />
                              <Text style={[styles.saveEditText, highContrastMode && { color: '#BBF7D0' }]}>
                                Salvar
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    }

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.itemCard,
                          highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                          item.checked && styles.itemCardChecked,
                          highContrastMode && item.checked && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                        ]}
                      >
                        <TouchableOpacity
                          testID={`shopping-item-check-${item.id}`}
                          style={styles.itemCheckTouch}
                          onPress={() => handleToggleCheck(item)}
                          activeOpacity={0.7}
                        >
                          <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                            {item.checked && <CheckIcon size={14} color="#0C0A09" />}
                          </View>
                          <View style={styles.itemTextContainer}>
                            <Text
                              style={[
                                styles.itemName,
                                { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
                                item.checked && styles.itemNameChecked,
                                highContrastMode && item.checked && { color: a11yColors.textSecondary },
                              ]}
                              numberOfLines={2}
                            >
                              {item.name}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                          testID={`shopping-item-qty-${item.id}`}
                          onPress={() => startEditingItem(item)}
                          activeOpacity={0.7}
                          style={[
                            styles.itemQtyPill,
                            highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                          ]}
                        >
                          <Text style={[styles.itemQuantity, { color: a11yColors.textPrimary }]} numberOfLines={1}>
                            {item.quantity}
                          </Text>
                        </TouchableOpacity>

                        <View style={styles.itemRowActions}>
                          <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => startEditingItem(item)}
                            activeOpacity={0.7}
                          >
                            <EditIcon size={15} color={a11yColors.textSecondary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.deleteButton}
                            onPress={() => handleDeleteItem(item.id)}
                            activeOpacity={0.7}
                          >
                            <TrashIcon size={14} color={a11yColors.textSecondary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal de Alertas Gerais */}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        variant={alertConfig.variant}
        buttonText={alertConfig.buttonText || 'Entendido!'}
        secondaryButtonText={alertConfig.secondaryButtonText}
        onSecondaryPress={alertConfig.onSecondaryPress}
        onClose={() => {
          if (alertConfig.onConfirm) {
            alertConfig.onConfirm();
          } else {
            closeAlert();
          }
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
  refreshButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  progressCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F57820',
  },
  progressBarTrack: {
    height: 10,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#22C55E',
  },
  clearCheckedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 6,
    marginTop: 10,
  },
  clearCheckedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  addCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  addCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 8,
  },
  addRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nameInput: {
    flex: 2,
    minWidth: 180,
    height: 42,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 13,
    color: '#0C0A09',
    backgroundColor: '#FAFAF9',
  },
  qtyInput: {
    flex: 1,
    minWidth: 90,
    height: 42,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 13,
    color: '#0C0A09',
    backgroundColor: '#FAFAF9',
  },
  addButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#787878',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },
  categoriesContainer: {
    gap: 16,
  },
  categorySection: {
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
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    gap: 8,
  },
  categoryEmoji: {
    fontSize: 16,
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
    flex: 1,
  },
  categoryBadge: {
    backgroundColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  itemsList: {
    padding: 8,
    gap: 6,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
  },
  itemCardChecked: {
    backgroundColor: '#F9FAFB',
    opacity: 0.7,
  },
  itemCheckTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0C0A09',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#22C55E',
  },
  itemTextContainer: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0C0A09',
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: '#9CA3AF',
  },
  itemQuantity: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  deleteButton: {
    padding: 6,
  },
  mergeToast: {
    backgroundColor: '#DCFCE7',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mergeToastText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  mergeToastActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  undoButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoButtonText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  toastCloseText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4B5563',
    paddingHorizontal: 2,
  },
  categoryChipsRow: {
    gap: 6,
    paddingTop: 10,
  },
  catChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  catChipActive: {
    backgroundColor: '#0C0A09',
    borderColor: '#0C0A09',
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#57534E',
  },
  catChipTextActive: {
    color: '#FED74C',
  },
  suggestionsBox: {
    marginTop: 10,
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    backgroundColor: '#FFFDF9',
    overflow: 'hidden',
  },
  suggestionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FFF9F2',
    borderBottomWidth: 1,
    borderBottomColor: '#E7E5E4',
  },
  suggestionsHeaderText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    color: '#78716C',
  },
  suggestionsHeaderCount: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F57820',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  suggestionInfoTouch: {
    flex: 1,
  },
  suggestionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  suggestionName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  suggestionQtyBadge: {
    backgroundColor: '#F5F5F4',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  suggestionQtyText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#57534E',
  },
  savedBadge: {
    backgroundColor: '#FED74C',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  savedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  inListHintText: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  suggestionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickAddBadge: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  quickAddBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  removeSavedBtn: {
    padding: 4,
  },
  removeSavedText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#78716C',
  },
  savedSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  savedSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#78716C',
    marginBottom: 6,
  },
  savedChipsRow: {
    gap: 6,
  },
  savedQuickChip: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  savedQuickChipInList: {
    backgroundColor: '#FED74C',
  },
  savedQuickChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  itemQtyPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF9F2',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: 2,
  },
  itemRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  editButton: {
    padding: 6,
  },
  editItemCard: {
    backgroundColor: '#FFFDF9',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  editInputsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  editInput: {
    height: 38,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 13,
    fontWeight: '700',
    color: '#0C0A09',
    backgroundColor: '#FFFFFF',
  },
  editActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelEditBtn: {
    backgroundColor: '#F5F5F4',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cancelEditText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  saveEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  saveEditText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
});
