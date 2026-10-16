import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import {
  SparklesIcon,
  PlusIcon,
  CloseIcon,
  ClockIcon,
  ChefHatIcon,
  ArrowRightIcon,
  CheckIcon,
  FridgeIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { Recipe } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { AlertModal } from '../../../components/common/AlertModal';
import { formatDifficulty } from '../../../utils/formatters';

interface AiFridgeScreenProps {
  onNavigateToRecipe: (recipeId: string) => void;
}

const QUICK_INGREDIENTS = [
  'Ovos',
  'Tomate',
  'Peito de Frango',
  'Cenoura',
  'Arroz',
  'Batata',
  'Abobrinha',
  'Azeite',
  'Cebola',
  'Alho',
];

export const AiFridgeScreen: React.FC<AiFridgeScreenProps> = ({ onNavigateToRecipe }) => {
  const { isGuest } = useAuth();
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(['Ovos', 'Tomate']);
  const [customInput, setCustomInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<Recipe | null>(null);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'confused',
  });

  const toggleIngredient = (ing: string) => {
    if (selectedIngredients.includes(ing)) {
      setSelectedIngredients(selectedIngredients.filter((i) => i !== ing));
    } else {
      setSelectedIngredients([...selectedIngredients, ing]);
    }
  };

  const addCustomIngredient = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (!selectedIngredients.includes(trimmed)) {
      setSelectedIngredients([...selectedIngredients, trimmed]);
    }
    setCustomInput('');
  };

  const handleGenerate = async () => {
    if (selectedIngredients.length === 0) {
      setAlertConfig({
        visible: true,
        title: 'Geladeira Vazia?',
        message: 'Escolha pelo menos 1 ingrediente que você tem em mãos para o Chef Nano criar uma receita sob medida!',
        variant: 'confused',
      });
      return;
    }

    try {
      setIsGenerating(true);
      const recipe = await api.ai.generateFromFridge(selectedIngredients);
      setGeneratedRecipe(recipe);
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Nano ficou confuso...',
        message:
          'Não foi possível se conectar ao servidor Tempera no momento. Verifique sua conexão e tente novamente em instantes!',
        variant: 'confused',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <FridgeIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Geladeira Inteligente</Text>
              <Text style={styles.headerSubtitle}>Modo Visitante (Sem Conta)</Text>
            </View>
          </View>
        </View>

        <GuestLockView
          icon={<FridgeIcon size={38} color="#EA580C" />}
          badgeText="INTELIGÊNCIA ARTIFICIAL"
          title="Geladeira Inteligente Tempera"
          subtitle="Crie Pratos Incríveis & Evite Desperdício"
          description="Nossa IA analisa os ingredientes que você tem em casa e cria receitas sob medida para suas restrições e tempo disponível."
          benefits={[
            {
              title: 'Aproveitamento de Sobras e Despensa',
              description: 'Selecione os ingredientes disponíveis e descubra combinações deliciosas sem jogar comida fora.',
            },
            {
              title: 'Filtro Automático de Alérgenos',
              description: 'Pratos adaptados para celíacos, intolerantes a lactose e aversões de textura.',
            },
            {
              title: 'Cozinhe Rápido no Seu Tempo',
              description: 'Sugestões inteligentes que cabem na sua rotina com modo assistivo passo a passo.',
            },
          ]}
          primaryButtonText="Cadastre-se para Usar a IA"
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
            <SparklesIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Geladeira Inteligente</Text>
            <Text style={styles.headerSubtitle}>Crie pratos incríveis sem desperdício</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Banner do Nano */}
        <View style={styles.nanoCard}>
          <Text style={styles.nanoTitle}>O que você tem em mãos hoje?</Text>
          <Text style={styles.nanoDesc}>
            Selecione ou digite os itens da sua bancada. O Nano criará uma receita personalizada sem glúten ou alérgenos!
          </Text>
        </View>

        {/* Input Customizado */}
        <View style={styles.inputCard}>
          <Text style={styles.cardLabel}>Adicionar Ingrediente:</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Ex: Mandioquinha, Salmão, Espinafre..."
              placeholderTextColor="#9CA3AF"
              value={customInput}
              onChangeText={setCustomInput}
              onSubmitEditing={addCustomIngredient}
            />
            <TouchableOpacity style={styles.addBtn} onPress={addCustomIngredient} activeOpacity={0.8}>
              <PlusIcon size={18} color="#0C0A09" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Chips de Ingredientes Selecionados */}
        <View style={styles.selectedSection}>
          <Text style={styles.cardLabel}>
            Itens na Geladeira ({selectedIngredients.length}):
          </Text>
          {selectedIngredients.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum ingrediente selecionado ainda.</Text>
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
        <View style={styles.suggestionsCard}>
          <Text style={styles.cardLabel}>Sugestões Rápidas da Cozinha:</Text>
          <View style={styles.chipsWrap}>
            {QUICK_INGREDIENTS.map((ing) => {
              const isSelected = selectedIngredients.includes(ing);
              return (
                <TouchableOpacity
                  key={ing}
                  style={[styles.quickChip, isSelected && styles.quickChipSelected]}
                  onPress={() => toggleIngredient(ing)}
                  activeOpacity={0.7}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {isSelected ? (
                      <CheckIcon size={11} color="#0C0A09" />
                    ) : (
                      <Text style={styles.quickChipText}>+</Text>
                    )}
                    <Text style={[styles.quickChipText, isSelected && styles.quickChipTextSelected]}>
                      {ing}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Botão Gerador de IA */}
        <TouchableOpacity
          style={[styles.generateBtn, isGenerating && styles.buttonDisabled]}
          onPress={handleGenerate}
          disabled={isGenerating}
          activeOpacity={0.85}
        >
          {isGenerating ? (
            <View style={styles.generatingRow}>
              <ActivityIndicator size="small" color="#0C0A09" />
              <Text style={styles.generateBtnText}>Nano está criando a receita...</Text>
            </View>
          ) : (
            <>
              <SparklesIcon size={20} color="#0C0A09" />
              <Text style={styles.generateBtnText}>Gerar Receita com IA</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Pré-visualização da Receita Gerada */}
        {generatedRecipe && (
          <View style={styles.recipeResultCard}>
            <View style={styles.resultBadge}>
              <SparklesIcon size={14} color="#0C0A09" />
              <Text style={styles.resultBadgeText}>RECEITA CRIADA COM SUCESSO</Text>
            </View>

            <Text style={styles.resultTitle}>{generatedRecipe.title}</Text>
            <Text style={styles.resultDesc}>{generatedRecipe.description}</Text>

            <View style={styles.resultMetaRow}>
              <View style={styles.metaItem}>
                <ClockIcon size={12} color="#787878" />
                <Text style={styles.metaItemText}>{generatedRecipe.estimatedTimeMinutes} min</Text>
              </View>
              <View style={styles.metaItem}>
                <ChefHatIcon size={12} color="#787878" />
                <Text style={styles.metaItemText}>{formatDifficulty(generatedRecipe.difficultyLevel)}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.openRecipeBtn}
              onPress={() => onNavigateToRecipe(generatedRecipe.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.openRecipeBtnText}>Ver Passo a Passo Completo</Text>
              <ArrowRightIcon size={14} color="#0C0A09" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        variant={alertConfig.variant}
        buttonText="Entendido!"
        onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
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
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  nanoCard: {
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
  nanoTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 4,
  },
  nanoDesc: {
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
  generateBtn: {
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
  generateBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  generatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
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
    gap: 8,
    marginTop: 8,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    gap: 4,
  },
  resultBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  resultTitle: {
    fontSize: 18,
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
    marginVertical: 4,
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
    marginTop: 6,
  },
  openRecipeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
});
