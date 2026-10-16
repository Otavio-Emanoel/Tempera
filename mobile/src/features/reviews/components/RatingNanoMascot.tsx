import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { StarIcon, SparklesIcon } from '../../../components/common/VectorIcons';

interface RatingNanoMascotProps {
  rating: number; // 1 a 5 estrelas
  onPress?: () => void;
  showSubtitle?: boolean;
}

const RATING_FEEDBACK_TEXTS: Record<number, { title: string; subtitle: string; bg: string; border: string }> = {
  1: {
    title: 'Poxa vida...',
    subtitle: 'O que deu tão errado? Conte para melhorarmos!',
    bg: '#FEE2E2', // Vermelhinho bem suave
    border: '#EF4444',
  },
  2: {
    title: 'Não ficou tão bom?',
    subtitle: 'Sua crítica sincera é essencial para evoluir!',
    bg: '#FFEDD5', // Laranjinha suave
    border: '#F97316',
  },
  3: {
    title: 'Ficou razoável!',
    subtitle: 'O que faltou para a receita ficar perfeita?',
    bg: '#FEF9C3', // Amarelinho neutro
    border: '#EAB308',
  },
  4: {
    title: 'Muito bom!',
    subtitle: 'Quase no ponto da perfeição culinária!',
    bg: '#DCFCE7', // Verde menta suave
    border: '#22C55E',
  },
  5: {
    title: 'Espetacular!',
    subtitle: 'Uma obra-prima digna de MasterChef!',
    bg: '#FED74C', // Amarelo vibrante de gala
    border: '#0C0A09',
  },
};

export const RatingNanoMascot: React.FC<RatingNanoMascotProps> = ({
  rating,
  onPress,
  showSubtitle = true,
}) => {
  // Animações reativas às estrelas
  const mainScale = useRef(new Animated.Value(1)).current;
  const bounceY = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const shiverX = useRef(new Animated.Value(0)).current;
  const tearAnim = useRef(new Animated.Value(0)).current;
  const sparkleSpin = useRef(new Animated.Value(0)).current;
  const sparkleScale = useRef(new Animated.Value(0)).current;

  // Loops ativos de animação
  const activeLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    // Para animação contínua anterior
    if (activeLoopRef.current) {
      activeLoopRef.current.stop();
      activeLoopRef.current = null;
    }

    // Reset de valores base
    shiverX.setValue(0);
    tearAnim.setValue(0);
    sparkleScale.setValue(0);

    // Efeito de impacto "Pop" ao mudar a nota
    Animated.sequence([
      Animated.timing(mainScale, { toValue: 0.86, duration: 70, useNativeDriver: true }),
      Animated.spring(mainScale, { toValue: 1.14, friction: 4, tension: 140, useNativeDriver: true }),
      Animated.spring(mainScale, { toValue: 1, friction: 5, tension: 100, useNativeDriver: true }),
    ]).start();

    // Comportamento comportamental por nota (Quanto menos, mais triste; quanto mais, mais feliz)
    if (rating === 1) {
      // 1 ESTRELA: Desolado, chorando e tremendo de soluçar
      Animated.spring(bounceY, { toValue: 8, friction: 6, tension: 80, useNativeDriver: true }).start();
      Animated.spring(rotateAnim, { toValue: -1, friction: 6, tension: 70, useNativeDriver: true }).start();

      // Tremedeira de choro + Lágrimas escorrendo
      const cryLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(shiverX, { toValue: -2, duration: 70, useNativeDriver: true }),
            Animated.timing(shiverX, { toValue: 2, duration: 70, useNativeDriver: true }),
            Animated.timing(shiverX, { toValue: -1.5, duration: 60, useNativeDriver: true }),
            Animated.timing(shiverX, { toValue: 1.5, duration: 60, useNativeDriver: true }),
            Animated.timing(shiverX, { toValue: 0, duration: 80, useNativeDriver: true }),
            Animated.delay(400),
          ]),
          Animated.sequence([
            Animated.timing(tearAnim, { toValue: 1, duration: 750, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.delay(100),
            Animated.timing(tearAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
          ]),
        ])
      );
      activeLoopRef.current = cryLoop;
      cryLoop.start();
    } else if (rating === 2) {
      // 2 ESTRELAS: Triste, cabisbaixo, desapontado com suspiro lento
      Animated.spring(bounceY, { toValue: 5, friction: 5, tension: 80, useNativeDriver: true }).start();

      const sighLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(rotateAnim, { toValue: -0.6, duration: 400, useNativeDriver: true }),
          Animated.timing(rotateAnim, { toValue: 0.6, duration: 500, useNativeDriver: true }),
          Animated.timing(rotateAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
          Animated.delay(900),
        ])
      );
      activeLoopRef.current = sighLoop;
      sighLoop.start();
    } else if (rating === 3) {
      // 3 ESTRELAS: Neutro, pensativo, observando com cabeça inclinada
      Animated.spring(bounceY, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }).start();
      Animated.spring(rotateAnim, { toValue: 0.5, friction: 5, tension: 80, useNativeDriver: true }).start();

      // Flutuação leve de reflexão
      const ponderLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(bounceY, { toValue: -3, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(bounceY, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(bounceY, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(600),
        ])
      );
      activeLoopRef.current = ponderLoop;
      ponderLoop.start();
    } else if (rating === 4) {
      // 4 ESTRELAS: Muito feliz, aceno afirmativo e sorriso caloroso
      Animated.spring(rotateAnim, { toValue: 0, friction: 6, tension: 100, useNativeDriver: true }).start();

      const happyNodLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(bounceY, { toValue: -7, duration: 180, useNativeDriver: true }),
          Animated.timing(bounceY, { toValue: 0, duration: 160, useNativeDriver: true }),
          Animated.timing(bounceY, { toValue: -4, duration: 140, useNativeDriver: true }),
          Animated.timing(bounceY, { toValue: 0, duration: 160, useNativeDriver: true }),
          Animated.delay(1100),
        ])
      );
      activeLoopRef.current = happyNodLoop;
      happyNodLoop.start();
    } else if (rating === 5) {
      // 5 ESTRELAS: Radiante, eufórico, pulando alto com estrelas e comemoração
      sparkleScale.setValue(1);

      const celebratoryJumpLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            // Pulo alto com mola
            Animated.timing(bounceY, { toValue: -14, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(bounceY, { toValue: 2, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.timing(bounceY, { toValue: -6, duration: 140, useNativeDriver: true }),
            Animated.timing(bounceY, { toValue: 0, duration: 140, useNativeDriver: true }),
            Animated.delay(600),
          ]),
          Animated.sequence([
            // Gingado alegre de vitória
            Animated.timing(rotateAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(rotateAnim, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(rotateAnim, { toValue: 0.5, duration: 160, useNativeDriver: true }),
            Animated.timing(rotateAnim, { toValue: 0, duration: 160, useNativeDriver: true }),
            Animated.delay(600),
          ]),
          Animated.sequence([
            Animated.timing(sparkleSpin, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }),
            Animated.timing(sparkleSpin, { toValue: 0, duration: 0, useNativeDriver: true }),
          ]),
        ])
      );
      activeLoopRef.current = celebratoryJumpLoop;
      celebratoryJumpLoop.start();
    }

    return () => {
      if (activeLoopRef.current) {
        activeLoopRef.current.stop();
      }
    };
  }, [rating]);

  // Interpolações
  const nanoRotateDeg = rotateAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const tearTranslateY = tearAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 16],
  });

  const tearOpacity = tearAnim.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0, 1, 1, 0],
  });

  const sparkleRotateDeg = sparkleSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const feedback = RATING_FEEDBACK_TEXTS[rating] || RATING_FEEDBACK_TEXTS[5];

  return (
    <View style={styles.container}>
      <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={!onPress}>
        <Animated.View
          style={[
            styles.mascotWrapper,
            {
              transform: [
                { scale: mainScale },
                { translateY: bounceY },
                { translateX: shiverX },
                { rotate: nanoRotateDeg },
              ],
            },
          ]}
        >
          {/* BRILHOS E ESTRELAS FESTIVAS (APENAS 5 ESTRELAS) */}
          {rating === 5 && (
            <Animated.View
              style={[
                styles.sparklesContainer,
                {
                  transform: [{ rotate: sparkleRotateDeg }, { scale: sparkleScale }],
                },
              ]}
            >
              <View style={[styles.sparkleStar, styles.sparkleLeft]}>
                <SparklesIcon size={14} color="#F59E0B" />
              </View>
              <View style={[styles.sparkleStar, styles.sparkleTop]}>
                <StarIcon size={18} color="#F59E0B" />
              </View>
              <View style={[styles.sparkleStar, styles.sparkleRight]}>
                <SparklesIcon size={14} color="#F59E0B" />
              </View>
            </Animated.View>
          )}

          {/* CHAPÉU DE CHEF ADAPTATIVO */}
          <View
            style={[
              styles.hatWrapper,
              rating === 1 && styles.hatSad,
              rating === 2 && styles.hatDisappointed,
              rating === 4 && styles.hatHappy,
              rating === 5 && styles.hatEcstatic,
            ]}
          >
            <View style={[styles.hatTop, rating === 5 && styles.hatTopEcstatic]} />
            <View style={styles.hatBase} />
          </View>

          {/* ROSTO DO NANO COM CORES E DETALHES EMOTIVOS */}
          <View
            style={[
              styles.nanoFace,
              rating === 1 && styles.nanoFaceVerySad,
              rating === 2 && styles.nanoFaceSad,
              rating === 4 && styles.nanoFaceHappy,
              rating === 5 && styles.nanoFaceEcstatic,
            ]}
          >
            {/* SOBRANCELHAS EXPRESSIVAS */}
            <View style={styles.eyebrowsRow}>
              <View
                style={[
                  styles.eyebrow,
                  rating === 1 && styles.eyebrowVerySadLeft,
                  rating === 2 && styles.eyebrowSadLeft,
                  rating === 3 && styles.eyebrowNeutralLeft,
                  rating === 4 && styles.eyebrowHappyLeft,
                  rating === 5 && styles.eyebrowEcstaticLeft,
                ]}
              />
              <View
                style={[
                  styles.eyebrow,
                  rating === 1 && styles.eyebrowVerySadRight,
                  rating === 2 && styles.eyebrowSadRight,
                  rating === 3 && styles.eyebrowNeutralRight,
                  rating === 4 && styles.eyebrowHappyRight,
                  rating === 5 && styles.eyebrowEcstaticRight,
                ]}
              />
            </View>

            {/* OLHOS DO NANO POR ESTÁGIO DE EMOÇÃO */}
            <View style={styles.eyesRow}>
              {/* 1 ESTRELA: Olhinhos fechados em choro profundo com lágrimas animadas */}
              {rating === 1 && (
                <>
                  <View style={styles.eyeCryingLeft} />
                  <View style={styles.eyeCryingRight} />
                </>
              )}

              {/* 2 ESTRELAS: Olhos caídos cabisbaixos */}
              {rating === 2 && (
                <>
                  <View style={styles.eyeDowncast}>
                    <View style={styles.eyeReflectionDowncast} />
                  </View>
                  <View style={styles.eyeDowncast}>
                    <View style={styles.eyeReflectionDowncast} />
                  </View>
                </>
              )}

              {/* 3 ESTRELAS: Olhos atentos e curiosos (pensativo) */}
              {rating === 3 && (
                <>
                  <View style={styles.eyeNeutral}>
                    <View style={styles.eyeReflectionNeutral} />
                  </View>
                  <View style={styles.eyeNeutral}>
                    <View style={styles.eyeReflectionNeutral} />
                  </View>
                </>
              )}

              {/* 4 ESTRELAS: Olhos curvados felizes (^ ^) */}
              {rating === 4 && (
                <>
                  <View style={styles.eyeSmiling} />
                  <View style={styles.eyeSmiling} />
                </>
              )}

              {/* 5 ESTRELAS: Olhos brilhantes radiantes com reflexo duplo */}
              {rating === 5 && (
                <>
                  <View style={styles.eyeRadiant}>
                    <View style={styles.eyeStarReflection} />
                    <View style={styles.eyeSubReflection} />
                  </View>
                  <View style={styles.eyeRadiant}>
                    <View style={styles.eyeStarReflection} />
                    <View style={styles.eyeSubReflection} />
                  </View>
                </>
              )}
            </View>

            {/* LÁGRIMAS EM QUEDA (APENAS 1 ESTRELA) */}
            {rating === 1 && (
              <View style={styles.tearsRow}>
                <Animated.View
                  style={[
                    styles.teardrop,
                    {
                      transform: [{ translateY: tearTranslateY }],
                      opacity: tearOpacity,
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.teardrop,
                    {
                      transform: [{ translateY: tearTranslateY }],
                      opacity: tearOpacity,
                    },
                  ]}
                />
              </View>
            )}

            {/* BICO ADAPTATIVO */}
            <View
              style={[
                styles.beak,
                rating === 1 && styles.beakVerySad,
                rating === 2 && styles.beakSad,
                rating === 3 && styles.beakNeutral,
                rating === 4 && styles.beakHappy,
                rating === 5 && styles.beakEcstatic,
              ]}
            >
              {/* Boquinha aberta cantante no 5 estrelas */}
              {rating === 5 && <View style={styles.beakTongue} />}
            </View>

            {/* BOCHECHAS ROSADAS */}
            <View style={styles.cheeksRow}>
              <View
                style={[
                  styles.cheek,
                  rating <= 2 && styles.cheekPale,
                  rating === 4 && styles.cheekRosy,
                  rating === 5 && styles.cheekFestive,
                ]}
              />
              <View
                style={[
                  styles.cheek,
                  rating <= 2 && styles.cheekPale,
                  rating === 4 && styles.cheekRosy,
                  rating === 5 && styles.cheekFestive,
                ]}
              />
            </View>
          </View>
        </Animated.View>
      </TouchableOpacity>

      {/* BALÃO / BADGE REATIVO DE FEEDBACK */}
      {showSubtitle && (
        <View style={[styles.feedbackBadge, { backgroundColor: feedback.bg, borderColor: feedback.border }]}>
          <Text style={styles.feedbackTitle}>{feedback.title}</Text>
          <Text style={styles.feedbackSubtitle}>{feedback.subtitle}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  mascotWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* BRILHOS DO 5 ESTRELAS */
  sparklesContainer: {
    position: 'absolute',
    top: -14,
    width: 90,
    height: 40,
    zIndex: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleStar: {
    position: 'absolute',
    fontSize: 16,
  },
  sparkleLeft: {
    left: 2,
    top: 4,
  },
  sparkleTop: {
    top: -8,
  },
  sparkleRight: {
    right: 2,
    top: 4,
  },

  /* CHAPÉU DE CHEF */
  hatWrapper: {
    alignItems: 'center',
    marginBottom: -4,
    zIndex: 10,
  },
  hatSad: {
    transform: [{ rotate: '-18deg' }, { translateY: 3 }],
  },
  hatDisappointed: {
    transform: [{ rotate: '-8deg' }, { translateY: 2 }],
  },
  hatHappy: {
    transform: [{ rotate: '4deg' }],
  },
  hatEcstatic: {
    transform: [{ rotate: '10deg' }, { scale: 1.05 }],
  },
  hatTop: {
    width: 46,
    height: 23,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.2,
    borderColor: '#0C0A09',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  hatTopEcstatic: {
    borderColor: '#0C0A09',
    backgroundColor: '#FFFFFF',
  },
  hatBase: {
    width: 36,
    height: 8,
    backgroundColor: '#FFFFFF',
    marginTop: -2.5,
    borderWidth: 2.2,
    borderColor: '#0C0A09',
    borderRadius: 3,
  },

  /* CORPO E CABEÇA DO NANO */
  nanoFace: {
    width: 74,
    height: 58,
    backgroundColor: '#FED74C',
    borderRadius: 29,
    borderWidth: 2.4,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nanoFaceVerySad: {
    backgroundColor: '#FDE68A', // Amarelo ligeiramente empalidecido
    borderColor: '#0C0A09',
  },
  nanoFaceSad: {
    backgroundColor: '#FED74C',
  },
  nanoFaceHappy: {
    backgroundColor: '#FED74C',
  },
  nanoFaceEcstatic: {
    backgroundColor: '#FED74C',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },

  /* SOBRANCELHAS */
  eyebrowsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 38,
    marginBottom: 2,
    zIndex: 15,
  },
  eyebrow: {
    width: 13,
    height: 3.5,
    backgroundColor: '#0C0A09',
    borderRadius: 2,
  },
  eyebrowVerySadLeft: {
    transform: [{ rotate: '-24deg' }, { translateY: 2 }],
  },
  eyebrowVerySadRight: {
    transform: [{ rotate: '24deg' }, { translateY: 2 }],
  },
  eyebrowSadLeft: {
    transform: [{ rotate: '-14deg' }, { translateY: 1 }],
  },
  eyebrowSadRight: {
    transform: [{ rotate: '14deg' }, { translateY: 1 }],
  },
  eyebrowNeutralLeft: {
    transform: [{ rotate: '0deg' }],
  },
  eyebrowNeutralRight: {
    transform: [{ rotate: '14deg' }, { translateY: -1 }],
  },
  eyebrowHappyLeft: {
    transform: [{ rotate: '-8deg' }],
  },
  eyebrowHappyRight: {
    transform: [{ rotate: '8deg' }],
  },
  eyebrowEcstaticLeft: {
    transform: [{ rotate: '-18deg' }, { translateY: -2 }],
    backgroundColor: '#0C0A09',
  },
  eyebrowEcstaticRight: {
    transform: [{ rotate: '18deg' }, { translateY: -2 }],
    backgroundColor: '#0C0A09',
  },

  /* OLHOS */
  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 36,
    height: 14,
    alignItems: 'center',
    marginBottom: 2,
  },

  // 1 estrela: Olhinhos fechados de choro
  eyeCryingLeft: {
    width: 12,
    height: 4,
    backgroundColor: '#0C0A09',
    borderRadius: 2,
    transform: [{ rotate: '18deg' }],
  },
  eyeCryingRight: {
    width: 12,
    height: 4,
    backgroundColor: '#0C0A09',
    borderRadius: 2,
    transform: [{ rotate: '-18deg' }],
  },

  // 2 estrelas: Olhos caídos
  eyeDowncast: {
    width: 12,
    height: 11,
    backgroundColor: '#0C0A09',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 1.5,
  },
  eyeReflectionDowncast: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },

  // 3 estrelas: Olhos normais curiosos
  eyeNeutral: {
    width: 12,
    height: 12,
    backgroundColor: '#0C0A09',
    borderRadius: 6,
    alignItems: 'flex-end',
    paddingTop: 1.5,
    paddingRight: 1.5,
  },
  eyeReflectionNeutral: {
    width: 3.8,
    height: 3.8,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },

  // 4 estrelas: Olhos sorridentes crescentes (^ ^)
  eyeSmiling: {
    width: 13,
    height: 7,
    borderTopWidth: 3.2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 0,
    borderColor: '#0C0A09',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },

  // 5 estrelas: Olhos brilhantes de gala
  eyeRadiant: {
    width: 13,
    height: 13,
    backgroundColor: '#0C0A09',
    borderRadius: 6.5,
    paddingTop: 1.5,
    paddingRight: 1.5,
    alignItems: 'flex-end',
  },
  eyeStarReflection: {
    width: 4.8,
    height: 4.8,
    borderRadius: 2.4,
    backgroundColor: '#FFFFFF',
  },
  eyeSubReflection: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#FFFFFF',
    marginTop: 1,
    marginRight: 2,
  },

  /* LÁGRIMAS EM QUEDA */
  tearsRow: {
    position: 'absolute',
    top: 26,
    width: 42,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  teardrop: {
    width: 6,
    height: 9,
    backgroundColor: '#38BDF8',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    borderWidth: 1,
    borderColor: '#0284C7',
  },

  /* BICO */
  beak: {
    width: 10,
    height: 10,
    backgroundColor: '#F57820',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    transform: [{ rotate: '45deg' }],
  },
  beakVerySad: {
    width: 9,
    height: 6,
    backgroundColor: '#EA580C',
    borderRadius: 2,
    transform: [{ rotate: '0deg' }, { translateY: 2 }],
  },
  beakSad: {
    width: 8,
    height: 8,
    transform: [{ rotate: '45deg' }, { translateY: 1 }],
  },
  beakNeutral: {
    width: 9,
    height: 9,
    transform: [{ rotate: '45deg' }],
  },
  beakHappy: {
    width: 10,
    height: 10,
    backgroundColor: '#F59E0B',
    transform: [{ rotate: '45deg' }],
  },
  beakEcstatic: {
    width: 13,
    height: 12,
    backgroundColor: '#F59E0B',
    borderRadius: 3,
    transform: [{ rotate: '0deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  beakTongue: {
    width: 7,
    height: 4,
    backgroundColor: '#EF4444',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    marginTop: 2,
  },

  /* BOCHECHAS */
  cheeksRow: {
    position: 'absolute',
    bottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 50,
  },
  cheek: {
    width: 8,
    height: 5,
    backgroundColor: '#F472B6',
    borderRadius: 3,
    opacity: 0.8,
  },
  cheekPale: {
    opacity: 0.2,
  },
  cheekRosy: {
    backgroundColor: '#FB7185',
    opacity: 0.9,
    width: 9,
    height: 6,
  },
  cheekFestive: {
    backgroundColor: '#F43F5E',
    opacity: 1,
    width: 10,
    height: 6,
  },

  /* BALÃO DE TEXTO / BADGE NEO-BRUTALIST */
  feedbackBadge: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    maxWidth: 280,
  },
  feedbackTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  feedbackSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
    textAlign: 'center',
    marginTop: 1,
  },
});
