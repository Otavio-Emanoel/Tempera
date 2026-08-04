import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Easing,
} from 'react-native';
import { theme } from '../../../constants/theme';

export type CookingTimeOption = '15min' | '30min' | '60min' | 'weekend';

interface TimeNanoHeaderProps {
  cookingTime: CookingTimeOption;
  portions: number;
  title?: string;
  subtitle?: string;
}

export const TimeNanoHeader: React.FC<TimeNanoHeaderProps> = ({
  cookingTime,
  portions,
  title = 'Passo 3: Seu Ritmo na Cozinha',
  subtitle = 'Diga quanto tempo você tem e para quantas pessoas costuma cozinhar.',
}) => {
  // Animações de Relógio e Reação
  const clockSpinAnim = useRef(new Animated.Value(0)).current;
  const nanoScaleAnim = useRef(new Animated.Value(1)).current;
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const platesStackAnim = useRef(new Animated.Value(portions)).current;

  // Anima o relógio quando muda o tempo de cozimento
  useEffect(() => {
    Animated.sequence([
      Animated.timing(nanoScaleAnim, { toValue: 0.88, duration: 100, useNativeDriver: true }),
      Animated.spring(nanoScaleAnim, { toValue: 1.1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.spring(nanoScaleAnim, { toValue: 1, friction: 5, tension: 100, useNativeDriver: true }),
    ]).start();

    // Rotação contínua ou giros no relógio
    Animated.timing(clockSpinAnim, {
      toValue: cookingTime === '15min' ? 1 : cookingTime === '30min' ? 2 : cookingTime === '60min' ? 3 : 4,
      duration: 500,
      easing: Easing.out(Easing.back(1.2)),
      useNativeDriver: true,
    }).start();
  }, [cookingTime]);

  // Anima a pilha de pratos quando muda a quantidade de porções
  useEffect(() => {
    Animated.spring(platesStackAnim, {
      toValue: portions,
      friction: 5,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, [portions]);

  // Drag Isolado do Nano
  const nanoPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const nanoPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderMove: (evt, gestureState) => {
        nanoPan.setValue({
          x: gestureState.dx * 0.28,
          y: gestureState.dy * 0.28,
        });
      },
      onPanResponderRelease: (evt, gestureState) => {
        const dragDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);

        Animated.spring(nanoPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();

        if (dragDistance < 10) {
          handleNanoTap();
        }
      },
    })
  ).current;

  const handleNanoTap = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(nanoTapScale, { toValue: 1.28, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoTapScale, { toValue: 0.92, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoTapRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoTapRotate, { toValue: -1, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapRotate, { toValue: 0, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
    ]).start();
  };

  // Interpolações
  const nanoRotateDeg = nanoTapRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const nanoDragRotate = nanoPan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const clockHandRotation = clockSpinAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: ['0deg', '90deg', '180deg', '270deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      {/* NANO SOBREPOSTO NO TOPO DO CARD BRANCO */}
      <Animated.View
        {...nanoPanResponder.panHandlers}
        style={[
          styles.nanoWrapper,
          {
            transform: [
              { translateX: nanoPan.x },
              { translateY: nanoPan.y },
              { scale: Animated.multiply(nanoScaleAnim, nanoTapScale) },
              { rotate: nanoDragRotate },
            ],
          },
        ]}
      >
        <Animated.View style={{ transform: [{ rotate: nanoRotateDeg }], alignItems: 'center' }}>
          {/* PILHA DINÂMICA DE PRATOS AO LADO DO NANO (ESCALA CONFORME AS PORÇÕES) */}
          <View style={styles.plateStackSideContainer}>
            {Array.from({ length: Math.min(portions, 5) }).map((_, index) => (
              <Animated.View
                key={index}
                style={[
                  styles.stackedPlateItem,
                  {
                    bottom: index * 4,
                    transform: [{ scale: 1 - index * 0.05 }],
                  },
                ]}
              />
            ))}
          </View>

          {/* CHAPÉU DE TIMING COM RELÓGIO VETORIAL DOURADO NO TOPO */}
          <View style={styles.timeHatWrapper}>
            <View style={styles.timeHatTop}>
              {/* MOSTRADOR DE RELÓGIO DE COZINHA ⏱️ */}
              <View style={styles.clockDialFace}>
                <Animated.View
                  style={[
                    styles.clockHandMinute,
                    { transform: [{ rotate: clockHandRotation }] },
                  ]}
                />
                <View style={styles.clockCenterDot} />
              </View>
            </View>
            <View style={styles.timeHatBase} />
          </View>

          {/* ROSTO DO NANO TEMPO */}
          <View style={styles.nanoFaceTime}>
            <View style={styles.eyesRow}>
              <View style={styles.eyeNormal}>
                <View style={styles.eyeReflection} />
              </View>
              <View style={styles.eyeNormal}>
                <View style={styles.eyeReflection} />
              </View>
            </View>
            <View style={styles.beakNormal} />

            {/* ÍCONE DINÂMICO DE VELOCIDADE NO PEITO DO NANO */}
            {cookingTime === '15min' && (
              <View style={styles.speedRayBadge}>
                <View style={styles.lightningBoltVector} />
              </View>
            )}
          </View>
        </Animated.View>
      </Animated.View>

      {/* TÍTULO E SUBTÍTULO */}
      <Text style={styles.stepTitle}>{title}</Text>
      <Text style={styles.stepSubtitle}>{subtitle}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
    zIndex: 50,
  },

  nanoWrapper: {
    alignItems: 'center',
    marginTop: -34,
    marginBottom: theme.spacing.sm,
    zIndex: 60,
  },

  /* PILHA DE PRATOS AO LADO */
  plateStackSideContainer: {
    position: 'absolute',
    right: -24,
    bottom: 4,
    width: 32,
    height: 32,
    zIndex: 40,
  },
  stackedPlateItem: {
    position: 'absolute',
    left: 0,
    width: 28,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 3,
  },

  /* CHAPÉU COM RELÓGIO */
  timeHatWrapper: {
    alignItems: 'center',
    zIndex: 25,
  },
  timeHatTop: {
    width: 46,
    height: 24,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockDialFace: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHandMinute: {
    position: 'absolute',
    top: 2,
    width: 1.8,
    height: 6,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1,
  },
  clockCenterDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: theme.colors.blackContour,
  },
  timeHatBase: {
    width: 34,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },

  /* ROSTO DO NANO */
  nanoFaceTime: {
    width: 72,
    height: 56,
    backgroundColor: theme.colors.primary,
    borderRadius: 28,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    zIndex: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },

  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 32,
    marginBottom: 2,
    zIndex: 20,
  },
  eyeNormal: {
    width: 12,
    height: 13,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 2.5,
    borderBottomRightRadius: 2.5,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
  },
  eyeReflection: {
    width: 3.5,
    height: 3.5,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.8,
  },

  beakNormal: {
    width: 9,
    height: 9,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  speedRayBadge: {
    position: 'absolute',
    bottom: -6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  lightningBoltVector: {
    width: 5,
    height: 8,
    backgroundColor: theme.colors.whiteChef,
    transform: [{ skewX: '-15deg' }],
  },

  /* TEXTOS DO PASSO */
  stepTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  stepSubtitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
});

export default TimeNanoHeader;
