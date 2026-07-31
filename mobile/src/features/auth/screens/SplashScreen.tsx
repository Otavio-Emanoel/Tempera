import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Easing,
  SafeAreaView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import { SplashState } from '../../../types/auth';

interface SplashScreenProps {
  onInitializationComplete?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onInitializationComplete,
}) => {
  const [state, setState] = useState<SplashState>({
    isReady: false,
    statusMessage: 'Inicializando o Tempera...',
    version: 'v1.0.0 (TCC)',
  });

  // Valores de Animação para o Mascote Nano
  const mascotDropAnim = useRef(new Animated.Value(-380)).current; // Posição Y da queda (inicia bem acima)
  const mascotScaleAnim = useRef(new Animated.Value(0.75)).current; // Escala fluida
  const mascotFadeAnim = useRef(new Animated.Value(0)).current; // Opacidade inicial

  const brandFadeAnim = useRef(new Animated.Value(0)).current; // Aparição da marca
  const brandScaleAnim = useRef(new Animated.Value(0.85)).current;

  const hatTiltAnim = useRef(new Animated.Value(0)).current; // 0 = reto, 1 = inclinado de lado (-15deg)
  const headWiggleAnim = useRef(new Animated.Value(0)).current; // Balanço da cabeça ao finalizar
  const idleFloatAnim = useRef(new Animated.Value(0)).current; // Flutuação suave contínua
  const winkAnim = useRef(new Animated.Value(0)).current; // Piscar o olho (wink)

  useEffect(() => {
    // 1. Animação de Entrada Fluida (Ease-in-out + Overshoot: passa do ponto e volta)
    Animated.parallel([
      // Fade in suave
      Animated.timing(mascotFadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),

      // Trajetória de Queda: Desce em ease-in-out, passa um pouco da posição (overshoot +28px) e volta para 0
      Animated.sequence([
        // Desce mais lento com ease-in-out e passa do ponto central (+28)
        Animated.timing(mascotDropAnim, {
          toValue: 28,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        // Retorna suavemente passando um tiquinho para cima (-6)
        Animated.timing(mascotDropAnim, {
          toValue: -6,
          duration: 380,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        // Senta suavemente na posição final (0)
        Animated.timing(mascotDropAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Animação de Escala durante a queda e o overshoot
      Animated.sequence([
        Animated.timing(mascotScaleAnim, {
          toValue: 1.06,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mascotScaleAnim, {
          toValue: 0.97,
          duration: 380,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotScaleAnim, {
          toValue: 1,
          duration: 280,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Chapéu fica levemente de lado durante a chegada (-15deg)
      Animated.timing(hatTiltAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. Aparição do bloco da marca após o Nano se posicionar
      Animated.parallel([
        Animated.timing(brandFadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(brandScaleAnim, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      // 3. Sequência animada do piscar de olho (Wink carismático)
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(winkAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.delay(1100),
        Animated.timing(winkAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.delay(400),
        Animated.timing(winkAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    });

    // 4. Flutuação idle leve e viva do mascote enquanto carrega
    const idleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(idleFloatAnim, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(idleFloatAnim, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    idleLoop.start();

    // 5. Simulação das etapas do sistema
    const timer1 = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        statusMessage: 'Preparando motor de voz e gestos...',
      }));
    }, 1200);

    const timer2 = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        statusMessage: 'Carregando suas preferências culinárias...',
      }));
    }, 2000);

    const timerFinish = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        isReady: true,
        statusMessage: 'Tudo pronto!',
      }));

      // 6. Fim do Carregamento: Nano abre os olhos, balança a cabeça e o chapéu volta ao lugar correto
      Animated.parallel([
        // Olhos abertos com brilho
        Animated.timing(winkAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        // Chapéu desentorta e volta para a posição alinhada (0deg)
        Animated.spring(hatTiltAnim, {
          toValue: 0,
          friction: 6,
          tension: 85,
          useNativeDriver: true,
        }),
        // Nano balança a cabeça com entusiasmo
        Animated.sequence([
          Animated.timing(headWiggleAnim, {
            toValue: 1,
            duration: 130,
            useNativeDriver: true,
          }),
          Animated.timing(headWiggleAnim, {
            toValue: -1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(headWiggleAnim, {
            toValue: 0.5,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(headWiggleAnim, {
            toValue: -0.5,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(headWiggleAnim, {
            toValue: 0,
            duration: 100,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        if (onInitializationComplete) {
          onInitializationComplete();
        }
      });
    }, 3500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timerFinish);
      idleLoop.stop();
    };
  }, []);

  // Interpolações de animação
  const floatY = idleFloatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });

  const hatRotation = hatTiltAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-15deg'],
  });

  const hatTranslateX = hatTiltAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const headRotation = headWiggleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const rightEyeOpenOpacity = winkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const rightEyeWinkOpacity = winkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <SafeAreaView
      style={styles.container}
      accessibilityRole="header"
      accessibilityLabel="Tela de Splash do Tempera com mascote Nano"
    >
      <StatusBar style="light" backgroundColor={theme.colors.secondary} />

      {/* Área Central Principal */}
      <View style={styles.mainContent}>
        {/* Mascote Nano (Fiel à logo tempera.jpg com animação fluida e overshoot) */}
        <Animated.View
          style={[
            styles.mascotContainer,
            {
              opacity: mascotFadeAnim,
              transform: [
                { translateY: Animated.add(mascotDropAnim, floatY) },
                { scale: mascotScaleAnim },
              ],
            },
          ]}
        >
          {/* Chapéu de Cozinheiro Minimalista (Fiel à Logo tempera.jpg) */}
          <Animated.View
            style={[
              styles.chefHatWrapper,
              {
                transform: [
                  { translateX: hatTranslateX },
                  { rotate: hatRotation },
                ],
              },
            ]}
          >
            {/* Topo do Chapéu Minimalista */}
            <View style={styles.chefHatTopCloudMinimal}>
              {/* Linha de dobra decorativa minimalista da logo */}
              <View style={styles.hatMinimalAccentLine} />
            </View>
            {/* Faixa Base do Chapéu */}
            <View style={styles.chefHatBaseBandMinimal} />
          </Animated.View>

          {/* Cabeça do Pintinho Nano (Amarelo Tempera #FED74C com balanço de cabeça) */}
          <Animated.View
            style={[
              styles.nanoHead,
              {
                transform: [{ rotate: headRotation }],
              },
            ]}
          >
            {/* Bochechas Rosadinhas */}
            <View style={styles.cheekLeft} />
            <View style={styles.cheekRight} />

            {/* Olhos em Arch/Dome (Logo) */}
            <View style={styles.eyesRow}>
              {/* Olho Esquerdo */}
              <View style={styles.eyeDome}>
                <View style={styles.eyeReflection} />
              </View>

              {/* Olho Direito Animado (Wink) */}
              <View style={styles.rightEyeSlot}>
                <Animated.View
                  style={[
                    styles.eyeDome,
                    styles.rightEyeAbsolute,
                    { opacity: rightEyeOpenOpacity },
                  ]}
                >
                  <View style={styles.eyeReflection} />
                </Animated.View>
                {/* Arco do Olho Piscando */}
                <Animated.View
                  style={[
                    styles.winkEyeArc,
                    styles.rightEyeAbsolute,
                    { opacity: rightEyeWinkOpacity },
                  ]}
                />
              </View>
            </View>

            {/* Bico em Losango (Diamond Beak) da logo */}
            <View style={styles.diamondBeak} />
          </Animated.View>
        </Animated.View>

        {/* Título e Tagline com Tipografia Neo-Brutalism */}
        <Animated.View
          style={[
            styles.brandBlock,
            {
              opacity: brandFadeAnim,
              transform: [{ scale: brandScaleAnim }],
            },
          ]}
        >
          <View style={styles.titleBadge}>
            <Text style={styles.brandTitle}>Tempera</Text>
          </View>
          <Text style={styles.brandTagline}>
            Sua cozinha assistida por IA, voz e gestos
          </Text>
        </Animated.View>

        {/* Card de Status de Carregamento */}
        <Animated.View style={[styles.statusCard, { opacity: brandFadeAnim }]}>
          <ActivityIndicator
            size="small"
            color={theme.colors.blackContour}
            style={styles.spinner}
          />
          <Text style={styles.statusText} accessibilityLiveRegion="polite">
            {state.statusMessage}
          </Text>
        </Animated.View>
      </View>

      {/* Rodapé do App */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {state.version} • Culinária Acessível TCC
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.secondary, // Fundo Laranja Vivo #F57820
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  mascotContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
    zIndex: 10,
  },

  /* CHAPÉU DE COZINHEIRO MINIMALISTA (Fiel à Logo tempera.jpg) */
  chefHatWrapper: {
    alignItems: 'center',
    marginBottom: -14,
    zIndex: 20,
  },
  chefHatTopCloudMinimal: {
    width: 78,
    height: 44,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
    overflow: 'hidden',
  },
  hatMinimalAccentLine: {
    width: 20,
    height: 14,
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    borderColor: theme.colors.blackContour,
    borderBottomLeftRadius: 10,
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  chefHatBaseBandMinimal: {
    width: 62,
    height: 15,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -5,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 4,
    zIndex: 15,
  },

  /* CABEÇA DO NANO (Pintinho Amarelo Tempera #FED74C) */
  nanoHead: {
    width: 145,
    height: 118,
    backgroundColor: theme.colors.primary, // Amarelo Tempera
    borderRadius: 60,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 18,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },

  /* Bochechas Rosadinhas Fofas */
  cheekLeft: {
    position: 'absolute',
    left: 14,
    top: 54,
    width: 16,
    height: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 120, 32, 0.4)',
  },
  cheekRight: {
    position: 'absolute',
    right: 14,
    top: 54,
    width: 16,
    height: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 120, 32, 0.4)',
  },

  /* OLHOS DO NANO (Arch/Dome com Brilho Branco) */
  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 72,
    marginBottom: 4,
    zIndex: 10,
  },
  eyeDome: {
    width: 26,
    height: 28,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 4,
    paddingRight: 4,
  },
  eyeReflection: {
    width: 8,
    height: 8,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 4,
  },
  rightEyeSlot: {
    width: 26,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightEyeAbsolute: {
    position: 'absolute',
  },
  winkEyeArc: {
    width: 26,
    height: 14,
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    borderWidth: 4,
    borderColor: theme.colors.blackContour,
    borderBottomWidth: 0,
    backgroundColor: 'transparent',
    marginTop: 4,
  },

  /* BICO EM LOSANGO (Diamond Beak) */
  diamondBeak: {
    width: 18,
    height: 18,
    backgroundColor: theme.colors.secondary, // Laranja Vivo #F57820
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
    marginTop: 2,
  },

  /* TÍTULO E DESTAQUE MARCA */
  brandBlock: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  titleBadge: {
    backgroundColor: theme.colors.primary, // Amarelo Tempera
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: theme.spacing.sm,
  },
  brandTitle: {
    fontSize: theme.typography.sizes.display,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    letterSpacing: 1,
  },
  brandTagline: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.whiteChef,
    textAlign: 'center',
    maxWidth: 260,
    textShadowColor: theme.colors.blackContour,
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },

  /* CARD DE STATUS */
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.whiteChef,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.pill,
    borderWidth: theme.borders.medium,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  spinner: {
    marginRight: theme.spacing.sm,
  },
  statusText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.blackContour,
    fontWeight: theme.typography.weights.bold,
  },
  footer: {
    paddingBottom: theme.spacing.md,
  },
  footerText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.whiteChef,
    fontWeight: theme.typography.weights.medium,
    textAlign: 'center',
  },
});

export default SplashScreen;
