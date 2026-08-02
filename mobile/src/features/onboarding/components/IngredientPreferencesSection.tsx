import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../../constants/theme';
import { RestrictionChip } from './RestrictionChip';
import {
  LeafIcon,
  BowlIcon,
  WaveIcon,
  CheckIcon,
} from '../../../components/common/VectorIcons';

interface IngredientPreferencesSectionProps {
  selectedIngredients: string[];
  onToggleIngredient: (id: string) => void;
}

interface IngredientOption {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const INGREDIENT_OPTIONS: IngredientOption[] = [
  { id: 'frango', label: 'Frango & Aves', icon: <BowlIcon size={16} color={theme.colors.blackContour} /> },
  { id: 'carne', label: 'Carnes Vermelhas', icon: <WaveIcon size={16} color={theme.colors.blackContour} /> },
  { id: 'peixe', label: 'Peixes & Frutos do Mar', icon: <WaveIcon size={16} color={theme.colors.blackContour} /> },
  { id: 'vegetais', label: 'Legumes & Horta', icon: <LeafIcon size={16} color={theme.colors.blackContour} /> },
  { id: 'massas', label: 'Massas & Grãos', icon: <BowlIcon size={16} color={theme.colors.blackContour} /> },
  { id: 'queijos', label: 'Queijos & Laticínios', icon: <CheckIcon size={16} color={theme.colors.blackContour} /> },
];

export const IngredientPreferencesSection: React.FC<IngredientPreferencesSectionProps> = ({
  selectedIngredients,
  onToggleIngredient,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Ingredientes Queridinhos</Text>
      <Text style={styles.sectionSubtitle}>
        Selecione o que você mais gosta para dar prioridade nas sugestões
      </Text>

      <View style={styles.chipsWrapContainer}>
        {INGREDIENT_OPTIONS.map((item) => {
          const isSelected = selectedIngredients.includes(item.id);
          return (
            <RestrictionChip
              key={item.id}
              label={item.label}
              icon={item.icon}
              selected={isSelected}
              selectedColor={theme.colors.primary}
              onPress={() => onToggleIngredient(item.id)}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: theme.spacing.md,
    overflow: 'visible',
  },
  sectionLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionSubtitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  chipsWrapContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: '100%',
    overflow: 'visible',
  },
});

export default IngredientPreferencesSection;
