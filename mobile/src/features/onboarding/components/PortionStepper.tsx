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
  hideHeader?: boolean;
}

export const PortionStepper: React.FC<PortionStepperProps> = ({
  portions,
  onChangePortions,
  hideHeader = false,
}) => {
  const countScale = useRef(new Animated.Value(1)).current;
  const minusScale = useRef(new Animated.Value(1)).current;
  const plusScale = useRef(new Animated.Value(1)).current;

  const animateCountPop = () => {
    Animated.sequence([
      Animated.timing(countScale, { toValue: 1.18, duration: 90, useNativeDriver: true }),
      Animated.spring(countScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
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
    if (val === 1) return 'Porção individual (1 pessoa)';
    if (val === 2) return 'Para duas pessoas';
    if (val <= 4) return `Família média (${val} pessoas)`;
    return `Grupo grande (${val} pessoas)`;
  };

  return (
    <View style={[styles.container, hideHeader && styles.containerCompact]}>
      {!hideHeader && (
        <>
          <Text style={styles.sectionLabel}>Porções Padrão</Text>
          <Text style={styles.sectionDescription}>
            Função: recalcula automaticamente as quantidades de ingredientes das receitas e da lista de compras.
          </Text>
        </>
      )}

      <View style={styles.stepperCard}>
        <View style={styles.infoCol}>
          <Text style={styles.portionDesc}>{getPortionDescription(portions)}</Text>
          <Text style={styles.subtext}>Você pode ajustar este valor a qualquer momento</Text>
        </View>

        <View style={styles.controlsRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleDecrement}
            onPressIn={() => {
              Animated.timing(minusScale, { toValue: 0.9, duration: 80, useNativeDriver: true }).start();
            }}
            onPressOut={() => {
              Animated.spring(minusScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
            }}
            disabled={portions <= 1}
            style={{ opacity: portions <= 1 ? 0.35 : 1 }}
            accessibilityRole="button"
            accessibilityLabel="Diminuir porções"
          >
            <Animated.View style={[styles.stepBtn, styles.stepBtnOutline, { transform: [{ scale: minusScale }] }]}>
              <Text style={styles.stepBtnOutlineText}>-</Text>
            </Animated.View>
          </TouchableOpacity>

          <Animated.View style={[styles.countBadge, { transform: [{ scale: countScale }] }]}>
            <Text style={styles.countText}>{portions}</Text>
          </Animated.View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleIncrement}
            onPressIn={() => {
              Animated.timing(plusScale, { toValue: 0.9, duration: 80, useNativeDriver: true }).start();
            }}
            onPressOut={() => {
              Animated.spring(plusScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
            }}
            disabled={portions >= 8}
            style={{ opacity: portions >= 8 ? 0.35 : 1 }}
            accessibilityRole="button"
            accessibilityLabel="Aumentar porções"
          >
            <Animated.View style={[styles.stepBtn, styles.stepBtnFilled, { transform: [{ scale: plusScale }] }]}>
              <Text style={styles.stepBtnFilledText}>+</Text>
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
    marginBottom: 20,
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

  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
  },
  infoCol: {
    flex: 1,
    marginRight: 12,
  },
  portionDesc: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1C1917',
    marginBottom: 2,
  },
  subtext: {
    fontSize: 12,
    fontWeight: '400',
    color: '#57534E',
  },

  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
  },
  stepBtnFilled: {
    backgroundColor: theme.colors.secondary,
  },
  stepBtnOutlineText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1917',
    marginTop: -1,
  },
  stepBtnFilledText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: -1,
  },
  countBadge: {
    width: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  countText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1917',
  },
});

export default PortionStepper;
