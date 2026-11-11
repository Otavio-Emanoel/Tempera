import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  PanResponder,
  Easing,
} from 'react-native';
import { theme } from '../../constants/theme';

export interface LawyerNanoMascotProps {
  /** Dispara ao tocar no mascote (sem arrastar) */
  onTap?: () => void;
  /** Dispara animação automática do martelo ao exibir */
  autoStrike?: boolean;
  /** Escala para ajustar ao card/cabeçalho */
  scale?: number;
}

/**
 * Mascote Nano Advogado construído 100% artesanalmente com Views + Animated.
 * Inclui flutuação idle, piscada automática, óculos redondos, peruca jurídica,
 * colarinho com gravata formal, martelo de juiz animado e física de toque/arraste.
 */
export const LawyerNanoMascot: React.FC<LawyerNanoMascotProps> = ({
  onTap,
  autoStrike = true,
  scale = 1,
}) => {
  // Flutuação contínua idle
  const floatY = useRef(new Animated.Value(0)).current;
  // Piscada natural dos olhos
  const blinkAnim = useRef(new Animated.Value(0)).current;
  // Reação de toque e pulo
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const hatPopY = useRef(new Animated.Value(0)).current;
  // Batida do martelo e raios dourados
  const gavelSwing = useRef(new Animated.Value(0)).current;
  const impactFlash = useRef(new Animated.Value(0)).current;

  // Guarda referência do callback mais recente sem recriar o PanResponder
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;

  // Dispara sequência de "Ordem no tribunal!" com martelo batendo 2 vezes
  const triggerStrikeRef = useRef<() => void>(() => {});
  triggerStrikeRef.current = () => {
    gavelSwing.setValue(0);
    impactFlash.setValue(0);

    Animated.parallel([
      // Pulo e balanço do Nano Advogado
      Animated.sequence([
        Animated.timing(nanoTapScale, { toValue: 1.18, duration: 110, useNativeDriver: true }),
        Animated.timing(nanoTapScale, { toValue: 0.94, duration: 90, useNativeDriver: true }),
        Animated.spring(nanoTapScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoTapRotate, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoTapRotate, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.spring(nanoTapRotate, { toValue: 0, friction: 4, tension: 110, useNativeDriver: true }),
      ]),
      // Chapéu / peruca dá um pulinho
      Animated.sequence([
        Animated.timing(hatPopY, { toValue: -6, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.spring(hatPopY, { toValue: 0, friction: 4, tension: 110, useNativeDriver: true }),
      ]),
      // Martelo sobe e bate duas vezes
      Animated.sequence([
        Animated.timing(gavelSwing, { toValue: -1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(gavelSwing, { toValue: 0.75, duration: 110, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(gavelSwing, { toValue: -0.75, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(gavelSwing, { toValue: 0.65, duration: 110, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.spring(gavelSwing, { toValue: 0, friction: 5, tension: 100, useNativeDriver: true }),
      ]),
      // Brilho de impacto sincronizado com as 2 batidas
      Animated.sequence([
        Animated.delay(220),
        Animated.timing(impactFlash, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(impactFlash, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.delay(90),
        Animated.timing(impactFlash, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(impactFlash, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]),
    ]).start();
  };

  // Loop contínuo de flutuação e piscada automática
  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, { toValue: -4, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatY, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    floatLoop.start();

    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2900),
        Animated.timing(blinkAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 0, duration: 90, useNativeDriver: true }),
      ])
    );
    blinkLoop.start();

    return () => {
      floatLoop.stop();
      blinkLoop.stop();
    };
  }, [floatY, blinkAnim]);

  // Batida automática ao abrir o modal
  useEffect(() => {
    if (!autoStrike) return;
    const timer = setTimeout(() => {
      triggerStrikeRef.current();
    }, 280);
    return () => clearTimeout(timer);
  }, [autoStrike]);

  // Física de arraste com dedo (padrão DoctorNanoHeader / SkillNanoHeader)
  const nanoPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const nanoPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        nanoPan.setValue({
          x: gestureState.dx * 0.28,
          y: gestureState.dy * 0.28,
        });
      },
      onPanResponderRelease: (_evt, gestureState) => {
        const dragDistance = Math.sqrt(
          gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy
        );

        Animated.spring(nanoPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();

        if (dragDistance < 10) {
          triggerStrikeRef.current();
          onTapRef.current?.();
        }
      },
    })
  ).current;

  // Interpolações
  const tapRotateDeg = nanoTapRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const dragRotateDeg = nanoPan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const eyelidTranslateY = blinkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-14, 0],
  });

  const gavelRotateDeg = gavelSwing.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-40deg', '0deg', '28deg'],
  });

  return (
    <Animated.View
      {...nanoPanResponder.panHandlers}
      style={[
        styles.wrapper,
        {
          transform: [
            { scale },
            { translateX: nanoPan.x },
            { translateY: Animated.add(nanoPan.y, floatY) },
            { scale: nanoTapScale },
            { rotate: dragRotateDeg },
          ],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel="Mascote Nano Advogado interativo. Toque ou arraste para animar."
    >
      <Animated.View style={[styles.characterAligner, { transform: [{ rotate: tapRotateDeg }] }]}>
        {/* CHAPÉU JURÍDICO + CACHOS LATERAIS DA PERUCA */}
        <Animated.View style={[styles.hatWrapper, { transform: [{ translateY: hatPopY }, { rotate: '-4deg' }] }]}>
          <View style={styles.wigTopRow}>
            {/* Cacho esquerdo */}
            <View style={styles.wigCurlLeft}>
              <View style={styles.wigCurlInner} />
            </View>
            {/* Domo central branco */}
            <View style={styles.wigDome} />
            {/* Cacho direito */}
            <View style={styles.wigCurlRight}>
              <View style={styles.wigCurlInner} />
            </View>
          </View>

          {/* Faixa azul marinho com miniatura dourada */}
          <View style={styles.hatBand}>
            <View style={styles.justiceDot} />
            <View style={styles.justiceBar} />
            <View style={styles.justiceDot} />
          </View>
        </Animated.View>

        {/* CABEÇA / CORPO AMARELO DO NANO */}
        <View style={styles.nanoFace}>
          {/* Sobrancelhas intelectuais */}
          <View style={styles.eyebrowsRow}>
            <View style={[styles.eyebrow, styles.eyebrowLeft]} />
            <View style={[styles.eyebrow, styles.eyebrowRight]} />
          </View>

          {/* Bochechas rosadas */}
          <View style={[styles.cheek, styles.cheekLeft]} />
          <View style={[styles.cheek, styles.cheekRight]} />

          {/* OLHOS + ÓCULOS REDONDOS DE ADVOGADO */}
          <View style={styles.glassesRow}>
            {/* Lente esquerda */}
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
            </View>

            {/* Ponte dos óculos */}
            <View style={styles.glassesBridge} />

            {/* Lente direita */}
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
            </View>
          </View>

          {/* BICO EM LOSANGO */}
          <View style={styles.beak} />

          {/* COLARINHO SOCIAL + GRAVATA BORDEAUX FORMAL */}
          <View style={styles.collarWrapper}>
            <View style={styles.collarFlapsRow}>
              <View style={[styles.collarFlap, styles.collarFlapLeft]} />
              <View style={[styles.collarFlap, styles.collarFlapRight]} />
            </View>
            <View style={styles.tieKnot} />
            <View style={styles.tieBlade} />
          </View>
        </View>

        {/* MARTELO DE JUIZ ANIMADO + BASE DO TRIBUNAL */}
        <View style={styles.gavelContainer} pointerEvents="none">
          {/* Raios dourados no impacto */}
          <Animated.View
            style={[
              styles.impactBurst,
              {
                opacity: impactFlash,
                transform: [{ scale: impactFlash }],
              },
            ]}
          >
            <View style={[styles.impactRay, styles.impactRayLeft]} />
            <View style={[styles.impactRay, styles.impactRayRight]} />
          </Animated.View>

          {/* Martelo articulado pivotando pelo cabo */}
          <Animated.View
            style={[
              styles.gavelPivot,
              {
                transform: [
                  { translateX: -10 },
                  { rotate: gavelRotateDeg },
                  { translateX: 10 },
                ],
              },
            ]}
          >
            <View style={styles.gavelHandle} />
            <View style={styles.gavelHead}>
              <View style={styles.gavelGoldBand} />
            </View>
          </Animated.View>

          {/* Base de madeira do tribunal */}
          <View style={styles.gavelBlock} />
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  characterAligner: {
    alignItems: 'center',
    position: 'relative',
  },

  /* PERUCA + CHAPÉU JURÍDICO */
  hatWrapper: {
    alignItems: 'center',
    zIndex: 25,
    marginBottom: -9,
  },
  wigTopRow: {
    width: 68,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wigDome: {
    width: 42,
    height: 25,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    zIndex: 20,
  },
  wigCurlLeft: {
    position: 'absolute',
    left: 2,
    bottom: 0,
    width: 24,
    height: 22,
    borderRadius: 12,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wigCurlRight: {
    position: 'absolute',
    right: 2,
    bottom: 0,
    width: 24,
    height: 22,
    borderRadius: 12,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wigCurlInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(12, 10, 9, 0.25)',
  },
  hatBand: {
    width: 46,
    height: 11,
    backgroundColor: '#1E3A8A',
    marginTop: -6,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 4,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  justiceDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.primary,
  },
  justiceBar: {
    width: 8,
    height: 2,
    backgroundColor: theme.colors.primary,
    borderRadius: 1,
  },

  /* ROSTO DO NANO */
  nanoFace: {
    width: 78,
    height: 60,
    backgroundColor: theme.colors.primary,
    borderRadius: 30,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 8,
    zIndex: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    position: 'relative',
  },
  eyebrowsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 38,
    marginBottom: 1,
    zIndex: 35,
  },
  eyebrow: {
    width: 11,
    height: 2.5,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 1.5,
  },
  eyebrowLeft: {
    transform: [{ rotate: '-8deg' }],
  },
  eyebrowRight: {
    transform: [{ rotate: '8deg' }],
  },
  cheek: {
    position: 'absolute',
    top: 29,
    width: 9,
    height: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 120, 32, 0.5)',
    zIndex: 15,
  },
  cheekLeft: {
    left: 6,
  },
  cheekRight: {
    right: 6,
  },

  /* ÓCULOS + OLHOS COM PÁLPEBRA */
  glassesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  lensFrame: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassesBridge: {
    width: 5,
    height: 2.2,
    backgroundColor: theme.colors.blackContour,
    marginHorizontal: -1,
    zIndex: 35,
  },
  eye: {
    width: 11,
    height: 12,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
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
    height: 14,
    backgroundColor: theme.colors.primary,
    zIndex: 20,
  },
  eyeReflection: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: theme.colors.whiteChef,
    zIndex: 10,
  },

  /* BICO */
  beak: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
    marginTop: 0,
    zIndex: 25,
  },

  /* COLARINHO + GRAVATA */
  collarWrapper: {
    position: 'absolute',
    bottom: -10,
    alignItems: 'center',
    zIndex: 35,
  },
  collarFlapsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  collarFlap: {
    width: 11,
    height: 7,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.6,
    borderColor: theme.colors.blackContour,
  },
  collarFlapLeft: {
    borderBottomLeftRadius: 4,
    transform: [{ rotate: '14deg' }],
  },
  collarFlapRight: {
    borderBottomRightRadius: 4,
    transform: [{ rotate: '-14deg' }],
  },
  tieKnot: {
    width: 8,
    height: 6,
    backgroundColor: '#B91C1C',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    marginTop: -6,
    zIndex: 40,
  },
  tieBlade: {
    width: 8,
    height: 9,
    backgroundColor: '#991B1B',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
    marginTop: -4,
    zIndex: 38,
  },

  /* MARTELO DE JUIZ */
  gavelContainer: {
    position: 'absolute',
    right: -18,
    bottom: -2,
    alignItems: 'center',
    zIndex: 45,
  },
  impactBurst: {
    position: 'absolute',
    top: -10,
    right: -2,
    flexDirection: 'row',
    gap: 4,
  },
  impactRay: {
    width: 3,
    height: 8,
    backgroundColor: theme.colors.primary,
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },
  impactRayLeft: {
    transform: [{ rotate: '-25deg' }],
  },
  impactRayRight: {
    transform: [{ rotate: '15deg' }],
  },
  gavelPivot: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: -2,
  },
  gavelHandle: {
    width: 14,
    height: 4,
    backgroundColor: '#92400E',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    marginRight: -1,
  },
  gavelHead: {
    width: 11,
    height: 17,
    backgroundColor: '#B45309',
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    justifyContent: 'center',
  },
  gavelGoldBand: {
    width: '100%',
    height: 4,
    backgroundColor: theme.colors.primary,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.blackContour,
  },
  gavelBlock: {
    width: 20,
    height: 6,
    backgroundColor: '#78350F',
    borderWidth: 1.6,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    marginLeft: 8,
  },
});

export default LawyerNanoMascot;
