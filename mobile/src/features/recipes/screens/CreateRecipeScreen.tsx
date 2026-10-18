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
  CloseIcon,
  PlusIcon,
  TrashIcon,
  ChefHatIcon,
  CheckIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { DifficultyLevel } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';
import { GuestLockView } from '../../../components/common/GuestLockView';

interface CreateRecipeScreenProps {
  navigation: any;
}

export const CreateRecipeScreen: React.FC<CreateRecipeScreenProps> = ({ navigation }) => {
  const { isGuest } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeMin, setTimeMin] = useState('25');
  const [servings, setServings] = useState('2');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('BEGINNER');

  // Ingredientes
  const [ingredients, setIngredients] = useState<{ name: string; quantity: string }[]>([
    { name: '', quantity: '' },
  ]);

  // Passos
  const [steps, setSteps] = useState<string[]>(['']);

  // Tags
  const [selectedTags, setSelectedTags] = useState<string[]>(['Sem Glúten']);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableTags = ['Sem Glúten', 'Zero Lactose', 'Textura Macia', 'Low Carb', 'Rápida', 'Proteico'];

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
    setSteps([...steps, '']);
  };

  const updateStep = (index: number, text: string) => {
    const next = [...steps];
    next[index] = text;
    setSteps(next);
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

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Atenção', 'Informe o título da sua receita.');
      return;
    }

    const validIngredients = ingredients.filter((i) => i.name.trim().length > 0);
    const validSteps = steps.filter((s) => s.trim().length > 0);

    if (validIngredients.length === 0) {
      Alert.alert('Atenção', 'Adicione pelo menos um ingrediente.');
      return;
    }

    if (validSteps.length === 0) {
      Alert.alert('Atenção', 'Adicione pelo menos um passo de preparo.');
      return;
    }

    const parsedTime = parseInt(timeMin, 10);
    const parsedServings = parseInt(servings, 10);

    if (isNaN(parsedTime) || parsedTime <= 0) {
      Alert.alert('Atenção', 'Informe um tempo de preparo válido em minutos (maior que zero).');
      return;
    }

    if (isNaN(parsedServings) || parsedServings <= 0) {
      Alert.alert('Atenção', 'Informe um número de porções válido (maior que zero).');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.recipes.create({
        title: title.trim(),
        description: description.trim() || 'Receita compartilhada pela comunidade Tempera.',
        difficultyLevel: difficulty,
        estimatedTimeMinutes: parsedTime,
        servings: parsedServings,
        tags: selectedTags,
        ingredients: validIngredients,
        steps: validSteps.map((inst, idx) => ({ order: idx + 1, instruction: inst.trim() })),
      });

      Alert.alert('Receita Publicada!', 'Sua receita foi salva com sucesso no catálogo!', [
        { text: 'OK', onPress: () => handleBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Erro ao salvar', err?.message || 'Falha ao cadastrar a receita.');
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
          description="A criação e publicação de receitas é exclusiva para membros cadastrados para garantir a segurança alimentar e avaliação da comunidade."
          benefits={[
            {
              title: 'Publique para Toda a Comunidade',
              description: 'Compartilhe suas versões adaptadas sem glúten, sem lactose e seguras para milhares de cozinheiros.',
            },
            {
              title: 'Receba Avaliações & Dicas',
              description: 'Construa sua reputação culinária e receba feedback de outros cozinheiros.',
            },
            {
              title: 'Caderno de Receitas Digital',
              description: 'Mantenha todas as suas receitas autorais salvas e organizadas na nuvem para sempre.',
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
      {/* TopBar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
          <CloseIcon size={18} color="#0C0A09" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Criar Nova Receita</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Informações Básicas */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dados do Prato</Text>
          <TextInput
            style={styles.input}
            placeholder="Nome da receita (ex: Torta de Frango Sem Glúten)"
            placeholderTextColor="#9CA3AF"
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={[styles.input, { height: 64 }]}
            placeholder="Descrição ou história do prato..."
            placeholderTextColor="#9CA3AF"
            multiline
            value={description}
            onChangeText={setDescription}
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Tempo (min):</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={timeMin}
                onChangeText={setTimeMin}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Porções:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={servings}
                onChangeText={setServings}
              />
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
            {availableTags.map((tag) => {
              const isSelected = selectedTags.includes(tag);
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

        {/* Ingredientes */}
        <View style={styles.card}>
          <View style={styles.cardHeaderWithBtn}>
            <Text style={styles.cardTitle}>Ingredientes</Text>
            <TouchableOpacity style={styles.addMiniBtn} onPress={addIngredientRow} activeOpacity={0.7}>
              <PlusIcon size={14} color="#0C0A09" />
              <Text style={styles.addMiniBtnText}>Adicionar</Text>
            </TouchableOpacity>
          </View>

          {ingredients.map((ing, idx) => (
            <View key={idx} style={styles.builderRow}>
              <TextInput
                style={[styles.input, { flex: 2 }]}
                placeholder="Ingrediente (ex: Farinha de Arroz)"
                placeholderTextColor="#9CA3AF"
                value={ing.name}
                onChangeText={(v) => updateIngredient(idx, 'name', v)}
              />
              <TextInput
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
          ))}
        </View>

        {/* Passos do Modo de Preparo */}
        <View style={styles.card}>
          <View style={styles.cardHeaderWithBtn}>
            <Text style={styles.cardTitle}>Passos do Preparo</Text>
            <TouchableOpacity style={styles.addMiniBtn} onPress={addStepRow} activeOpacity={0.7}>
              <PlusIcon size={14} color="#0C0A09" />
              <Text style={styles.addMiniBtnText}>Adicionar</Text>
            </TouchableOpacity>
          </View>

          {steps.map((st, idx) => (
            <View key={idx} style={styles.stepBuilderRow}>
              <View style={styles.stepNumCircle}>
                <Text style={styles.stepNumText}>{idx + 1}</Text>
              </View>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder={`Instrução do passo ${idx + 1}...`}
                placeholderTextColor="#9CA3AF"
                value={st}
                onChangeText={(v) => updateStep(idx, v)}
              />
              {steps.length > 1 ? (
                <TouchableOpacity
                  style={styles.removeRowBtn}
                  onPress={() => removeStep(idx)}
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
          ))}
        </View>

        {/* Botão de Envio */}
        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#0C0A09" />
          ) : (
            <Text style={styles.submitBtnText}>Salvar e Publicar Receita</Text>
          )}
        </TouchableOpacity>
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
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    gap: 10,
    shadowColor: '#0C0A09',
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
    color: '#0C0A09',
  },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  addMiniBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  input: {
    backgroundColor: '#FAFAF9',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0C0A09',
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
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  tagChipSelected: {
    backgroundColor: '#FED74C',
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  tagChipTextSelected: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  builderRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  stepBuilderRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  stepNumCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  removeRowBtn: {
    padding: 6,
  },
  submitBtn: {
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: 6,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
