import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Easing,
  Platform,
} from 'react-native';
import { theme } from '../../../constants/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export type CookingTimeOption = '15min' | '30min' | '60min' | 'weekend';

interface TimeNanoHeaderProps {
  cookingTime: CookingTimeOption;
  portions: number;
  title?: string;
  subtitle?: string;
  isInLove?: boolean;
}

const HeartEye: React.FC<{ size?: number; color?: string }> = ({
  size = 14,
  color = '#EF4444',
}) => {
  const lobe = size * 0.56;
  const square = size * 0.56;
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: size * 0.1,
          left: size * 0.04,
          width: lobe,
          height: lobe,
          borderRadius: lobe / 2,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.1,
          right: size * 0.04,
          width: lobe,
          height: lobe,
          borderRadius: lobe / 2,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.28,
          width: square,
          height: square,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
          borderRadius: 1,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.2,
          left: size * 0.18,
          width: size * 0.18,
          height: size * 0.18,
          borderRadius: size * 0.09,
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
        }}
      />
    </View>
  );
};

export const TimeNanoHeader: React.FC<TimeNanoHeaderProps> = ({
  cookingTime,
  portions,
  title = 'Passo 3: Seu Ritmo na Cozinha',
  subtitle = 'Diga quanto tempo você tem e para quantas pessoas costuma cozinhar.',
  isInLove = false,
}) => {
  // Animações de Relógio e Reação
  const clockSpinAnim = useRef(new Animated.Value(0)).current;
  const nanoScaleAnim = useRef(new Animated.Value(1)).current;
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const platesStackAnim = useRef(new Animated.Value(portions)).current;

  // Animações de modo apaixonado (😍) quando gosta de tudo
  const heartBeatScale = useRef(new Animated.Value(1)).current;
  const loveSwayAnim = useRef(new Animated.Value(0)).current;
  const floatingHeart1Y = useRef(new Animated.Value(0)).current;
  const floatingHeart1Opacity = useRef(new Animated.Value(0)).current;
  const floatingHeart2Y = useRef(new Animated.Value(0)).current;
  const floatingHeart2Opacity = useRef(new Animated.Value(0)).current;
  const prevInLoveRef = useRef(isInLove);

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
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [portions]);

  // Animações do modo apaixonado (olhos de coração + balanço feliz + corações subindo)
  useEffect(() => {
    if (!isInLove) {
      prevInLoveRef.current = false;
      heartBeatScale.setValue(1);
      loveSwayAnim.setValue(0);
      floatingHeart1Y.setValue(0);
      floatingHeart1Opacity.setValue(0);
      floatingHeart2Y.setValue(0);
      floatingHeart2Opacity.setValue(0);
      return;
    }

    if (!prevInLoveRef.current) {
      prevInLoveRef.current = true;
      Animated.sequence([
        Animated.timing(nanoScaleAnim, {
          toValue: 1.16,
          duration: 130,
          easing: Easing.out(Easing.back(1.3)),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(nanoScaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 110,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    }

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heartBeatScale, {
          toValue: 1.18,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(heartBeatScale, {
          toValue: 1,
          duration: 280,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(240),
      ])
    );

    const swayLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(loveSwayAnim, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(loveSwayAnim, {
          toValue: -1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(loveSwayAnim, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const floatLoop1 = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(floatingHeart1Opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(floatingHeart1Y, {
            toValue: -20,
            duration: 1200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.timing(floatingHeart1Opacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatingHeart1Y, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(350),
      ])
    );

    const floatLoop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(650),
        Animated.parallel([
          Animated.timing(floatingHeart2Opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(floatingHeart2Y, {
            toValue: -22,
            duration: 1200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.timing(floatingHeart2Opacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatingHeart2Y, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    pulseLoop.start();
    swayLoop.start();
    floatLoop1.start();
    floatLoop2.start();

    return () => {
      pulseLoop.stop();
      swayLoop.stop();
      floatLoop1.stop();
      floatLoop2.stop();
    };
  }, [
    isInLove,
    floatingHeart1Opacity,
    floatingHeart1Y,
    floatingHeart2Opacity,
    floatingHeart2Y,
    heartBeatScale,
    loveSwayAnim,
    nanoScaleAnim,
  ]);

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

  const loveSwayDeg = loveSwayAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-5deg', '0deg', '5deg'],
  });

  return (
    <View style={styles.container}>
      {/* CORAÇÕES FLUTUANTES QUANDO APAIXONADO */}
      {isInLove && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floatingHeartLeft,
              {
                opacity: floatingHeart1Opacity,
                transform: [{ translateY: floatingHeart1Y }, { rotate: '-12deg' }],
              },
            ]}
          >
            <HeartEye size={10} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floatingHeartRight,
              {
                opacity: floatingHeart2Opacity,
                transform: [{ translateY: floatingHeart2Y }, { rotate: '12deg' }],
              },
            ]}
          >
            <HeartEye size={10} />
          </Animated.View>
        </>
      )}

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
        <Animated.View
          style={{
            transform: [
              { rotate: nanoRotateDeg },
              { rotate: isInLove ? loveSwayDeg : '0deg' },
            ],
            alignItems: 'center',
          }}
        >
          {/* CHAPÉU DE TIMING COM RELÓGIO NO TOPO */}
          <View style={styles.timeHatWrapper}>
            <View style={styles.timeHatTop}>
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
            {isInLove && (
              <>
                <View style={[styles.blushCheek, styles.blushCheekLeft]} />
                <View style={[styles.blushCheek, styles.blushCheekRight]} />
              </>
            )}

            <View style={[styles.eyesRow, isInLove && styles.eyesRowLove]}>
              {isInLove ? (
                <>
                  <Animated.View style={{ transform: [{ scale: heartBeatScale }] }}>
                    <HeartEye size={14} />
                  </Animated.View>
                  <Animated.View style={{ transform: [{ scale: heartBeatScale }] }}>
                    <HeartEye size={14} />
                  </Animated.View>
                </>
              ) : (
                <>
                  <View style={styles.eyeNormal}>
                    <View style={styles.eyeReflection} />
                  </View>
                  <View style={styles.eyeNormal}>
                    <View style={styles.eyeReflection} />
                  </View>
                </>
              )}
            </View>
            <View style={styles.beakNormal} />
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
    position: 'relative',
  },
  floatingHeartLeft: {
    position: 'absolute',
    top: 26,
    left: '50%',
    marginLeft: -52,
    zIndex: 70,
  },
  floatingHeartRight: {
    position: 'absolute',
    top: 22,
    left: '50%',
    marginLeft: 40,
    zIndex: 70,
  },

  nanoWrapper: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
    zIndex: 60,
  },

  /* CHAPÉU COM RELÓGIO */
  timeHatWrapper: {
    alignItems: 'center',
    zIndex: 25,
  },
  timeHatTop: {
    width: 44,
    height: 22,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockDialFace: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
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
    height: 5.5,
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
    width: 32,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },

  /* ROSTO DO NANO */
  nanoFaceTime: {
    width: 66,
    height: 52,
    backgroundColor: theme.colors.primary,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    zIndex: 10,
  },

  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 30,
    marginBottom: 2,
    zIndex: 20,
  },
  eyesRowLove: {
    width: 34,
    marginBottom: 1,
  },
  blushCheek: {
    position: 'absolute',
    top: 27,
    width: 9,
    height: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(244, 63, 94, 0.5)',
    zIndex: 15,
  },
  blushCheekLeft: {
    left: 6,
  },
  blushCheekRight: {
    right: 6,
  },
  eyeNormal: {
    width: 11,
    height: 12,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 5.5,
    borderTopRightRadius: 5.5,
    borderBottomLeftRadius: 2.5,
    borderBottomRightRadius: 2.5,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
  },
  eyeReflection: {
    width: 3.2,
    height: 3.2,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.6,
  },

  beakNormal: {
    width: 8,
    height: 8,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.6,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  /* TEXTOS DO PASSO */
  stepTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1917',
    textAlign: 'center',
    marginBottom: 4,
  },
  stepSubtitle: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#57534E',
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
});

export default TimeNanoHeader;
