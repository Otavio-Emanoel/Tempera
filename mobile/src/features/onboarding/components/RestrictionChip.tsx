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

        {/* CHECKMARK BADGE SE SELECIONADO */}
        {selected && (
          <View style={styles.checkBadge}>
            <CheckIcon size={12} color={theme.colors.blackContour} />
          </View>
        )}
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
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  chipUnselected: {
    backgroundColor: theme.colors.whiteChef,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  chipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.blackContour,
    borderWidth: 2.5,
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

  checkBadge: {
    marginLeft: 8,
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
