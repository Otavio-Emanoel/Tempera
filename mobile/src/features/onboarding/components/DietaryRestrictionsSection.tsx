import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../../constants/theme';
import { RestrictionChip } from './RestrictionChip';
import {
  MilkIcon,
  WheatIcon,
  LeafIcon,
  DropIcon,
  HeartPulseIcon,
  ShieldAlertIcon,
} from '../../../components/common/VectorIcons';

export interface DietaryOption {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const DIETARY_OPTIONS: DietaryOption[] = [
  { id: 'lactose', label: 'Intolerância à Lactose', icon: <MilkIcon /> },
  { id: 'celiac', label: 'Celíaco (Sem Glúten)', icon: <WheatIcon /> },
  { id: 'vegan', label: 'Vegano', icon: <LeafIcon /> },
  { id: 'vegetarian', label: 'Vegetariano', icon: <LeafIcon /> },
  { id: 'diabetes', label: 'Diabetes', icon: <DropIcon /> },
  { id: 'hypertension', label: 'Hipertensão', icon: <HeartPulseIcon /> },
  { id: 'allergy_seafood', label: 'Alergia: Frutos do Mar', icon: <ShieldAlertIcon /> },
  { id: 'allergy_nuts', label: 'Alergia: Castanhas/Amendoim', icon: <ShieldAlertIcon /> },
  { id: 'allergy_egg_soy', label: 'Alergia: Ovo ou Soja', icon: <ShieldAlertIcon /> },
];

interface DietaryRestrictionsSectionProps {
  selectedIds: string[];
  onToggleOption: (id: string) => void;
}

export const DietaryRestrictionsSection: React.FC<DietaryRestrictionsSectionProps> = ({
  selectedIds,
  onToggleOption,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionHeaderTitle}>Condições e Alergias Alimentares</Text>
      <View style={styles.chipsWrapContainer}>
        {DIETARY_OPTIONS.map((opt) => {
          const isSelected = selectedIds.includes(opt.id);
          return (
            <RestrictionChip
              key={opt.id}
              label={opt.label}
              selected={isSelected}
              onPress={() => onToggleOption(opt.id)}
              icon={opt.icon}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  sectionHeaderTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
  },
  chipsWrapContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});

export default DietaryRestrictionsSection;
