import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../../constants/theme';
import { RestrictionChip } from './RestrictionChip';
import {
  LeafIcon,
  FlameIcon,
  WaveIcon,
  WheatIcon,
  MilkIcon,
  UtensilsIcon,
} from '../../../components/common/VectorIcons';

interface IngredientPreferencesSectionProps {
  selectedIngredients: string[];
  onToggleIngredient: (id: string) => void;
  hideHeader?: boolean;
}

interface IngredientOption {
  id: string;
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}

const INGREDIENT_OPTIONS: IngredientOption[] = [
  { id: 'frango', label: 'Frango e Aves', renderIcon: (color) => <UtensilsIcon size={16} color={color} /> },
  { id: 'carne', label: 'Carnes Vermelhas', renderIcon: (color) => <FlameIcon size={16} color={color} /> },
  { id: 'peixe', label: 'Peixes e Frutos do Mar', renderIcon: (color) => <WaveIcon size={16} color={color} /> },
  { id: 'vegetais', label: 'Legumes e Horta', renderIcon: (color) => <LeafIcon size={16} color={color} /> },
  { id: 'massas', label: 'Massas e Grãos', renderIcon: (color) => <WheatIcon size={16} color={color} /> },
  { id: 'queijos', label: 'Queijos e Laticínios', renderIcon: (color) => <MilkIcon size={16} color={color} /> },
];

export const TOTAL_INGREDIENT_OPTIONS = INGREDIENT_OPTIONS.length;

export const IngredientPreferencesSection: React.FC<IngredientPreferencesSectionProps> = ({
  selectedIngredients,
  onToggleIngredient,
  hideHeader = false,
}) => {
  return (
    <View style={[styles.container, hideHeader && styles.containerCompact]}>
      {!hideHeader && (
        <>
          <Text style={styles.sectionLabel}>Ingredientes Favoritos</Text>
          <Text style={styles.sectionDescription}>
            Função: destaca receitas com esses ingredientes no início do seu feed e nas sugestões da Geladeira com IA.
          </Text>
        </>
      )}

      <View style={styles.chipsWrapContainer}>
        {INGREDIENT_OPTIONS.map((item) => {
          const isSelected = selectedIngredients.includes(item.id);
          const iconColor = isSelected ? theme.colors.secondary : '#57534E';
          return (
            <RestrictionChip
              key={item.id}
              label={item.label}
              icon={item.renderIcon(iconColor)}
              selected={isSelected}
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
    marginBottom: 16,
  },
  containerCompact: {
    marginBottom: 0,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1C1917',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sectionDescription: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 17,
    marginBottom: 12,
  },
  chipsWrapContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: '100%',
  },
});

export default IngredientPreferencesSection;
