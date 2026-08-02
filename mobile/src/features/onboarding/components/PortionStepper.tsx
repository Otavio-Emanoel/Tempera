import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';

interface PortionStepperProps {
  portions: number;
  onChangePortions: (newPortions: number) => void;
}

export const PortionStepper: React.FC<PortionStepperProps> = ({
  portions,
  onChangePortions,
}) => {
  const countScale = useRef(new Animated.Value(1)).current;
  const minusScale = useRef(new Animated.Value(1)).current;
  const plusScale = useRef(new Animated.Value(1)).current;

  const animateCountPop = () => {
    Animated.sequence([
      Animated.timing(countScale, { toValue: 1.25, duration: 90, useNativeDriver: true }),
      Animated.spring(countScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  const handleDecrement = () => {
    if (portions > 1) {
      animateCountPop();
      onChangePortions(portions - 1);
    }
  };

  const handleIncrement = () => {
    if (portions < 8) {
      animateCountPop();
      onChangePortions(portions + 1);
    }
  };

  const getPortionDescription = (val: number) => {
    if (val === 1) return 'Só para mim (Porção Individual)';
    if (val === 2) return 'Casal / Dupla (Porção para 2)';
    if (val === 3 || val === 4) return 'Família Pequena / Média';
    return 'Família Grande / Banquete 🍽️';
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Tamanho da Família / Porções</Text>

      <View style={styles.stepperCard}>
        <View style={styles.infoCol}>
          <Text style={styles.portionDesc}>{getPortionDescription(portions)}</Text>
          <Text style={styles.subtext}>Ajustaremos a quantidade das receitas automaticamente</Text>
        </View>

        <View style={styles.controlsRow}>
          {/* BOTÃO MENOS - */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleDecrement}
            onPressIn={() => {
              Animated.timing(minusScale, { toValue: 0.88, duration: 80, useNativeDriver: true }).start();
            }}
            onPressOut={() => {
              Animated.spring(minusScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
            }}
            disabled={portions <= 1}
            style={{ opacity: portions <= 1 ? 0.4 : 1 }}
          >
            <Animated.View style={[styles.stepBtn, { transform: [{ scale: minusScale }] }]}>
              <Text style={styles.stepBtnText}>-</Text>
            </Animated.View>
          </TouchableOpacity>

          {/* CONTADOR DE PORÇÕES */}
          <Animated.View style={[styles.countBadge, { transform: [{ scale: countScale }] }]}>
            <Text style={styles.countText}>{portions}</Text>
          </Animated.View>

          {/* BOTÃO MAIS + */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleIncrement}
            onPressIn={() => {
              Animated.timing(plusScale, { toValue: 0.88, duration: 80, useNativeDriver: true }).start();
            }}
            onPressOut={() => {
              Animated.spring(plusScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
            }}
            disabled={portions >= 8}
            style={{ opacity: portions >= 8 ? 0.4 : 1 }}
          >
            <Animated.View style={[styles.stepBtn, { transform: [{ scale: plusScale }] }]}>
              <Text style={styles.stepBtnText}>+</Text>
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  sectionLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.whiteChef,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  infoCol: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  portionDesc: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 2,
  },
  subtext: {
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },

  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  stepBtnText: {
    fontSize: 20,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginTop: -2,
  },
  countBadge: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  countText: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default PortionStepper;
