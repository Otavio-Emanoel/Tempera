import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';
import {
  BanIcon,
  CrunchIcon,
  BowlIcon,
  WaveIcon,
  CheckIcon,
} from '../../../components/common/VectorIcons';

export interface TextureOption {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
}

const TEXTURE_AVOID_OPTIONS: TextureOption[] = [
  { id: 'avoid_crunchy', label: 'Evita Crocantes / Duros', sublabel: 'Alimentos rígidos, castanhas secas ou torradas', icon: <CrunchIcon size={20} color={theme.colors.blackContour} /> },
  { id: 'avoid_puree', label: 'Evita Pastosos / Purês', sublabel: 'Consistências cremosas, papas ou purês', icon: <BowlIcon size={20} color={theme.colors.blackContour} /> },
  { id: 'avoid_fibrous', label: 'Evita Fibrosos / Pedaços Grandes', sublabel: 'Carnes desfiar, fibras longas ou cascas grossas', icon: <BanIcon size={20} color={theme.colors.blackContour} /> },
  { id: 'avoid_sticky', label: 'Evita Viscosos / Pegajosos', sublabel: 'Texturas grudentas, queijos derretidos em excesso', icon: <BanIcon size={20} color={theme.colors.blackContour} /> },
  { id: 'avoid_liquid', label: 'Evita Líquidos / Caldos Finos', sublabel: 'Sopas ralas ou caldos sem encorpamento', icon: <WaveIcon size={20} color={theme.colors.blackContour} /> },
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

      <View style={styles.fullWidthListContainer}>
        {TEXTURE_AVOID_OPTIONS.map((opt) => {
          const isSelected = selectedIds.includes(opt.id);
          return (
            <TextureFullWidthBar
              key={opt.id}
              item={opt}
              selected={isSelected}
              onPress={() => onToggleOption(opt.id)}
            />
          );
        })}
      </View>
    </View>
  );
};

const TextureFullWidthBar: React.FC<{
  item: TextureOption;
  selected: boolean;
  onPress: () => void;
}> = ({ item, selected, onPress }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(translateYAnim, { toValue: 2, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.spring(translateYAnim, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.barTouchWrapper}
    >
      <Animated.View
        style={[
          styles.barContainer,
          selected ? styles.barSelected : styles.barUnselected,
          {
            transform: [
              { scale: scaleAnim },
              { translateY: translateYAnim },
            ],
          },
        ]}
      >
        <View style={styles.leftRow}>
          <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
            {item.icon}
          </View>

          <View style={styles.textCol}>
            <Text style={[styles.barLabel, selected && styles.textSelectedWhite]}>
              {item.label}
            </Text>
            <Text style={[styles.barSublabel, selected && styles.subtextSelectedWhite]}>
              {item.sublabel}
            </Text>
          </View>
        </View>

        <View style={[styles.checkBadgeContainer, { opacity: selected ? 1 : 0 }]}>
          <View style={styles.checkBadge}>
            <CheckIcon size={12} color={theme.colors.blackContour} />
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
    width: '100%',
    overflow: 'visible',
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
    marginBottom: theme.spacing.sm,
  },

  fullWidthListContainer: {
    width: '100%',
    paddingRight: 6,
    paddingBottom: 4,
    overflow: 'visible',
  },

  barTouchWrapper: {
    width: '100%',
    marginBottom: theme.spacing.xs + 2,
    overflow: 'visible',
  },
  barContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    minHeight: 56,
    overflow: 'visible',
  },
  barUnselected: {
    backgroundColor: theme.colors.whiteChef,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  barSelected: {
    backgroundColor: '#EF4444', // Vermelho Vivo de Alerta para texturas que o usuário EVITA
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },

  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: theme.spacing.xs,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  iconCircleSelected: {
    backgroundColor: theme.colors.whiteChef,
  },

  textCol: {
    flex: 1,
  },
  barLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  barSublabel: {
    fontSize: 10,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },

  textSelectedWhite: {
    color: theme.colors.whiteChef,
  },
  subtextSelectedWhite: {
    color: 'rgba(255, 255, 255, 0.9)',
  },

  checkBadgeContainer: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default TextureRestrictionsSection;
