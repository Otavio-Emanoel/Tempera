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
}

export const RestrictionChip: React.FC<RestrictionChipProps> = ({
  label,
  selected,
  onPress,
  icon,
}) => {
  const chipScale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(chipScale, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.spring(chipScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
    >
      <Animated.View
        style={[
          styles.chip,
          selected ? styles.chipSelected : styles.chipUnselected,
          { transform: [{ scale: chipScale }] },
        ]}
      >
        {/* ÍCONE VETORIAL DA RESTRIÇÃO */}
        <View style={styles.iconContainer}>{icon}</View>

        {/* TEXTO DO RÓTULO */}
        <Text style={[styles.label, selected ? styles.labelSelected : styles.labelUnselected]}>
          {label}
        </Text>

        {/* CONTÊINER DO CHECKMARK DE TAMANHO FIXO (EVITA QUALQUER MUDANÇA DE LARGURA) */}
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
    borderWidth: 2.5, // Bordas consistentes para evitar sobressaltos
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
    backgroundColor: theme.colors.primary,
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

  /* RESERVA ESPAÇO LATERAIS FIXOS PARA EVITAR QUE A LARGURA DO CHIP MUDE */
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
