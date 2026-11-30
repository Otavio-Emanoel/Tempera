import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Pressable,
  Easing,
  Platform,
} from 'react-native';
import { theme } from '../../../constants/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface NerdNanoMascotProps {
  /** Escala para ajustar ao card/cabeçalho */
  scale?: number;
  /** Dispara a animação característica de "🤓☝️" ao montar */
  autoAnimate?: boolean;
  /** Callback opcional ao tocar no mascote */
  onTap?: () => void;
}

/**
 * Mascote Nano Sabichão ("🤓☝️") construído artesanalmente com Views + Animated.
 * Inclui óculos de grau grossos com reflexo, dentinhos saltados sob o bico e
 * mãozinha animada erguendo o dedo indicador ("Na verdade...").
 */
export const NerdNanoMascot: React.FC<NerdNanoMascotProps> = ({
  scale = 1,
  autoAnimate = true,
  onTap,
}) => {
  // Flutuação idle e piscada natural
  const floatY = useRef(new Animated.Value(0)).current;
  const blinkAnim = useRef(new Animated.Value(0)).current;

  // Animação de reação "🤓☝️"
  const headScale = useRef(new Animated.Value(1)).current;
  const headTilt = useRef(new Animated.Value(0)).current;
  const fingerLiftY = useRef(new Animated.Value(0)).current;
  const fingerWaggleRotate = useRef(new Animated.Value(0)).current;
  const lensGlint = useRef(new Animated.Value(0.35)).current;
  const sparkOpacity = useRef(new Animated.Value(0)).current;
  const sparkScale = useRef(new Animated.Value(0.5)).current;

  const triggerAckchyually = useCallback(() => {
    fingerLiftY.setValue(0);
    fingerWaggleRotate.setValue(0);
    sparkOpacity.setValue(0);
    sparkScale.setValue(0.5);

    Animated.parallel([
      // Micro-pulo esperto e inclinação da cabeça
      Animated.sequence([
        Animated.timing(headScale, {
          toValue: 1.09,
          duration: 110,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(headScale, {
          toValue: 1,
          friction: 5,
          tension: 110,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([
        Animated.timing(headTilt, {
          toValue: -1,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(headTilt, {
          toValue: 0.5,
          duration: 150,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(headTilt, {
          toValue: 0,
          friction: 5,
          tension: 100,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      // Mãozinha ergue o dedo indicador e balança "Na verdade..."
      Animated.sequence([
        Animated.timing(fingerLiftY, {
          toValue: -6,
          duration: 140,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(360),
        Animated.spring(fingerLiftY, {
          toValue: 0,
          friction: 5,
          tension: 95,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([
        Animated.timing(fingerWaggleRotate, {
          toValue: -1,
          duration: 95,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(fingerWaggleRotate, {
          toValue: 1,
          duration: 110,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(fingerWaggleRotate, {
          toValue: -0.7,
          duration: 100,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(fingerWaggleRotate, {
          toValue: 0,
          friction: 5,
          tension: 110,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      // Reflexo nos óculos de nerd
      Animated.sequence([
        Animated.timing(lensGlint, {
          toValue: 0.9,
          duration: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(lensGlint, {
          toValue: 0.35,
          duration: 280,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      // Raios de "Aha!" acima do dedo
      Animated.sequence([
        Animated.parallel([
          Animated.timing(sparkOpacity, {
            toValue: 1,
            duration: 120,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(sparkScale, {
            toValue: 1.05,
            friction: 5,
            tension: 120,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.delay(220),
        Animated.parallel([
          Animated.timing(sparkOpacity, {
            toValue: 0,
            duration: 220,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(sparkScale, {
            toValue: 0.65,
            duration: 220,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
    ]).start();
  }, [
    fingerLiftY,
    fingerWaggleRotate,
    headScale,
    headTilt,
    lensGlint,
    sparkOpacity,
    sparkScale,
  ]);

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -2.5,
          duration: 1250,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 1250,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    floatLoop.start();

    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2600),
        Animated.timing(blinkAnim, {
          toValue: 1,
          duration: 75,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(blinkAnim, {
          toValue: 0,
          duration: 85,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(900),
      ])
    );
    blinkLoop.start();

    let introTimer: ReturnType<typeof setTimeout> | null = null;
    if (autoAnimate) {
      introTimer = setTimeout(() => {
        triggerAckchyually();
      }, 180);
    }

    return () => {
      floatLoop.stop();
      blinkLoop.stop();
      if (introTimer) clearTimeout(introTimer);
    };
  }, [autoAnimate, blinkAnim, floatY, triggerAckchyually]);

  const headTiltDeg = headTilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-6deg', '0deg', '6deg'],
  });

  const fingerWaggleDeg = fingerWaggleRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '10deg'],
  });

  const eyelidTranslateY = blinkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 0],
  });

  const handlePress = () => {
    triggerAckchyually();
    onTap?.();
  };

  return (
    <Pressable
      testID="nerd-nano-mascot"
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Mascote Nano Sabichão explicando detalhes. Toque para animar."
      style={styles.pressableRoot}
    >
      <Animated.View
        style={[
          styles.canvas,
          {
            transform: [{ scale }, { translateY: floatY }],
          },
        ]}
      >
        {/* TOPETE / FIOS DE CABELO */}
        <Animated.View
          style={[
            styles.tuftWrapper,
            {
              transform: [{ scale: headScale }, { rotate: headTiltDeg }],
            },
          ]}
        >
          <View style={styles.tuftLeft} />
          <View style={styles.tuftRight} />
        </Animated.View>

        {/* CABEÇA AMARELA DO NANO */}
        <Animated.View
          style={[
            styles.nanoFace,
            {
              transform: [{ scale: headScale }, { rotate: headTiltDeg }],
            },
          ]}
        >
          {/* SOBRANCELHAS EXPRESSIVAS ("NA VERDADE...") */}
          <View style={styles.eyebrowsRow}>
            <View style={[styles.eyebrow, styles.eyebrowLeft]} />
            <View style={[styles.eyebrow, styles.eyebrowRight]} />
          </View>

          {/* BOCHECHAS ROSADAS */}
          <View style={[styles.cheek, styles.cheekLeft]} />
          <View style={[styles.cheek, styles.cheekRight]} />

          {/* HASTES LATERAIS + ÓCULOS GROSSOS DE NERD */}
          <View style={styles.glassesAssembly}>
            <View style={[styles.templeArm, styles.templeArmLeft]} />
            <View style={styles.glassesRow}>
              <View style={styles.lensFrame}>
                <View style={styles.eye}>
                  <Animated.View
                    style={[
                      styles.eyelid,
                      { transform: [{ translateY: eyelidTranslateY }] },
                    ]}
                  />
                  <View style={styles.eyeReflection} />
                </View>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.lensGlare, { opacity: lensGlint }]}
                />
              </View>

              <View style={styles.glassesBridge} />

              <View style={styles.lensFrame}>
                <View style={styles.eye}>
                  <Animated.View
                    style={[
                      styles.eyelid,
                      { transform: [{ translateY: eyelidTranslateY }] },
                    ]}
                  />
                  <View style={styles.eyeReflection} />
                </View>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.lensGlare, { opacity: lensGlint }]}
                />
              </View>
            </View>
            <View style={[styles.templeArm, styles.templeArmRight]} />
          </View>

          {/* BICO LARANJA + DOIS DENTINHOS BRANCOS (🤓) */}
          <View style={styles.mouthGroup}>
            <View style={styles.beak} />
            <View style={styles.teethRow}>
              <View style={styles.buckTooth} />
              <View style={[styles.buckTooth, styles.buckToothRight]} />
            </View>
          </View>
        </Animated.View>

        {/* MÃOZINHA COM DEDO INDICADOR ERGUIDO (☝️) + RAIOS "AHA!" */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.handContainer,
            {
              transform: [
                { translateY: fingerLiftY },
                { rotate: fingerWaggleDeg },
              ],
            },
          ]}
        >
          {/* Raios acima da ponta do dedo */}
          <Animated.View
            style={[
              styles.sparkRow,
              {
                opacity: sparkOpacity,
                transform: [{ scale: sparkScale }],
              },
            ]}
          >
            <View style={[styles.sparkRay, styles.sparkLeft]} />
            <View style={[styles.sparkRay, styles.sparkCenter]} />
            <View style={[styles.sparkRay, styles.sparkRight]} />
          </Animated.View>

          {/* Dedo indicador erguido */}
          <View style={styles.indexFinger}>
            <View style={styles.fingerKnuckle} />
          </View>

          {/* Punho fechado abaixo do indicador */}
          <View style={styles.fistPalm}>
            <View style={styles.thumbTucked} />
            <View style={styles.curledFingersRow}>
              <View style={styles.curledFinger} />
              <View style={styles.curledFinger} />
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pressableRoot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    width: 96,
    height: 74,
    position: 'relative',
  },

  /* TOPETE / FIOS DE CABELO */
  tuftWrapper: {
    position: 'absolute',
    top: 8,
    left: 29,
    width: 18,
    height: 12,
    zIndex: 5,
  },
  tuftLeft: {
    position: 'absolute',
    left: 1,
    bottom: 0,
    width: 8,
    height: 11,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '-18deg' }],
  },
  tuftRight: {
    position: 'absolute',
    right: 1,
    bottom: 0,
    width: 7,
    height: 9,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '16deg' }],
  },

  /* CABEÇA DO NANO */
  nanoFace: {
    position: 'absolute',
    left: 4,
    bottom: 2,
    width: 66,
    height: 54,
    borderRadius: 27,
    backgroundColor: theme.colors.primary,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 7,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    zIndex: 15,
  },
  eyebrowsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 38,
    marginBottom: 1,
    zIndex: 35,
  },
  eyebrow: {
    width: 10,
    height: 2.4,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
  },
  eyebrowLeft: {
    transform: [{ rotate: '-10deg' }],
  },
  eyebrowRight: {
    transform: [{ rotate: '10deg' }],
  },
  cheek: {
    position: 'absolute',
    top: 32,
    width: 8,
    height: 4.5,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 120, 32, 0.5)',
    zIndex: 15,
  },
  cheekLeft: {
    left: 4,
  },
  cheekRight: {
    right: 4,
  },

  /* ÓCULOS GROSSOS DE NERD + OLHOS */
  glassesAssembly: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  templeArm: {
    width: 4,
    height: 2.6,
    backgroundColor: theme.colors.blackContour,
  },
  templeArmLeft: {
    marginRight: -1,
  },
  templeArmRight: {
    marginLeft: -1,
  },
  glassesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lensFrame: {
    width: 23,
    height: 20,
    borderRadius: 7,
    borderWidth: 2.6,
    borderColor: theme.colors.blackContour,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  glassesBridge: {
    width: 5,
    height: 3,
    backgroundColor: theme.colors.blackContour,
    marginHorizontal: -1,
    zIndex: 35,
  },
  eye: {
    width: 9,
    height: 10,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
    overflow: 'hidden',
    position: 'relative',
  },
  eyelid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: theme.colors.primary,
    zIndex: 20,
  },
  eyeReflection: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: theme.colors.whiteChef,
    zIndex: 10,
  },
  lensGlare: {
    position: 'absolute',
    top: -4,
    left: 3,
    width: 4,
    height: 24,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '22deg' }],
    zIndex: 25,
  },

  /* BICO + DENTINHOS SALTADOS */
  mouthGroup: {
    alignItems: 'center',
    marginTop: 1,
    zIndex: 25,
  },
  beak: {
    width: 9,
    height: 9,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
    zIndex: 25,
  },
  teethRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginTop: -2,
    zIndex: 20,
  },
  buckTooth: {
    width: 6.5,
    height: 6.5,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  buckToothRight: {
    marginLeft: -1.5,
  },

  /* MÃOZINHA COM DEDO INDICADOR ERGUIDO (☝️) */
  handContainer: {
    position: 'absolute',
    right: 0,
    bottom: 3,
    width: 26,
    height: 44,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 35,
  },
  sparkRow: {
    position: 'absolute',
    top: -3,
    left: 1,
    width: 20,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkRay: {
    position: 'absolute',
    width: 2.2,
    height: 6,
    borderRadius: 1.5,
    backgroundColor: theme.colors.secondary,
  },
  sparkLeft: {
    left: 1,
    top: 2,
    transform: [{ rotate: '-35deg' }],
  },
  sparkCenter: {
    top: -1,
    left: 8,
  },
  sparkRight: {
    right: 1,
    top: 2,
    transform: [{ rotate: '35deg' }],
  },
  indexFinger: {
    position: 'absolute',
    top: 5,
    left: 4,
    width: 9,
    height: 24,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    paddingTop: 9,
    zIndex: 36,
  },
  fingerKnuckle: {
    width: 4,
    height: 1.6,
    borderRadius: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.4)',
  },
  fistPalm: {
    width: 22,
    height: 17,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    paddingRight: 2,
    paddingTop: 1,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    zIndex: 35,
  },
  thumbTucked: {
    position: 'absolute',
    left: -3,
    bottom: 2,
    width: 8,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '15deg' }],
  },
  curledFingersRow: {
    flexDirection: 'row',
    gap: 1,
  },
  curledFinger: {
    width: 5,
    height: 9,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
});

export default NerdNanoMascot;
