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
  const mascotDropYAnim = useRef(new Animated.Value(-340)).current; // Trajetória Y (vem do topo)
  const mascotRushXAnim = useRef(new Animated.Value(-260)).current; // Trajetória X (vem da lateral esquerda)
  const mascotLeanAnim = useRef(new Animated.Value(-20)).current; // Inclinação do corpo ao correr
  const mascotScaleAnim = useRef(new Animated.Value(0.75)).current; // Escala fluida
  const mascotFadeAnim = useRef(new Animated.Value(0)).current; // Opacidade inicial

  const brandFadeAnim = useRef(new Animated.Value(0)).current; // Aparição da marca
  const brandScaleAnim = useRef(new Animated.Value(0.85)).current;

  const hatTiltAnim = useRef(new Animated.Value(1)).current; // Chapéu inclinado (-16deg)
  const headWiggleAnim = useRef(new Animated.Value(0)).current; // Balanço da cabeça ao finalizar
  const idleFloatAnim = useRef(new Animated.Value(0)).current; // Flutuação suave contínua
  const sweatFadeAnim = useRef(new Animated.Value(1)).current; // Gotinha de suor de apressado

  // Animação fluida dos Olhos (ScaleY: 0.1 = Olho Fechado, 1.0 = Olho Aberto)
  const leftEyeScaleY = useRef(new Animated.Value(0.1)).current; // Começa fechado na corrida
  const rightEyeScaleY = useRef(new Animated.Value(0.1)).current; // Começa fechado na corrida

  useEffect(() => {
    let blinkInterval: NodeJS.Timeout;

    // 1. Animação de Entrada: Nano vem correndo da lateral com olhos fechados (scaleY: 0.1)
    Animated.parallel([
      Animated.timing(mascotFadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),

      // Trajetória X (Lateral -260 -> overshoot +25 -> 0)
      Animated.sequence([
        Animated.timing(mascotRushXAnim, {
          toValue: 25,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mascotRushXAnim, {
          toValue: -6,
          duration: 380,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotRushXAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Trajetória Y (Topo -340 -> overshoot +28 -> 0)
      Animated.sequence([
        Animated.timing(mascotDropYAnim, {
          toValue: 28,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mascotDropYAnim, {
          toValue: -6,
          duration: 380,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotDropYAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Inclinação de corrida do corpo
      Animated.sequence([
        Animated.timing(mascotLeanAnim, {
          toValue: 8,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mascotLeanAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Escala durante a corrida e freada
      Animated.sequence([
        Animated.timing(mascotScaleAnim, {
          toValue: 1.08,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mascotScaleAnim, {
          toValue: 0.96,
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

      // Chapéu inclinado
      Animated.timing(hatTiltAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. Aterrissagem: Animação dos olhos ABRINDO suavemente (scaleY 0.1 -> 1.0)
      Animated.parallel([
        Animated.timing(leftEyeScaleY, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
        Animated.timing(rightEyeScaleY, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
        Animated.timing(sweatFadeAnim, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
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
      ]).start(() => {
        // 3. Enquanto carrega: Nano pisca os olhos de vez em quando
        const triggerBlink = () => {
          Animated.sequence([
            // Fecha os dois olhos suavemente
            Animated.parallel([
              Animated.timing(leftEyeScaleY, {
                toValue: 0.1,
                duration: 80,
                useNativeDriver: true,
              }),
              Animated.timing(rightEyeScaleY, {
                toValue: 0.1,
                duration: 80,
                useNativeDriver: true,
              }),
            ]),
            Animated.delay(70),
            // Abre os dois olhos suavemente
            Animated.parallel([
              Animated.timing(leftEyeScaleY, {
                toValue: 1,
                duration: 110,
                useNativeDriver: true,
              }),
              Animated.timing(rightEyeScaleY, {
                toValue: 1,
                duration: 110,
                useNativeDriver: true,
              }),
            ]),
          ]).start();
        };

        // Piscada de Wink charmosa inicial
        setTimeout(() => {
          Animated.sequence([
            Animated.timing(rightEyeScaleY, {
              toValue: 0.1,
              duration: 90,
              useNativeDriver: true,
            }),
            Animated.delay(180),
            Animated.timing(rightEyeScaleY, {
              toValue: 1,
              duration: 110,
              useNativeDriver: true,
            }),
          ]).start();
        }, 600);

        // Loop de piscadas naturais a cada ~1.8s enquanto carrega
        blinkInterval = setInterval(() => {
          triggerBlink();
        }, 1800);
      });
    });

    // 4. Flutuação idle leve do mascote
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

    // 5. Etapas de carregamento do app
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
      // Cancela o loop de piscar para travar o olho aberto
      if (blinkInterval) {
        clearInterval(blinkInterval);
      }

      setState((prev) => ({
        ...prev,
        isReady: true,
        statusMessage: 'Tudo pronto!',
      }));

      // 6. Fim do Carregamento: Olhos ABERTOS bem despertos, balanço de cabeça e chapéu reto!
      Animated.parallel([
        // Garante os olhos 100% abertos e radiantes
        Animated.timing(leftEyeScaleY, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(rightEyeScaleY, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        // Chapéu desentorta
        Animated.spring(hatTiltAnim, {
          toValue: 0,
          friction: 6,
          tension: 85,
          useNativeDriver: true,
        }),
        // Nano balança a cabeça de um lado para o outro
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
        // Aguarda 1s (1000ms) após concluir o carregamento e animações do Nano
        setTimeout(() => {
          if (onInitializationComplete) {
            onInitializationComplete();
          }
        }, 1000);
      });
    }, 3600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timerFinish);
      if (blinkInterval) {
        clearInterval(blinkInterval);
      }
      idleLoop.stop();
    };
  }, []);

  // Interpolações de animação
  const floatY = idleFloatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });

  const bodyRotation = mascotLeanAnim.interpolate({
    inputRange: [-30, 0, 30],
    outputRange: ['-30deg', '0deg', '30deg'],
  });

  const hatRotation = hatTiltAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-16deg'],
  });

  const hatTranslateX = hatTiltAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -9],
  });

  const headRotation = headWiggleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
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
        {/* Mascote Nano (Vem correndo da lateral com olhos fechados e expressão apressada) */}
        <Animated.View
          style={[
            styles.mascotContainer,
            {
              opacity: mascotFadeAnim,
              transform: [
                { translateX: mascotRushXAnim },
                { translateY: Animated.add(mascotDropYAnim, floatY) },
                { rotate: bodyRotation },
                { scale: mascotScaleAnim },
              ],
            },
          ]}
        >
          {/* Chapéu de Cozinheiro Puffy (Toque Blanche Oficial tempera.jpg) */}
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
            {/* Topo Volumoso do Chapéu com Nuvens e Dobras de Pano */}
            <View style={styles.chefHatToqueContainer}>
              {/* Silhueta Puffy Externa */}
              <View style={styles.toquePuffLeft} />
              <View style={styles.toquePuffCenter} />
              <View style={styles.toquePuffRight} />

              {/* Linhas de Dobra Internas Marcantes (Fiel à logo tempera.jpg) */}
              <View style={styles.toqueCenterFoldLine} />
              <View style={styles.toqueLeftFoldLine} />
              <View style={styles.toqueRightFoldLine} />
            </View>

            {/* Faixa Base do Chapéu (Borda do Cozinheiro) */}
            <View style={styles.chefHatBaseBand} />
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
            {/* Gotinha de Suor de Apressado na lateral da cabeça */}
            <Animated.View
              style={[
                styles.sweatDrop,
                { opacity: sweatFadeAnim },
              ]}
            >
              <View style={styles.sweatDropInner} />
            </Animated.View>

            {/* Bochechas Rosadinhas */}
            <View style={styles.cheekLeft} />
            <View style={styles.cheekRight} />

            {/* OLHOS DO NANO: Animação fluida por scaleY (Piscadas, Wink e Olhos Abertos) */}
            <View style={styles.eyesRow}>
              {/* Olho Esquerdo Animado */}
              <Animated.View
                style={[
                  styles.eyeDome,
                  { transform: [{ scaleY: leftEyeScaleY }] },
                ]}
              >
                <View style={styles.eyeReflection} />
              </Animated.View>

              {/* Olho Direito Animado */}
              <Animated.View
                style={[
                  styles.eyeDome,
                  { transform: [{ scaleY: rightEyeScaleY }] },
                ]}
              >
                <View style={styles.eyeReflection} />
              </Animated.View>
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

  /* CHAPÉU DE COZINHEIRO OFICIAL (TOQUE BLANCHE tempera.jpg) */
  chefHatWrapper: {
    alignItems: 'center',
    marginBottom: -16,
    zIndex: 20,
  },
  chefHatToqueContainer: {
    width: 96,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toquePuffCenter: {
    position: 'absolute',
    top: 0,
    width: 64,
    height: 50,
    borderRadius: 28,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
  },
  toquePuffLeft: {
    position: 'absolute',
    left: 2,
    bottom: 2,
    width: 48,
    height: 44,
    borderRadius: 24,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
  },
  toquePuffRight: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 48,
    height: 44,
    borderRadius: 24,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
  },

  /* Dobras internas do pano do chapéu da logo tempera.jpg */
  toqueCenterFoldLine: {
    position: 'absolute',
    top: 14,
    width: 24,
    height: 16,
    borderBottomWidth: 3,
    borderColor: theme.colors.blackContour,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: 'transparent',
  },
  toqueLeftFoldLine: {
    position: 'absolute',
    bottom: 12,
    left: 22,
    width: 14,
    height: 20,
    borderLeftWidth: 3,
    borderColor: theme.colors.blackContour,
    borderBottomLeftRadius: 8,
    backgroundColor: 'transparent',
  },
  toqueRightFoldLine: {
    position: 'absolute',
    bottom: 12,
    right: 22,
    width: 14,
    height: 20,
    borderRightWidth: 3,
    borderColor: theme.colors.blackContour,
    borderBottomRightRadius: 8,
    backgroundColor: 'transparent',
  },

  chefHatBaseBand: {
    width: 68,
    height: 18,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -7,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 5,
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

  /* Gotinha de Suor de Apressado */
  sweatDrop: {
    position: 'absolute',
    top: 14,
    right: 18,
    width: 12,
    height: 16,
    zIndex: 30,
  },
  sweatDropInner: {
    width: 12,
    height: 12,
    backgroundColor: '#38BDF8', // Azul suor claro
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    transform: [{ rotate: '-45deg' }],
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

  /* OLHOS DO NANO: Arch/Dome com animação fluida por scaleY */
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
