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

  // Animações de entrada e pulso da marca Tempera
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Animação fluida de surgimento
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.4)),
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start();

    // 2. Animação de pulso contínuo no mascote
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // 3. Simulação da sequência de carregamento do app (assets, voz, firebase token)
    const timer1 = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        statusMessage: 'Preparando motor de voz e gestos...',
      }));
    }, 1000);

    const timer2 = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        statusMessage: 'Carregando suas preferências culinárias...',
      }));
    }, 1800);

    const timerFinish = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        isReady: true,
        statusMessage: 'Tudo pronto!',
      }));

      if (onInitializationComplete) {
        onInitializationComplete();
      }
    }, 2800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timerFinish);
      pulseLoop.stop();
    };
  }, []);

  return (
    <SafeAreaView
      style={styles.container}
      accessibilityRole="header"
      accessibilityLabel="Tela de Splash do Tempera"
    >
      <StatusBar style="light" backgroundColor={theme.colors.secondary} />

      {/* Área Central Principal */}
      <View style={styles.mainContent}>
        {/* Mascote Pintinho Cozinheiro (Ícone Estilizado em SVG/CSS Neo-Brutalism) */}
        <Animated.View
          style={[
            styles.mascotWrapper,
            {
              opacity: fadeAnim,
              transform: [{ scale: Animated.multiply(scaleAnim, pulseAnim) }],
            },
          ]}
        >
          {/* Chapéu de Cozinheiro (Branco Chef) */}
          <View style={styles.chefHat}>
            <View style={styles.chefHatTop} />
            <View style={styles.chefHatBase} />
          </View>

          {/* Rostinho Pintinho Amarelo Tempera com Contorno Preto */}
          <View style={styles.chickFace}>
            {/* Olhinhos Pretos com Brilho Branco */}
            <View style={styles.eyesRow}>
              <View style={styles.eye}>
                <View style={styles.eyeReflection} />
              </View>
              <View style={styles.eye}>
                <View style={styles.eyeReflection} />
              </View>
            </View>

            {/* Bico Laranja Vivo */}
            <View style={styles.beak} />
          </View>
        </Animated.View>

        {/* Título e Tagline com Tipografia Neo-Brutalism */}
        <Animated.View
          style={[
            styles.brandBlock,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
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
        <Animated.View style={[styles.statusCard, { opacity: fadeAnim }]}>
          <ActivityIndicator
            size="small"
            color={theme.colors.blackContour}
            style={styles.spinner}
          />
          <Text
            style={styles.statusText}
            accessibilityLiveRegion="polite"
          >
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
  mascotWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
  },
  // Chapéu do Cozinheiro (Branco Chef)
  chefHat: {
    alignItems: 'center',
    marginBottom: -12,
    zIndex: 10,
  },
  chefHatTop: {
    width: 68,
    height: 38,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 20,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
  },
  chefHatBase: {
    width: 52,
    height: 14,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -8,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 4,
  },
  // Rostinho do Pintinho (Amarelo Tempera #FED74C)
  chickFace: {
    width: 120,
    height: 100,
    backgroundColor: theme.colors.primary, // Amarelo Tempera
    borderRadius: 50,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: theme.spacing.xs,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 58,
    marginBottom: 6,
  },
  eye: {
    width: 20,
    height: 22,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 11,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 3,
    paddingRight: 3,
  },
  eyeReflection: {
    width: 6,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 3,
  },
  beak: {
    width: 16,
    height: 16,
    backgroundColor: theme.colors.secondary, // Laranja Vivo
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
    marginTop: 2,
  },
  // Título e Destaque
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
  // Status de Carregamento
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
