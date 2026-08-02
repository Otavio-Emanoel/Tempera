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

  // Valor da posição do knob (0 = Iniciante, 0.5 = Intermediário, 1 = MasterChef)
  const animValue = useRef(new Animated.Value(level / 2)).current;
  const knobScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(animValue, {
      toValue: level / 2,
      friction: 6,
      tension: 90,
      useNativeDriver: false,
    }).start();
  }, [level]);

  // DRAG RESPONDER DO KNOB DO SLIDER
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.timing(knobScale, { toValue: 1.18, duration: 80, useNativeDriver: false }).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        const usableWidth = Math.max(1, trackWidth - 44);
        const deltaRatio = gestureState.dx / usableWidth;
        const currentRatio = level / 2 + deltaRatio;
        const clampedRatio = Math.max(0, Math.min(1, currentRatio));

        animValue.setValue(clampedRatio);
      },
      onPanResponderRelease: (evt, gestureState) => {
        Animated.spring(knobScale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: false }).start();

        const usableWidth = Math.max(1, trackWidth - 44);
        const finalRatio = Math.max(0, Math.min(1, level / 2 + gestureState.dx / usableWidth));

        let snappedLevel: SkillLevel = 0;
        if (finalRatio < 0.33) {
          snappedLevel = 0;
        } else if (finalRatio < 0.67) {
          snappedLevel = 1;
        } else {
          snappedLevel = 2;
        }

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

  const usableWidth = Math.max(1, trackWidth - 44);
  const knobLeft = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, usableWidth],
  });

  return (
    <View style={styles.container}>
      {/* TRILHO DO SLIDER NEO-BRUTALISM */}
      <View style={styles.trackContainer} onLayout={handleTrackLayout}>
        <View style={styles.trackBackground} />

        {/* MARCADORES DE NÍVEL (TICKS 1, 2, 3) */}
        <View style={styles.ticksRow}>
          <TouchableOpacity
            style={styles.tickTouchArea}
            onPress={() => onLevelChange(0)}
            activeOpacity={0.7}
          >
            <View style={[styles.tickPoint, level === 0 && styles.tickPointActive]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tickTouchArea}
            onPress={() => onLevelChange(1)}
            activeOpacity={0.7}
          >
            <View style={[styles.tickPoint, level === 1 && styles.tickPointActive]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tickTouchArea}
            onPress={() => onLevelChange(2)}
            activeOpacity={0.7}
          >
            <View style={[styles.tickPoint, level === 2 && styles.tickPointActive]} />
          </TouchableOpacity>
        </View>

        {/* KNOB DO SLIDER ARRASTÁVEL COM SHADOW NEO-BRUTALISM */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.knob,
            {
              left: knobLeft,
              transform: [{ scale: knobScale }],
            },
          ]}
        >
          <View style={styles.knobInnerLine} />
        </Animated.View>
      </View>

      {/* RÓTULOS CLICÁVEIS ABAIXO DO SLIDER */}
      <View style={styles.labelsRow}>
        <TouchableOpacity onPress={() => onLevelChange(0)} activeOpacity={0.8}>
          <Text style={[styles.sliderLabel, level === 0 && styles.sliderLabelActive]}>
            Iniciante
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onLevelChange(1)} activeOpacity={0.8}>
          <Text style={[styles.sliderLabel, level === 1 && styles.sliderLabelActive]}>
            Intermediário
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onLevelChange(2)} activeOpacity={0.8}>
          <Text style={[styles.sliderLabel, level === 2 && styles.sliderLabelActive]}>
            MasterChef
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
  },
  trackContainer: {
    width: '100%',
    height: 48,
    justifyContent: 'center',
  },
  trackBackground: {
    width: '100%',
    height: 14,
    backgroundColor: theme.colors.background,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 7,
  },

  ticksRow: {
    position: 'absolute',
    left: 22,
    right: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tickTouchArea: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickPoint: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.textMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  tickPointActive: {
    backgroundColor: theme.colors.primary,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },

  knob: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobInnerLine: {
    width: 4,
    height: 18,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 2,
  },

  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
    paddingHorizontal: 4,
  },
  sliderLabel: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },
  sliderLabelActive: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default SkillSlider;
