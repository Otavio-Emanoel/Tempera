import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import {
  ShoppingCartIcon,
  PlusIcon,
  CheckIcon,
  TrashIcon,
  RefreshIcon,
  SparklesIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { ShoppingListSummary, ShoppingItem, ShoppingCategory } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestLockView } from '../../../components/common/GuestLockView';

const CATEGORY_META: Record<ShoppingCategory, { label: string; color: string }> = {
  produce: { label: 'Hortifrúti', color: '#DCFCE7' },
  butchery: { label: 'Carnes & Aves', color: '#FEE2E2' },
  dairy: { label: 'Laticínios', color: '#FEF3C7' },
  pantry: { label: 'Mercearia & Grãos', color: '#E0E7FF' },
  spices: { label: 'Temperos & Ervas', color: '#FFEDD5' },
  bakery: { label: 'Padaria & Massas', color: '#FCE7F3' },
  other: { label: 'Outros Itens', color: '#F3F4F6' },
};

export const ShoppingListScreen: React.FC = () => {
  const { isGuest } = useAuth();
  const [summary, setSummary] = useState<ShoppingListSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const fetchShoppingList = async () => {
    try {
      setLoading(true);
      const data = await api.shoppingList.getSummary();
      setSummary(data);
    } catch (err: any) {
      Alert.alert('Erro ao carregar', err?.message || 'Não foi possível carregar a lista de compras.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isGuest) {
      setLoading(false);
      return;
    }
    fetchShoppingList();
  }, [isGuest]);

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
      Alert.alert('Erro', err?.message || 'Falha ao atualizar o item.');
      fetchShoppingList();
    }
  };

  const handleAddItem = async () => {
    if (!newItemName.trim()) return;

    try {
      setIsAdding(true);
      await api.shoppingList.addItem({
        name: newItemName.trim(),
        quantity: newItemQty.trim() || '1 un',
        category: 'pantry',
      });
      setNewItemName('');
      setNewItemQty('');
      await fetchShoppingList();
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível adicionar o item.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      await api.shoppingList.deleteItem(id);
      await fetchShoppingList();
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível excluir o item.');
    }
  };

  const handleClearChecked = async () => {
    try {
      const res = await api.shoppingList.clearChecked();
      Alert.alert('Limpeza Concluída', `${res.deletedCount} itens concluídos foram removidos da lista.`);
      await fetchShoppingList();
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Falha ao limpar itens concluídos.');
    }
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
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <ShoppingCartIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Lista de Compras</Text>
              <Text style={styles.headerSubtitle}>Modo Visitante (Sem Conta)</Text>
            </View>
          </View>
        </View>

        <GuestLockView
          icon={<ShoppingCartIcon size={38} color="#EA580C" />}
          badgeText="RECURSO EXCLUSIVO"
          title="Lista de Compras Inteligente"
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
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <ShoppingCartIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Lista de Compras</Text>
            <Text style={styles.headerSubtitle}>Organizada por corredores de mercado</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.refreshButton} onPress={fetchShoppingList} activeOpacity={0.7}>
          <RefreshIcon size={16} color="#0C0A09" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Barra de Progresso e Métricas */}
        {summary && summary.totalItems > 0 && (
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>Progresso no Mercado</Text>
              <Text style={styles.progressCount}>
                {summary.checkedItems} de {summary.totalItems} itens ({Math.round(progress)}%)
              </Text>
            </View>

            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>

            {summary.checkedItems > 0 && (
              <TouchableOpacity style={styles.clearCheckedButton} onPress={handleClearChecked} activeOpacity={0.8}>
                <TrashIcon size={14} color="#EF4444" />
                <Text style={styles.clearCheckedText}>Limpar itens concluídos ({summary.checkedItems})</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Input de Adição Rápida */}
        <View style={styles.addCard}>
          <Text style={styles.addCardTitle}>Adicionar Novo Item</Text>
          <View style={styles.addRow}>
            <TextInput
              style={styles.nameInput}
              placeholder="Ex: Leite sem lactose, Ovos..."
              placeholderTextColor="#9CA3AF"
              value={newItemName}
              onChangeText={setNewItemName}
            />
            <TextInput
              style={styles.qtyInput}
              placeholder="Qtd (ex: 2 un)"
              placeholderTextColor="#9CA3AF"
              value={newItemQty}
              onChangeText={setNewItemQty}
            />
            <TouchableOpacity
              style={[styles.addButton, isAdding && styles.buttonDisabled]}
              onPress={handleAddItem}
              disabled={isAdding}
              activeOpacity={0.8}
            >
              {isAdding ? <ActivityIndicator size="small" color="#0C0A09" /> : <PlusIcon size={18} color="#0C0A09" />}
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Carregando itens da lista...</Text>
          </View>
        ) : summary && summary.totalItems === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <ShoppingCartIcon size={32} color="#0C0A09" />
            </View>
            <Text style={styles.emptyTitle}>Sua lista está vazia!</Text>
            <Text style={styles.emptyDesc}>
              Adicione itens manualmente acima ou use a exportação inteligente do Planejador Semanal.
            </Text>
          </View>
        ) : (
          <View style={styles.categoriesContainer}>
            {groupedCategories.map(({ category, meta, items }) => (
              <View key={category} style={styles.categorySection}>
                <View style={[styles.categoryHeader, { backgroundColor: meta.color }]}>
                  <Text style={styles.categoryTitle}>{meta.label}</Text>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>{items.length}</Text>
                  </View>
                </View>

                <View style={styles.itemsList}>
                  {items.map((item) => (
                    <View key={item.id} style={[styles.itemCard, item.checked && styles.itemCardChecked]}>
                      <TouchableOpacity
                        style={styles.itemCheckTouch}
                        onPress={() => handleToggleCheck(item)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                          {item.checked && <CheckIcon size={14} color="#0C0A09" />}
                        </View>
                        <View style={styles.itemTextContainer}>
                          <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                            {item.name}
                          </Text>
                          <Text style={styles.itemQuantity}>{item.quantity}</Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteItem(item.id)}
                        activeOpacity={0.7}
                      >
                        <TrashIcon size={14} color="#9CA3AF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            ))}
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
    gap: 8,
  },
  nameInput: {
    flex: 2,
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
});
