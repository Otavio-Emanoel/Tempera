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

interface DoctorNanoHeaderProps {
  title?: string;
  subtitle?: string;
  totalSelectedCount?: number;
}

export const DoctorNanoHeader: React.FC<DoctorNanoHeaderProps> = ({
  title = 'Passo 1: Restrições Alimentares',
  subtitle = 'Selecione suas necessidades alimentares e preferências de textura para que a IA ajuste as receitas.',
  totalSelectedCount = 0,
}) => {
  // Animações da Reação de Toque do Nano Médico
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const stethoscopeBounce = useRef(new Animated.Value(0)).current;

  // 1. ANIMAÇÕES DE HUMOR DO NANO MÉDICO
  // MODO 2: PREOCUPADO / SUANDO (>= 5 SELEÇÕES)
  const sweatDripY = useRef(new Animated.Value(0)).current;
  const sweatOpacity = useRef(new Animated.Value(0)).current;

  // MODO 3: LOUCO / TONTO COM OLHOS DE ESPIRAL (>= 8 SELEÇÕES)
  const spiralRotation = useRef(new Animated.Value(0)).current;
  const dizzyWobbleRotate = useRef(new Animated.Value(0)).current;

  const isWorried = totalSelectedCount >= 5 && totalSelectedCount < 8;
  const isCrazyDizzy = totalSelectedCount >= 8;

  // GOTA DE SUOR (>= 5 SELEÇÕES)
  useEffect(() => {
    if (totalSelectedCount >= 5) {
      const sweatLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(sweatOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
          Animated.timing(sweatDripY, { toValue: 10, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(sweatOpacity, { toValue: 0, duration: 250, useNativeDriver: true }),
          Animated.timing(sweatDripY, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.delay(400),
        ])
      );
      sweatLoop.start();
      return () => sweatLoop.stop();
    } else {
      sweatOpacity.setValue(0);
      sweatDripY.setValue(0);
    }
  }, [totalSelectedCount >= 5]);

  // OLHOS DE ESPIRAL E VIBRAÇÃO DE TONTURA (>= 8 SELEÇÕES)
  useEffect(() => {
    if (isCrazyDizzy) {
      // Giro contínuo de 360 graus da espiral dos olhos 🌀
      const spiralLoop = Animated.loop(
        Animated.timing(spiralRotation, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spiralLoop.start();

      // Vibração rápida de tontura da cabeça
      const wobbleLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(dizzyWobbleRotate, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.timing(dizzyWobbleRotate, { toValue: -1, duration: 140, useNativeDriver: true }),
          Animated.timing(dizzyWobbleRotate, { toValue: 0.8, duration: 120, useNativeDriver: true }),
          Animated.timing(dizzyWobbleRotate, { toValue: -0.8, duration: 140, useNativeDriver: true }),
        ])
      );
      wobbleLoop.start();

      return () => {
        spiralLoop.stop();
        wobbleLoop.stop();
      };
    } else {
      spiralRotation.setValue(0);
      dizzyWobbleRotate.setValue(0);
    }
  }, [isCrazyDizzy]);

  // Drag Isolado do Nano Médico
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
          handleDoctorTap();
        }
      },
    })
  ).current;

  const handleDoctorTap = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(nanoTapScale, { toValue: 1.3, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoTapScale, { toValue: 0.92, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoTapRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoTapRotate, { toValue: -1, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapRotate, { toValue: 0, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(stethoscopeBounce, { toValue: -6, duration: 100, useNativeDriver: true }),
        Animated.spring(stethoscopeBounce, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
    ]).start();
  };

  const nanoRotateDeg = nanoTapRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const nanoDragRotate = nanoPan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const spiralSpinDeg = spiralRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const dizzyWobbleDeg = dizzyWobbleRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-9deg', '0deg', '9deg'],
  });

  return (
    <View style={styles.container}>
      {/* NANO MÉDICO SOBREPOSTO AO TOPO DO CARD BRANCO */}
      <Animated.View
        {...nanoPanResponder.panHandlers}
        style={[
          styles.nanoDoctorWrapper,
          {
            transform: [
              { translateX: nanoPan.x },
              { translateY: nanoPan.y },
              { scale: nanoTapScale },
              { rotate: nanoDragRotate },
              { rotate: dizzyWobbleDeg },
            ],
          },
        ]}
      >
        <Animated.View style={{ transform: [{ rotate: nanoRotateDeg }], alignItems: 'center' }}>
          {/* GOTA DE SUOR ANIMADA PARA 5+ E 8+ RESTRIÇÕES 💧 */}
          <Animated.View
            style={[
              styles.sweatDropContainer,
              {
                opacity: sweatOpacity,
                transform: [{ translateY: sweatDripY }],
              },
            ]}
          >
            <View style={styles.sweatDropInner} />
          </Animated.View>

          {/* GORRO DE MÉDICO COM CRUZ VERMELHA VETORIAL (INCLINADO SE ESTIVER LOUCO) */}
          <View style={[styles.doctorCapWrapper, isCrazyDizzy && styles.doctorCapSkewed]}>
            <View style={styles.doctorCapTop}>
              <View style={styles.redCrossHorizontal} />
              <View style={styles.redCrossVertical} />
            </View>
            <View style={styles.doctorCapBase} />
          </View>

          {/* CABEÇA E CORPO DO NANO */}
          <View style={styles.nanoFaceDoctor}>
            {/* SOBRANCELHAS DE PREOCUPADO PARA 5+ RESTRIÇÕES */}
            {isWorried && (
              <View style={styles.worriedEyebrowsRow}>
                <View style={styles.worriedEyebrowLeft} />
                <View style={styles.worriedEyebrowRight} />
              </View>
            )}

            {/* OLHOS DO NANO (NORMAIS, PREOCUPADOS OU ESPIRAL DE LOUCO 🌀) */}
            <View style={styles.eyesRowDoctor}>
              {isCrazyDizzy ? (
                // MODO LOUCO (8+ RESTRIÇÕES): OLHOS DE ESPIRAL GIRATÓRIOS 🌀
                <>
                  <View style={styles.eyeDoctorSpiral}>
                    <Animated.View
                      style={[
                        styles.spiralRingContainer,
                        { transform: [{ rotate: spiralSpinDeg }] },
                      ]}
                    >
                      <View style={styles.spiralArcOuter} />
                      <View style={styles.spiralArcInner} />
                    </Animated.View>
                  </View>

                  <View style={styles.eyeDoctorSpiral}>
                    <Animated.View
                      style={[
                        styles.spiralRingContainer,
                        { transform: [{ rotate: spiralSpinDeg }] },
                      ]}
                    >
                      <View style={styles.spiralArcOuter} />
                      <View style={styles.spiralArcInner} />
                    </Animated.View>
                  </View>
                </>
              ) : (
                // MODO NORMAL OU PREOCUPADO (0 a 7 RESTRIÇÕES)
                <>
                  <View style={[styles.eyeDoctor, isWorried && styles.eyeWorriedLeft]}>
                    <View style={styles.eyeReflectionDoctor} />
                  </View>
                  <View style={[styles.eyeDoctor, isWorried && styles.eyeWorriedRight]}>
                    <View style={styles.eyeReflectionDoctor} />
                  </View>
                </>
              )}
            </View>

            {/* BICO EM LOSANGO */}
            <View style={[styles.beakDoctor, isCrazyDizzy && styles.beakDizzy]} />

            {/* ESTETOSCÓPIO DE MÉDICO 🩺 */}
            <Animated.View
              style={[
                styles.stethoscopeContainer,
                { transform: [{ translateY: stethoscopeBounce }] },
              ]}
            >
              <View style={styles.stethoscopeTube} />
              <View style={styles.stethoscopeChestPiece} />
            </Animated.View>
          </View>
        </Animated.View>
      </Animated.View>

      {/* TÍTULO E SUBTÍTULO DO PASSO COM BADGE DE ALERTA SE NANO ESTIVER PREOCUPADO */}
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

  /* NANO MÉDICO SOBREPOSTO */
  nanoDoctorWrapper: {
    alignItems: 'center',
    marginTop: -48,
    marginBottom: theme.spacing.sm,
    zIndex: 60,
  },

  /* GOTA DE SUOR 💧 */
  sweatDropContainer: {
    position: 'absolute',
    top: 25,
    right: 5,
    zIndex: 80,
  },
  sweatDropInner: {
    width: 8,
    height: 10,
    backgroundColor: '#38BDF8',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    transform: [{ rotate: '-45deg' }],
  },

  /* GORRO DE MÉDICO */
  doctorCapWrapper: {
    alignItems: 'center',
    zIndex: 25,
  },
  doctorCapSkewed: {
    transform: [{ rotate: '18deg' }],
  },
  doctorCapTop: {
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
  redCrossHorizontal: {
    width: 12,
    height: 4,
    backgroundColor: '#D32F2F',
    borderRadius: 1,
    position: 'absolute',
  },
  redCrossVertical: {
    width: 4,
    height: 12,
    backgroundColor: '#D32F2F',
    borderRadius: 1,
    position: 'absolute',
  },
  doctorCapBase: {
    width: 34,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    zIndex: 26,
  },

  /* ROSTO DO NANO */
  nanoFaceDoctor: {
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

  /* SOBRANCELHAS DE PREOCUPADO (/ \) */
  worriedEyebrowsRow: {
    position: 'absolute',
    top: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 34,
    zIndex: 40,
  },
  worriedEyebrowLeft: {
    width: 12,
    height: 2.5,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
    transform: [{ rotate: '25deg' }],
  },
  worriedEyebrowRight: {
    width: 12,
    height: 2.5,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
    transform: [{ rotate: '-25deg' }],
  },

  eyesRowDoctor: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 32,
    marginBottom: 2,
  },
  eyeDoctor: {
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
  eyeWorriedLeft: {
    transform: [{ rotate: '12deg' }],
  },
  eyeWorriedRight: {
    transform: [{ rotate: '-12deg' }],
  },

  eyeReflectionDoctor: {
    width: 3.5,
    height: 3.5,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.8,
  },

  /* OLHO ESPIRAL DE LOUCO (8+ RESTRIÇÕES 🌀) */
  eyeDoctorSpiral: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  spiralRingContainer: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spiralArcOuter: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.8,
    borderColor: theme.colors.whiteChef,
    borderTopColor: 'transparent',
    position: 'absolute',
  },
  spiralArcInner: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    borderWidth: 1.5,
    borderColor: theme.colors.whiteChef,
    borderBottomColor: 'transparent',
    position: 'absolute',
  },

  beakDoctor: {
    width: 9,
    height: 9,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },
  beakDizzy: {
    transform: [{ rotate: '25deg' }, { scale: 1.2 }],
  },

  /* ESTETOSCÓPIO DE MÉDICO 🩺 */
  stethoscopeContainer: {
    position: 'absolute',
    bottom: -6,
    alignItems: 'center',
    zIndex: 30,
  },
  stethoscopeTube: {
    width: 44,
    height: 14,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderTopWidth: 0,
  },
  stethoscopeChestPiece: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    marginTop: -3,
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

export default DoctorNanoHeader;
