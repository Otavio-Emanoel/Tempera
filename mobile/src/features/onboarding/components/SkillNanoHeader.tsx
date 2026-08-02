import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
} from 'react-native';
import { theme } from '../../../constants/theme';

export type SkillLevel = 0 | 1 | 2; // 0: Iniciante, 1: Intermediário, 2: MasterChef

interface SkillNanoHeaderProps {
  level: SkillLevel;
  title?: string;
  subtitle?: string;
}

export const SkillNanoHeader: React.FC<SkillNanoHeaderProps> = ({
  level,
  title = 'Passo 2: Habilidade na Cozinha',
  subtitle = 'Escolha seu nível para ajustarmos o grau de detalhe dos passos das receitas!',
}) => {
  // Animações de Transição de Skin do Nano (Nível 0, 1, 2)
  const skinFadeAnim = useRef(new Animated.Value(1)).current;
  const nanoScaleAnim = useRef(new Animated.Value(1)).current;
  const panWobbleAnim = useRef(new Animated.Value(0)).current;
  const starSparkleAnim = useRef(new Animated.Value(0)).current;

  // Reação ao Toque no Nano
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;

  // Animação de Mudança de Nível (Efeito Pop ao trocar de Skin)
  useEffect(() => {
    Animated.sequence([
      Animated.timing(nanoScaleAnim, { toValue: 0.85, duration: 100, useNativeDriver: true }),
      Animated.spring(nanoScaleAnim, { toValue: 1.12, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.spring(nanoScaleAnim, { toValue: 1, friction: 5, tension: 100, useNativeDriver: true }),
    ]).start();

    if (level === 0) {
      // Nível 1 (Iniciante): Frigideira balançando com ovo quebrado e casca
      const wobbleLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(panWobbleAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
          Animated.timing(panWobbleAnim, { toValue: -1, duration: 250, useNativeDriver: true }),
          Animated.timing(panWobbleAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
          Animated.delay(800),
        ])
      );
      wobbleLoop.start();
      return () => wobbleLoop.stop();
    } else if (level === 2) {
      // Nível 3 (MasterChef): Brilho da estrela girando
      const sparkleLoop = Animated.loop(
        Animated.timing(starSparkleAnim, { toValue: 1, duration: 2000, useNativeDriver: true })
      );
      sparkleLoop.start();
      return () => sparkleLoop.stop();
    }
  }, [level]);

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

  const panWobbleDeg = panWobbleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-18deg', '0deg', '18deg'],
  });

  const starSpinDeg = starSparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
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
          {/* ==================================================== */}
          {/* SKIN 1: NÍVEL 1 - INICIANTE ("Não sei nem fritar ovo") */}
          {/* ==================================================== */}
          {level === 0 && (
            <View style={styles.skinContainer}>
              {/* Gota de Suor de Pânico */}
              <View style={styles.beginnerSweatDrop}>
                <View style={styles.sweatInner} />
              </View>

              {/* Chapéu de Pano Meio Torto */}
              <View style={styles.beginnerHatWrapper}>
                <View style={styles.beginnerHatTop} />
                <View style={styles.beginnerHatBase} />
              </View>

              {/* Rosto do Nano Assustado */}
              <View style={styles.nanoFace}>
                <View style={styles.eyesRow}>
                  {/* Olhos arregalados e preocupados */}
                  <View style={styles.eyeScaredLeft}>
                    <View style={styles.eyeReflection} />
                  </View>
                  <View style={styles.eyeScaredRight}>
                    <View style={styles.eyeReflection} />
                  </View>
                </View>
                <View style={styles.beakPanicked} />

                {/* FRIGIDEIRA COM OVO QUEBRADO E CASCA DENTRO DELE 🍳 */}
                <Animated.View
                  style={[
                    styles.skilletContainer,
                    { transform: [{ rotate: panWobbleDeg }] },
                  ]}
                >
                  {/* Cabo da Frigideira */}
                  <View style={styles.skilletHandle} />

                  {/* Corpo da Frigideira */}
                  <View style={styles.skilletBody}>
                    {/* Clara do Ovo */}
                    <View style={styles.eggWhite} />
                    {/* Gema Amarela */}
                    <View style={styles.eggYolk} />

                    {/* PEDACINHOS DE CASCA DE OVO (DENTRO DA FRIGIDEIRA 🥚) */}
                    <View style={styles.eggshellPieceLeft} />
                    <View style={styles.eggshellPieceRight} />
                  </View>
                </Animated.View>
              </View>
            </View>
          )}

          {/* ==================================================== */}
          {/* SKIN 2: NÍVEL 2 - INTERMEDIÁRIO ("Faço o básico")   */}
          {/* ==================================================== */}
          {level === 1 && (
            <View style={styles.skinContainer}>
              {/* Chapéu de Cozinheiro Simples */}
              <View style={styles.intermediateHatWrapper}>
                <View style={styles.intermediateHatTop} />
                <View style={styles.intermediateHatBase} />
              </View>

              {/* Rosto do Nano Confiante */}
              <View style={styles.nanoFace}>
                <View style={styles.eyesRow}>
                  <View style={styles.eyeNormal}>
                    <View style={styles.eyeReflection} />
                  </View>
                  <View style={styles.eyeNormal}>
                    <View style={styles.eyeReflection} />
                  </View>
                </View>
                <View style={styles.beakNormal} />

                {/* ESPÁTULA DE MADEIRA 🥄 */}
                <View style={styles.spatulaContainer}>
                  <View style={styles.spatulaHandle} />
                  <View style={styles.spatulaHead} />
                </View>
              </View>
            </View>
          )}

          {/* ==================================================== */}
          {/* SKIN 3: NÍVEL 3 - MASTERCHEF ("MasterChef caseiro") */}
          {/* ==================================================== */}
          {level === 2 && (
            <View style={styles.skinContainer}>
              {/* Estrelas de Brilho Gourmet Giratórias ✨ */}
              <Animated.View
                style={[
                  styles.gourmetSparkleBadge,
                  { transform: [{ rotate: starSpinDeg }] },
                ]}
              >
                <View style={styles.starSparkleVector} />
              </Animated.View>

              {/* CHAPÉU GRAND TOQUE BLANCHE DE MASTERCHEF COM INSÍGNIA */}
              <View style={styles.masterHatWrapper}>
                <View style={styles.masterHatTop}>
                  <View style={styles.masterStarBadge}>
                    <View style={styles.starVectorInner} />
                  </View>
                </View>
                <View style={styles.masterHatBase} />
              </View>

              {/* Rosto Orgulhoso do Nano MasterChef */}
              <View style={styles.nanoFaceMaster}>
                {/* Lenço Vermelho de Chef Gourmet no Pescoço */}
                <View style={styles.redNeckerchief} />

                <View style={styles.eyesRow}>
                  <View style={styles.eyeMaster}>
                    <View style={styles.eyeReflection} />
                  </View>
                  <View style={styles.eyeMaster}>
                    <View style={styles.eyeReflection} />
                  </View>
                </View>
                <View style={styles.beakMaster} />

                {/* PRATO DE GOURMET COM TAMPA CLOCHE DOURADA E FUMAÇA 🍽️ */}
                <View style={styles.clocheContainer}>
                  <View style={styles.clocheHandle} />
                  <View style={styles.clocheDome} />
                  <View style={styles.clochePlateBase} />
                </View>
              </View>
            </View>
          )}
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

  /* NANO OVERLAP NO TOPO DO CARD BRANCO */
  nanoWrapper: {
    alignItems: 'center',
    marginTop: -48,
    marginBottom: theme.spacing.sm,
    zIndex: 60,
  },
  skinContainer: {
    alignItems: 'center',
  },

  /* ROSTO BASE DO NANO */
  nanoFace: {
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
  nanoFaceMaster: {
    width: 76,
    height: 58,
    backgroundColor: theme.colors.primary,
    borderRadius: 29,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    zIndex: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3.5, height: 3.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },

  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 34,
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
  eyeScaredLeft: {
    width: 13,
    height: 14,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 6.5,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
    transform: [{ rotate: '-10deg' }],
  },
  eyeScaredRight: {
    width: 13,
    height: 14,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 6.5,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
    transform: [{ rotate: '10deg' }],
  },
  eyeMaster: {
    width: 13,
    height: 14,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 6.5,
    borderTopRightRadius: 6.5,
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
  beakPanicked: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '25deg' }],
  },
  beakMaster: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }, { scale: 1.1 }],
  },

  /* SKIN 1: NÍVEL INICIANTE (FRIGIDEIRA COM OVO E CASCA 🍳) */
  beginnerSweatDrop: {
    position: 'absolute',
    top: 18,
    right: -8,
    zIndex: 90,
  },
  sweatInner: {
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
  beginnerHatWrapper: {
    alignItems: 'center',
    zIndex: 25,
    transform: [{ rotate: '-12deg' }], // Chapéu torto de iniciante!
  },
  beginnerHatTop: {
    width: 38,
    height: 18,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  beginnerHatBase: {
    width: 30,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },

  /* FRIGIDEIRA COM OVO E CASCA 🍳 */
  skilletContainer: {
    position: 'absolute',
    bottom: -16,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 40,
  },
  skilletHandle: {
    width: 16,
    height: 5,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 2.5,
    marginRight: -2,
  },
  skilletBody: {
    width: 36,
    height: 20,
    backgroundColor: '#1E293B', // Frigideira escura
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eggWhite: {
    width: 22,
    height: 12,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 6,
    position: 'absolute',
  },
  eggYolk: {
    width: 9,
    height: 9,
    backgroundColor: theme.colors.secondary,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
  },
  eggshellPieceLeft: {
    position: 'absolute',
    top: 2,
    left: 4,
    width: 5,
    height: 5,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },
  eggshellPieceRight: {
    position: 'absolute',
    bottom: 2,
    right: 5,
    width: 6,
    height: 6,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '20deg' }],
  },

  /* SKIN 2: NÍVEL INTERMEDIÁRIO */
  intermediateHatWrapper: {
    alignItems: 'center',
    zIndex: 25,
  },
  intermediateHatTop: {
    width: 42,
    height: 22,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  intermediateHatBase: {
    width: 32,
    height: 7,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },
  spatulaContainer: {
    position: 'absolute',
    bottom: -14,
    right: -8,
    alignItems: 'center',
    zIndex: 40,
    transform: [{ rotate: '25deg' }],
  },
  spatulaHandle: {
    width: 4,
    height: 20,
    backgroundColor: '#B45309', // Madeira
    borderRadius: 2,
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
  },
  spatulaHead: {
    width: 10,
    height: 12,
    backgroundColor: '#B45309',
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    marginTop: -4,
  },

  /* SKIN 3: NÍVEL MASTERCHEF */
  gourmetSparkleBadge: {
    position: 'absolute',
    top: -14,
    right: -16,
    zIndex: 80,
  },
  starSparkleVector: {
    width: 18,
    height: 18,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },
  masterHatWrapper: {
    alignItems: 'center',
    zIndex: 25,
  },
  masterHatTop: {
    width: 50,
    height: 28,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  masterStarBadge: {
    width: 14,
    height: 14,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  starVectorInner: {
    width: 4,
    height: 4,
    backgroundColor: theme.colors.blackContour,
  },
  masterHatBase: {
    width: 38,
    height: 8,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -4,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },
  redNeckerchief: {
    position: 'absolute',
    top: -2,
    width: 48,
    height: 8,
    backgroundColor: '#DC2626', // Lenço vermelho gourmet
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 4,
    zIndex: 15,
  },

  clocheContainer: {
    position: 'absolute',
    bottom: -16,
    alignItems: 'center',
    zIndex: 40,
  },
  clocheHandle: {
    width: 6,
    height: 5,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    marginBottom: -2,
    zIndex: 42,
  },
  clocheDome: {
    width: 32,
    height: 16,
    backgroundColor: '#F1F5F9', // Cloche de Prata/Inox
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  clochePlateBase: {
    width: 40,
    height: 5,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2.5,
    marginTop: -2,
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

export default SkillNanoHeader;
