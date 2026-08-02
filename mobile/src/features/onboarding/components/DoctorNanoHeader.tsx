import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
} from 'react-native';
import { theme } from '../../../constants/theme';

interface DoctorNanoHeaderProps {
  title?: string;
  subtitle?: string;
}

export const DoctorNanoHeader: React.FC<DoctorNanoHeaderProps> = ({
  title = 'Passo 1: Restrições Alimentares',
  subtitle = 'Selecione suas necessidades alimentares e preferências de textura para que a IA ajuste as receitas.',
}) => {
  // Animações da Reação de Toque do Nano Médico
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const stethoscopeBounce = useRef(new Animated.Value(0)).current;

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

  return (
    <View style={styles.container}>
      {/* NANO MÉDICO SOBREPOSTO AO TOPO DO CARD BRANCO (zIndex: 50, marginTop: -48) */}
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
            ],
          },
        ]}
      >
        <Animated.View style={{ transform: [{ rotate: nanoRotateDeg }], alignItems: 'center' }}>
          {/* GORRO DE MÉDICO COM CRUZ VERMELHA VETORIAL */}
          <View style={styles.doctorCapWrapper}>
            <View style={styles.doctorCapTop}>
              <View style={styles.redCrossHorizontal} />
              <View style={styles.redCrossVertical} />
            </View>
            <View style={styles.doctorCapBase} />
          </View>

          {/* CABEÇA E CORPO DO NANO */}
          <View style={styles.nanoFaceDoctor}>
            {/* OLHOS DO NANO */}
            <View style={styles.eyesRowDoctor}>
              <View style={styles.eyeDoctor}>
                <View style={styles.eyeReflectionDoctor} />
              </View>
              <View style={styles.eyeDoctor}>
                <View style={styles.eyeReflectionDoctor} />
              </View>
            </View>

            {/* BICO EM LOSANGO */}
            <View style={styles.beakDoctor} />

            {/* ESTETOSCÓPIO DE MÉDICO EM VOLTA DO PESCOÇO 🩺 */}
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

      {/* TÍTULO E SUBTÍTULO DO PASSO */}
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
    marginTop: -48, // Faz o Nano sobrepor a borda do card branco entrando na área laranja
    marginBottom: theme.spacing.sm,
    zIndex: 60,
  },

  /* GORRO DE MÉDICO COM CRUZ VERMELHA */
  doctorCapWrapper: {
    alignItems: 'center',
    zIndex: 25,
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
    backgroundColor: '#D32F2F', // Vermelho médico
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
  eyeReflectionDoctor: {
    width: 3.5,
    height: 3.5,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.8,
  },

  beakDoctor: {
    width: 9,
    height: 9,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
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
