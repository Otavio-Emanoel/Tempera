import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../../constants/theme';
import { RestrictionChip } from './RestrictionChip';
import { BanIcon } from '../../../components/common/VectorIcons';

export interface TextureOption {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const TEXTURE_AVOID_OPTIONS: TextureOption[] = [
  { id: 'avoid_crunchy', label: 'Evita Crocantes / Duros', icon: <BanIcon /> },
  { id: 'avoid_puree', label: 'Evita Pastosos / Purês', icon: <BanIcon /> },
  { id: 'avoid_fibrous', label: 'Evita Fibrosos / Pedaços Grandes', icon: <BanIcon /> },
  { id: 'avoid_sticky', label: 'Evita Viscosos / Pegajosos', icon: <BanIcon /> },
  { id: 'avoid_liquid', label: 'Evita Líquidos / Caldos Finos', icon: <BanIcon /> },
];

interface TextureRestrictionsSectionProps {
  selectedIds: string[];
  onToggleOption: (id: string) => void;
}

export const TextureRestrictionsSection: React.FC<TextureRestrictionsSectionProps> = ({
  selectedIds,
  onToggleOption,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionHeaderTitle}>Sensibilidade a Texturas (O que você NÃO come)</Text>
      <Text style={styles.sectionHeaderSubtitle}>
        Selecione as consistências alimentares que você prefere EVITAR ou que causam desconforto.
      </Text>
      <View style={styles.chipsWrapContainer}>
        {TEXTURE_AVOID_OPTIONS.map((opt) => {
          const isSelected = selectedIds.includes(opt.id);
          return (
            <RestrictionChip
              key={opt.id}
              label={opt.label}
              selected={isSelected}
              selectedColor="#EF4444" // Vermelho Alerta Vivo para itens de textura que o usuário EVITA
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
    marginBottom: 2,
  },
  sectionHeaderSubtitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  chipsWrapContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});

export default TextureRestrictionsSection;
