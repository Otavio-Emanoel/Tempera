import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CameraIcon } from '../../../components/common/VectorIcons';

interface TechNanoHeaderProps {
  cameraEnabled: boolean;
  micEnabled: boolean;
  title?: string;
  subtitle?: string;
}

export const TechNanoHeader: React.FC<TechNanoHeaderProps> = ({
  cameraEnabled,
  micEnabled,
  title = 'Passo 4: Cozinha Sem As Mãos',
  subtitle = 'Ative os controles de câmera (MediaPipe) e voz para navegar pelas receitas sem sujar a tela!',
}) => {
  // Animações de Reação do Tech Nano
  const waveHandAnim = useRef(new Animated.Value(0)).current;
  const pulseRingAnim = useRef(new Animated.Value(1)).current;
  const nanoScaleAnim = useRef(new Animated.Value(1)).current;
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;

  // Animação contínua de pulso no scanner de câmera quando ativado
  useEffect(() => {
    if (cameraEnabled || micEnabled) {
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseRingAnim, { toValue: 1.22, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseRingAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulseLoop.start();
      return () => pulseLoop.stop();
    }
  }, [cameraEnabled, micEnabled]);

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
    // Pulo + Aceno de mão no ar 🖐️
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
      Animated.sequence([
        Animated.timing(waveHandAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(waveHandAnim, { toValue: -1, duration: 150, useNativeDriver: true }),
        Animated.timing(waveHandAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.spring(waveHandAnim, { toValue: 0, friction: 4, tension: 100, useNativeDriver: true }),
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

  const handWaveDeg = waveHandAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-35deg', '0deg', '35deg'],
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
          {/* MÃOZINHA DE GESTO ACENANDO AO LADO DO NANO 🖐️ */}
          <Animated.View
            style={[
              styles.wavingHandSide,
              { transform: [{ rotate: handWaveDeg }] },
            ]}
          >
            <View style={styles.handPalm}>
              <View style={styles.handFinger} />
              <View style={styles.handFinger} />
              <View style={styles.handFinger} />
            </View>
          </Animated.View>

          {/* CHAPÉU DE TECH CHEF COM SCANNER DE CÂMERA MEDIAPIPE */}
          <View style={styles.techHatWrapper}>
            {/* SCANNER ANEL GLOW */}
            {(cameraEnabled || micEnabled) && (
              <Animated.View
                style={[
                  styles.scannerGlowRing,
                  { transform: [{ scale: pulseRingAnim }] },
                ]}
              />
            )}

            <View style={styles.techHatTop}>
              <View style={styles.cameraBadgeIcon}>
                <CameraIcon size={14} color={theme.colors.blackContour} />
              </View>
            </View>
            <View style={styles.techHatBase} />
          </View>

          {/* ROSTO DO TECH NANO COM HEADSET DE VOZ */}
          <View style={styles.nanoFaceTech}>
            {/* HEADSET / MICROFONE DE VOZ LATERAL 🎧 */}
            <View style={styles.headsetBand} />
            <View style={styles.headsetEarpiece} />
            <View style={styles.headsetMicArm}>
              <View style={styles.headsetMicTip} />
            </View>

            <View style={styles.eyesRow}>
              <View style={styles.eyeTechLeft}>
                <View style={styles.eyeReflection} />
              </View>
              <View style={styles.eyeTechRight}>
                <View style={styles.eyeReflection} />
              </View>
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
  },

  nanoWrapper: {
    alignItems: 'center',
    marginTop: -48,
    marginBottom: theme.spacing.sm,
    zIndex: 60,
  },

  /* MÃOZINHA DE GESTO ACENANDO */
  wavingHandSide: {
    position: 'absolute',
    left: -26,
    top: 18,
    zIndex: 90,
  },
  handPalm: {
    width: 20,
    height: 18,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    paddingTop: 1,
  },
  handFinger: {
    width: 3,
    height: 6,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
  },

  /* CHAPÉU DE TECH CHEF */
  techHatWrapper: {
    alignItems: 'center',
    zIndex: 25,
  },
  scannerGlowRing: {
    position: 'absolute',
    top: -4,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(56, 189, 248, 0.45)',
    borderWidth: 1.5,
    borderColor: '#0EA5E9',
    zIndex: 20,
  },
  techHatTop: {
    width: 44,
    height: 22,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  cameraBadgeIcon: {
    width: 18,
    height: 16,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  techHatBase: {
    width: 34,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    zIndex: 30,
  },

  /* ROSTO COM HEADSET */
  nanoFaceTech: {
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
  headsetBand: {
    position: 'absolute',
    top: 4,
    width: 60,
    height: 4,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 2,
    zIndex: 15,
  },
  headsetEarpiece: {
    position: 'absolute',
    right: -4,
    top: 14,
    width: 12,
    height: 18,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 6,
    zIndex: 30,
  },
  headsetMicArm: {
    position: 'absolute',
    right: 2,
    bottom: 12,
    width: 22,
    height: 3,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
    transform: [{ rotate: '25deg' }],
    zIndex: 35,
  },
  headsetMicTip: {
    position: 'absolute',
    left: -4,
    top: -2,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#0EA5E9',
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
  },

  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 32,
    marginBottom: 2,
    zIndex: 20,
  },
  eyeTechLeft: {
    width: 12,
    height: 13,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 6,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
  },
  eyeTechRight: {
    width: 12,
    height: 13,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 6,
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

export default TechNanoHeader;
