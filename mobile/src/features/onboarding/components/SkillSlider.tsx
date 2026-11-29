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
  onScrollEnableChange?: (enabled: boolean) => void;
}

export const SkillSlider: React.FC<SkillSliderProps> = ({
  level,
  onLevelChange,
  onScrollEnableChange,
}) => {
  const [trackWidth, setTrackWidth] = useState(280);

  // Valor da posição do knob (0 = Iniciante, 0.5 = Intermediário, 1 = MasterChef)
  const animValue = useRef(new Animated.Value(level / 2)).current;
  const knobScale = useRef(new Animated.Value(1)).current;
  const dragActiveAnim = useRef(new Animated.Value(0)).current;

  // Refs para controle do estado de arraste e prevenção de pulo mid-drag
  const isDraggingRef = useRef(false);
  const startRatioRef = useRef(level / 2);
  const currentRatioRef = useRef(level / 2);
  const lastEmittedLevelRef = useRef<SkillLevel>(level);

  // Mantém o currentRatioRef sincronizado com a animação
  useEffect(() => {
    const listenerId = animValue.addListener(({ value }) => {
      currentRatioRef.current = value;
    });
    return () => animValue.removeListener(listenerId);
  }, []);

  // Sincroniza refs para uso dentro do PanResponder
  const trackWidthRef = useRef(trackWidth);
  trackWidthRef.current = trackWidth;
  const levelRef = useRef(level);
  levelRef.current = level;

  // Sincroniza o valor animado APENAS quando a prop level muda de fora (ex: clique nos cards) E NÃO ESTÁ ARRASTANDO!
  useEffect(() => {
    if (!isDraggingRef.current) {
      startRatioRef.current = level / 2;
      lastEmittedLevelRef.current = level;

      Animated.spring(animValue, {
        toValue: level / 2,
        friction: 6,
        tension: 110,
        useNativeDriver: false,
      }).start();
    }
  }, [level]);

  // PAN RESPONDER 100% SUAVE, SEM PULOS E COM TRANSIÇÃO PERFEITA PELOS 3 NÍVEIS
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false, // Impede que o ScrollView pai roube o gesto!
      onPanResponderGrant: () => {
        isDraggingRef.current = true; // Marca que o usuário está segurando o knob

        if (onScrollEnableChange) {
          onScrollEnableChange(false); // Desativa o scroll vertical da tela
        }

        startRatioRef.current = currentRatioRef.current;
        lastEmittedLevelRef.current = levelRef.current;

        Animated.parallel([
          Animated.timing(knobScale, { toValue: 1.25, duration: 80, useNativeDriver: false }),
          Animated.timing(dragActiveAnim, { toValue: 1, duration: 80, useNativeDriver: false }),
        ]).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        const usableWidth = Math.max(1, trackWidthRef.current - 48);
        const deltaRatio = gestureState.dx / usableWidth;
        const newRatio = Math.max(0, Math.min(1, startRatioRef.current + deltaRatio));

        // Atualização livre e contínua do botão ao longo do trilho
        animValue.setValue(newRatio);

        // ZONAS EQUILIBRADAS DOS 3 NÍVEIS (0 a 0.25 -> 0 | 0.25 a 0.75 -> 1 | 0.75 a 1.0 -> 2)
        let activeLevel: SkillLevel = 0;
        if (newRatio < 0.25) {
          activeLevel = 0;
        } else if (newRatio > 0.75) {
          activeLevel = 2;
        } else {
          activeLevel = 1; // Nível 1 Intermediário perfeitamente mapeado na zona central!
        }

        // Atualiza a skin do Nano e os cards em tempo real apenas quando muda de faixa!
        if (activeLevel !== lastEmittedLevelRef.current) {
          lastEmittedLevelRef.current = activeLevel;
          onLevelChange(activeLevel);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        isDraggingRef.current = false; // Libera a flag de arraste

        if (onScrollEnableChange) {
          onScrollEnableChange(true); // Reativa o scroll vertical da tela
        }

        Animated.parallel([
          Animated.spring(knobScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: false }),
          Animated.timing(dragActiveAnim, { toValue: 0, duration: 150, useNativeDriver: false }),
        ]).start();

        const usableWidth = Math.max(1, trackWidthRef.current - 48);
        const finalRatio = Math.max(0, Math.min(1, startRatioRef.current + gestureState.dx / usableWidth));
        const velocity = gestureState.vx;

        // SNAP FINAL POR PROXIMIDADE
        let targetLevel: SkillLevel = lastEmittedLevelRef.current;

        if (velocity > 0.4) {
          targetLevel = Math.min(2, lastEmittedLevelRef.current + 1) as SkillLevel;
        } else if (velocity < -0.4) {
          targetLevel = Math.max(0, lastEmittedLevelRef.current - 1) as SkillLevel;
        } else {
          if (finalRatio < 0.25) {
            targetLevel = 0;
          } else if (finalRatio > 0.75) {
            targetLevel = 2;
          } else {
            targetLevel = 1;
          }
        }

        const targetRatio = targetLevel / 2;

        // Animação de encaixe final perfeita com mola no nível 0, 1 ou 2
        Animated.spring(animValue, {
          toValue: targetRatio,
          velocity: velocity * 0.3,
          friction: 5,
          tension: 100,
          useNativeDriver: false,
        }).start();

        if (targetLevel !== lastEmittedLevelRef.current) {
          lastEmittedLevelRef.current = targetLevel;
          onLevelChange(targetLevel);
        }
      },
      onPanResponderTerminate: () => {
        isDraggingRef.current = false;

        if (onScrollEnableChange) {
          onScrollEnableChange(true);
        }

        const finalRatio = currentRatioRef.current;
        const targetLevel: SkillLevel = finalRatio < 0.25 ? 0 : finalRatio > 0.75 ? 2 : 1;
        
        Animated.spring(animValue, {
          toValue: targetLevel / 2,
          friction: 5,
          tension: 100,
          useNativeDriver: false,
        }).start();

        onLevelChange(targetLevel);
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

        {/* BARRA DE PROGRESSO PREENCHIDA ATÉ A POSIÇÃO DO KNOB */}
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
          {/* EFEITO DE BRILHO E SOMBRA AO ARRASTAR */}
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
    height: 10,
    backgroundColor: '#F3F1EE',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 999,
  },

  /* TRILHO PREENCHIDO (COR ÚNICA DE DESTAQUE #F57820) */
  trackProgressFilled: {
    position: 'absolute',
    left: 0,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderRadius: 999,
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
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickPointActive: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFF4EB',
    borderWidth: 2,
    borderColor: theme.colors.secondary,
  },
  tickPointInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#A8A29E',
  },
  tickPointInnerActive: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.secondary,
  },

  /* KNOB SOBREPOSTO */
  knobWrapper: {
    position: 'absolute',
    top: 4,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    elevation: 4,
    overflow: 'visible',
  },
  knobGlowRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(245, 120, 32, 0.22)',
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
  },
  knobBody: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobGripLineLeft: {
    width: 2,
    height: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
    marginRight: 3,
  },
  knobGripLineCenter: {
    width: 2,
    height: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
  },
  knobGripLineRight: {
    width: 2,
    height: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
    marginLeft: 3,
  },

  /* RÓTULOS */
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  sliderLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#78716C',
  },
  sliderLabelActive: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.secondary,
  },
});

export default SkillSlider;
