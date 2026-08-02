import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  LayoutChangeEvent,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { SkillLevel } from './SkillNanoHeader';

interface SkillSliderProps {
  level: SkillLevel;
  onLevelChange: (newLevel: SkillLevel) => void;
}

export const SkillSlider: React.FC<SkillSliderProps> = ({
  level,
  onLevelChange,
}) => {
  const [trackWidth, setTrackWidth] = useState(280);

  // animValue varia continuamente entre 0 (0%), 0.5 (50%) e 1 (100%)
  const animValue = useRef(new Animated.Value(level / 2)).current;
  const knobScale = useRef(new Animated.Value(1)).current;
  const dragActiveAnim = useRef(new Animated.Value(0)).current;

  // Sincroniza o valor animado com a prop level vinda de fora
  useEffect(() => {
    Animated.spring(animValue, {
      toValue: level / 2,
      friction: 6,
      tension: 100,
      useNativeDriver: false,
    }).start();
  }, [level]);

  // PAN RESPONDER SUAVE E SEM TRAVAMENTOS
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.parallel([
          Animated.timing(knobScale, { toValue: 1.24, duration: 90, useNativeDriver: false }),
          Animated.timing(dragActiveAnim, { toValue: 1, duration: 90, useNativeDriver: false }),
        ]).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        const usableWidth = Math.max(1, trackWidth - 48);
        const deltaRatio = gestureState.dx / usableWidth;
        const currentRatio = level / 2 + deltaRatio;
        const clampedRatio = Math.max(0, Math.min(1, currentRatio));

        animValue.setValue(clampedRatio);
      },
      onPanResponderRelease: (evt, gestureState) => {
        Animated.parallel([
          Animated.spring(knobScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: false }),
          Animated.timing(dragActiveAnim, { toValue: 0, duration: 150, useNativeDriver: false }),
        ]).start();

        const usableWidth = Math.max(1, trackWidth - 48);
        const finalRatio = Math.max(0, Math.min(1, level / 2 + gestureState.dx / usableWidth));

        let snappedLevel: SkillLevel = 0;
        if (finalRatio < 0.33) {
          snappedLevel = 0;
        } else if (finalRatio < 0.67) {
          snappedLevel = 1;
        } else {
          snappedLevel = 2;
        }

        // Animação de Snap suave para o nível selecionado
        Animated.spring(animValue, {
          toValue: snappedLevel / 2,
          friction: 5,
          tension: 110,
          useNativeDriver: false,
        }).start();

        onLevelChange(snappedLevel);
      },
    })
  ).current;

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    const { width } = e.nativeEvent.layout;
    if (width > 0) {
      setTrackWidth(width);
    }
  };

  const usableWidth = Math.max(1, trackWidth - 48);

  const knobLeft = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, usableWidth],
  });

  const progressWidth = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [24, trackWidth],
  });

  return (
    <View style={styles.container}>
      {/* CONTAINER DO TRILHO SEM CORTE (OVERFLOW VISIBLE) */}
      <View style={styles.trackContainer} onLayout={handleTrackLayout}>
        {/* TRILHO DE FUNDO DESATIVADO */}
        <View style={styles.trackBackground} />

        {/* TRILHO DE PROGRESSO AMANHECER (AMARELO TEMPERA PREENCHIDO ATÉ O KNOB) */}
        <Animated.View
          style={[
            styles.trackProgressFilled,
            { width: progressWidth },
          ]}
        />

        {/* PONTOS DE NÍVEL (TICKS 1, 2, 3) */}
        <View style={styles.ticksRow}>
          <TouchableOpacity
            style={styles.tickTouchArea}
            onPress={() => onLevelChange(0)}
            activeOpacity={0.7}
          >
            <View style={[styles.tickPoint, level === 0 && styles.tickPointActive]}>
              <View style={[styles.tickPointInner, level === 0 && styles.tickPointInnerActive]} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tickTouchArea}
            onPress={() => onLevelChange(1)}
            activeOpacity={0.7}
          >
            <View style={[styles.tickPoint, level === 1 && styles.tickPointActive]}>
              <View style={[styles.tickPointInner, level === 1 && styles.tickPointInnerActive]} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tickTouchArea}
            onPress={() => onLevelChange(2)}
            activeOpacity={0.7}
          >
            <View style={[styles.tickPoint, level === 2 && styles.tickPointActive]}>
              <View style={[styles.tickPointInner, level === 2 && styles.tickPointInnerActive]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* KNOB NEO-BRUTALISM ARRASTÁVEL E SOBREPOSTO (SOBREPÕE TUDO, zIndex: 100) */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.knobWrapper,
            {
              left: knobLeft,
              transform: [{ scale: knobScale }],
            },
          ]}
        >
          {/* EFEITO DE BRILLO E SOMBRA AO ARRASTAR */}
          <Animated.View
            style={[
              styles.knobGlowRing,
              {
                opacity: dragActiveAnim,
                transform: [
                  {
                    scale: dragActiveAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.25],
                    }),
                  },
                ],
              },
            ]}
          />

          <View style={styles.knobBody}>
            <View style={styles.knobGripLineLeft} />
            <View style={styles.knobGripLineCenter} />
            <View style={styles.knobGripLineRight} />
          </View>
        </Animated.View>
      </View>

      {/* RÓTULOS DOS NÍVEIS CLICÁVEIS */}
      <View style={styles.labelsRow}>
        <TouchableOpacity onPress={() => onLevelChange(0)} activeOpacity={0.8}>
          <Text style={[styles.sliderLabel, level === 0 && styles.sliderLabelActive]}>
            1. Iniciante
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onLevelChange(1)} activeOpacity={0.8}>
          <Text style={[styles.sliderLabel, level === 1 && styles.sliderLabelActive]}>
            2. Intermediário
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onLevelChange(2)} activeOpacity={0.8}>
          <Text style={[styles.sliderLabel, level === 2 && styles.sliderLabelActive]}>
            3. MasterChef
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: theme.spacing.md,
    overflow: 'visible',
    zIndex: 90,
  },
  trackContainer: {
    width: '100%',
    height: 48,
    justifyContent: 'center',
    overflow: 'visible',
    zIndex: 95,
  },

  /* TRILHO DE FUNDO */
  trackBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
  },

  /* TRILHO PREENCHIDO (BARRA DE PROGRESSO AMARELA ATIVA) */
  trackProgressFilled: {
    position: 'absolute',
    left: 0,
    height: 16,
    backgroundColor: theme.colors.primary,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
  },

  ticksRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  tickTouchArea: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickPoint: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickPointActive: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.primary,
    borderWidth: 2.5,
  },
  tickPointInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.blackContour,
  },
  tickPointInnerActive: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.blackContour,
  },

  /* KNOB SOBREPOSTO (SEM NENHUM CORTE) */
  knobWrapper: {
    position: 'absolute',
    top: 0,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    elevation: 10,
    overflow: 'visible',
  },
  knobGlowRing: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(254, 215, 76, 0.45)',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  knobBody: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: theme.colors.primary,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3.5, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobGripLineLeft: {
    width: 3,
    height: 18,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
    marginRight: 3,
  },
  knobGripLineCenter: {
    width: 3,
    height: 22,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
  },
  knobGripLineRight: {
    width: 3,
    height: 18,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
    marginLeft: 3,
  },

  /* RÓTULOS */
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
    paddingHorizontal: 2,
  },
  sliderLabel: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
  },
  sliderLabelActive: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default SkillSlider;
