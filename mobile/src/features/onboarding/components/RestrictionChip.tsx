import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface RestrictionChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon: React.ReactNode;
  selectedColor?: string; // Permite amarelo para dieta e vermelho para texturas evitadas
}

export const RestrictionChip: React.FC<RestrictionChipProps> = ({
  label,
  selected,
  onPress,
  icon,
  selectedColor = theme.colors.primary,
}) => {
  const chipScale = useRef(new Animated.Value(1)).current;
  const chipTranslateY = useRef(new Animated.Value(0)).current;

  // ANIMAÇÃO DE SEGURAR (PRESS IN)
  const handlePressIn = () => {
    Animated.parallel([
      Animated.timing(chipScale, { toValue: 0.93, duration: 80, useNativeDriver: true }),
      Animated.timing(chipTranslateY, { toValue: 2, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  // RETORNO AO SOLTAR (PRESS OUT / RELEASE)
  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(chipScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.spring(chipTranslateY, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  const isRedSelected = selected && (selectedColor === '#EF4444' || selectedColor === '#D32F2F' || selectedColor === '#E53E3E');

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
    >
      <Animated.View
        style={[
          styles.chip,
          selected
            ? [styles.chipSelected, { backgroundColor: selectedColor }]
            : styles.chipUnselected,
          {
            transform: [
              { scale: chipScale },
              { translateY: chipTranslateY },
            ],
          },
        ]}
      >
        {/* ÍCONE VETORIAL DA RESTRIÇÃO */}
        <View style={styles.iconContainer}>{icon}</View>

        {/* TEXTO DO RÓTULO */}
        <Text
          style={[
            styles.label,
            selected
              ? isRedSelected ? styles.labelSelectedWhite : styles.labelSelected
              : styles.labelUnselected,
          ]}
        >
          {label}
        </Text>

        {/* CHECKMARK BADGE FIXO (OPACIDADE 1 SE SELECIONADO, 0 SE DESMARCADO) */}
        <View style={[styles.checkBadgeContainer, { opacity: selected ? 1 : 0 }]}>
          <View style={styles.checkBadge}>
            <CheckIcon size={11} color={theme.colors.blackContour} />
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  chipUnselected: {
    backgroundColor: theme.colors.whiteChef,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  chipSelected: {
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3.5, height: 3.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },

  iconContainer: {
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
  },
  labelUnselected: {
    color: theme.colors.blackContour,
  },
  labelSelected: {
    color: theme.colors.blackContour,
  },
  labelSelectedWhite: {
    color: theme.colors.whiteChef, // Texto branco para destacar em fundo vermelho vivo
  },

  checkBadgeContainer: {
    marginLeft: 8,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RestrictionChip;
