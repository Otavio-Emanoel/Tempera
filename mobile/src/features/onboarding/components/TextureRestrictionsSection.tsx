import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../../constants/theme';
import { RestrictionChip } from './RestrictionChip';
import {
  CrunchIcon,
  BowlIcon,
  WaveIcon,
  BanIcon,
} from '../../../components/common/VectorIcons';

export interface TextureOption {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const TEXTURE_OPTIONS: TextureOption[] = [
  { id: 'pref_crunchy', label: 'Prefere Crocante / Gratinado', icon: <CrunchIcon /> },
  { id: 'pref_puree', label: 'Prefere Pastoso / Purê', icon: <BowlIcon /> },
  { id: 'pref_liquid', label: 'Prefere Líquido / Sem Pedaços', icon: <WaveIcon /> },
  { id: 'avoid_sticky', label: 'Evita Texturas Viscosas / Pegajosas', icon: <BanIcon /> },
  { id: 'avoid_hard', label: 'Evita Alimentos Duros / Crocantes', icon: <BanIcon /> },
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
      <Text style={styles.sectionHeaderTitle}>Sensibilidade e Preferências de Textura</Text>
      <Text style={styles.sectionHeaderSubtitle}>
        Ajuda a sugerir receitas com a consistência ideal para o seu paladar ou facilidade de mastigação.
      </Text>
      <View style={styles.chipsWrapContainer}>
        {TEXTURE_OPTIONS.map((opt) => {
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
