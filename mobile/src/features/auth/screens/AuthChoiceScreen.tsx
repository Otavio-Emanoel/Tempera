import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  Easing,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';

interface AuthChoiceScreenProps {
  onNavigateToLogin?: () => void;
  onNavigateToRegister?: () => void;
  onNavigateToGuest?: () => void;
}

export const AuthChoiceScreen: React.FC<AuthChoiceScreenProps> = ({
  onNavigateToLogin,
  onNavigateToRegister,
  onNavigateToGuest,
}) => {
  // 1. Animações de Entrada Escalonadas (Staggered Entrance)
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const nanoEntranceY = useRef(new Animated.Value(-60)).current;
  const nanoEntranceScale = useRef(new Animated.Value(0.6)).current;

  const cardEntranceY = useRef(new Animated.Value(80)).current;
  const cardEntranceScale = useRef(new Animated.Value(0.92)).current;
  const cardFadeAnim = useRef(new Animated.Value(0)).current;

  // 2. Animação Interativa do Nano (Riso / Risada ao Tocar)
  const nanoLaughRotate = useRef(new Animated.Value(0)).current; // -1 a +1 (-14deg a +14deg)
  const nanoLaughScale = useRef(new Animated.Value(1)).current;
  const nanoEyeScaleY = useRef(new Animated.Value(1)).current; // 1.0 = aberto, 0.1 = piscando de riso
  const laughBadgeY = useRef(new Animated.Value(0)).current;
  const laughBadgeOpacity = useRef(new Animated.Value(0)).current;
  const [laughText, setLaughText] = useState('✨ Haha! 💛');

  // 3. Animações Interativas dos Botões (Física Neo-Brutalism ao Pressionar/Segurar)
  const primaryBtnTranslateY = useRef(new Animated.Value(0)).current;
  const primaryBtnTranslateX = useRef(new Animated.Value(0)).current;
  const primaryBtnScale = useRef(new Animated.Value(1)).current;
  const primaryArrowX = useRef(new Animated.Value(0)).current;

  const secondaryBtnTranslateY = useRef(new Animated.Value(0)).current;
  const secondaryBtnTranslateX = useRef(new Animated.Value(0)).current;
  const secondaryBtnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrada Fluida em Cascata (Hero -> Mascote -> Card de Ações)
    Animated.sequence([
      Animated.parallel([
        Animated.timing(screenFadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(nanoEntranceY, {
          toValue: 0,
          friction: 6,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.spring(nanoEntranceScale, {
          toValue: 1,
          friction: 5,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(cardFadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(cardEntranceY, {
          toValue: 0,
          friction: 7,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.spring(cardEntranceScale, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  // Interação ao Tocar no Nano Mascote: Ele dá uma risadinha carismática!
  const handleNanoPress = () => {
    const laughs = ['✨ Haha! 💛', '🍳 Huuum! 😋', '👨‍🍳 Vamos cozinhar! 🎉', '🐥 Piu piu! ✨'];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);

    // Reseta badge de risada
    laughBadgeY.setValue(0);
    laughBadgeOpacity.setValue(1);

    Animated.parallel([
      // Flutuação e fade out do texto de risada
      Animated.sequence([
        Animated.timing(laughBadgeY, {
          toValue: -32,
          duration: 750,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(laughBadgeOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]),
      // Balanço de risada do corpo
      Animated.sequence([
        Animated.timing(nanoLaughScale, { toValue: 1.22, duration: 110, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.0, duration: 120, useNativeDriver: true }),
      ]),
      // Balanço da cabeça
      Animated.sequence([
        Animated.timing(nanoLaughRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -1, duration: 110, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0.6, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -0.6, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0, duration: 80, useNativeDriver: true }),
      ]),
      // Olhinhos piscando de alegria
      Animated.sequence([
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 80, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 1.0, duration: 110, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 80, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 1.0, duration: 110, useNativeDriver: true }),
      ]),
    ]).start();
  };

  // Interação dos Botões (Press In / Press Out com efeito físico de afundar a sombra)
  const handlePrimaryPressIn = () => {
    Animated.parallel([
      Animated.timing(primaryBtnTranslateY, { toValue: 4, duration: 70, useNativeDriver: true }),
      Animated.timing(primaryBtnTranslateX, { toValue: 4, duration: 70, useNativeDriver: true }),
      Animated.timing(primaryBtnScale, { toValue: 0.97, duration: 70, useNativeDriver: true }),
      Animated.timing(primaryArrowX, { toValue: 6, duration: 90, useNativeDriver: true }),
    ]).start();
  };

  const handlePrimaryPressOut = () => {
    Animated.parallel([
      Animated.spring(primaryBtnTranslateY, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.spring(primaryBtnTranslateX, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.spring(primaryBtnScale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.spring(primaryArrowX, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
    ]).start();
  };

  const handleSecondaryPressIn = () => {
    Animated.parallel([
      Animated.timing(secondaryBtnTranslateY, { toValue: 4, duration: 70, useNativeDriver: true }),
      Animated.timing(secondaryBtnTranslateX, { toValue: 4, duration: 70, useNativeDriver: true }),
      Animated.timing(secondaryBtnScale, { toValue: 0.97, duration: 70, useNativeDriver: true }),
    ]).start();
  };

  const handleSecondaryPressOut = () => {
    Animated.parallel([
      Animated.spring(secondaryBtnTranslateY, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.spring(secondaryBtnTranslateX, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.spring(secondaryBtnScale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
    ]).start();
  };

  const handleRegisterPress = () => {
    if (onNavigateToRegister) {
      onNavigateToRegister();
    } else {
      Alert.alert(
        'Criar Minha Conta',
        'Você selecionou a opção de Cadastro! Em breve o formulário completo estará conectado.'
      );
    }
  };

  const handleLoginPress = () => {
    if (onNavigateToLogin) {
      onNavigateToLogin();
    } else {
      Alert.alert(
        'Já tenho uma conta (Login)',
        'Você selecionou a opção de Login! Em breve a tela de login estará conectada.'
      );
    }
  };

  const nanoRotateDeg = nanoLaughRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  return (
    <SafeAreaView
      style={styles.container}
      accessibilityRole="header"
      accessibilityLabel="Tela de Seleção de Autenticação do Tempera"
    >
      <StatusBar style="dark" backgroundColor={theme.colors.background} />

      <Animated.View style={[styles.content, { opacity: screenFadeAnim }]}>
        {/* HERO SECTION COM MASCOTE INTERATIVO */}
        <Animated.View
          style={[
            styles.heroSection,
            {
              transform: [
                { translateY: nanoEntranceY },
                { scale: nanoEntranceScale },
              ],
            },
          ]}
        >
          {/* Badge Flutuante de Risada quando clica no Nano */}
          <Animated.View
            style={[
              styles.laughBadge,
              {
                opacity: laughBadgeOpacity,
                transform: [{ translateY: laughBadgeY }],
              },
            ]}
          >
            <Text style={styles.laughBadgeText}>{laughText}</Text>
          </Animated.View>

          {/* AVATAR NANO CLICÁVEL COM REAÇÃO DE RISO */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleNanoPress}
            accessibilityRole="button"
            accessibilityLabel="Toque no mascote Nano para fazê-lo rir"
          >
            <Animated.View
              style={[
                styles.nanoBadgeContainer,
                {
                  transform: [
                    { scale: nanoLaughScale },
                    { rotate: nanoRotateDeg },
                  ],
                },
              ]}
            >
              <View style={styles.miniHatTop} />
              <View style={styles.miniHatBase} />
              <View style={styles.nanoFaceMini}>
                <View style={styles.eyesRowMini}>
                  <Animated.View
                    style={[
                      styles.eyeMini,
                      { transform: [{ scaleY: nanoEyeScaleY }] },
                    ]}
                  >
                    <View style={styles.eyeReflectionMini} />
                  </Animated.View>
                  <Animated.View
                    style={[
                      styles.eyeMini,
                      { transform: [{ scaleY: nanoEyeScaleY }] },
                    ]}
                  >
                    <View style={styles.eyeReflectionMini} />
                  </Animated.View>
                </View>
                <View style={styles.beakMini} />
              </View>
            </Animated.View>
          </TouchableOpacity>

          <View style={styles.titleBadge}>
            <Text style={styles.brandTitle}>Tempera</Text>
          </View>

          <Text style={styles.welcomeHeading}>Sua cozinha inteligente</Text>
          <Text style={styles.welcomeSubtitle}>
            Acesse receitas por IA, comando de voz e navegação por gestos.
          </Text>
        </Animated.View>

        {/* CARD PRINCIPAL DE AÇÕES (COM ANIMAÇÃO E INTERAÇÃO NOS BOTÕES) */}
        <Animated.View
          style={[
            styles.actionCard,
            {
              opacity: cardFadeAnim,
              transform: [
                { translateY: cardEntranceY },
                { scale: cardEntranceScale },
              ],
            },
          ]}
        >
          <Text style={styles.actionTitle}>Como deseja começar?</Text>

          {/* BOTÃO 1: CRIAR CONTA (Com compressão e recuo físico estilo Neo-Brutalism) */}
          <TouchableOpacity
            activeOpacity={1}
            onPressIn={handlePrimaryPressIn}
            onPressOut={handlePrimaryPressOut}
            onPress={handleRegisterPress}
            accessibilityRole="button"
            accessibilityLabel="Criar minha conta"
          >
            <Animated.View
              style={[
                styles.primaryButton,
                {
                  transform: [
                    { translateY: primaryBtnTranslateY },
                    { translateX: primaryBtnTranslateX },
                    { scale: primaryBtnScale },
                  ],
                },
              ]}
            >
              <Text style={styles.primaryButtonText}>Criar minha conta</Text>
              <Animated.View
                style={[
                  styles.buttonArrowBadge,
                  { transform: [{ translateX: primaryArrowX }] },
                ]}
              >
                <Text style={styles.buttonArrowText}>→</Text>
              </Animated.View>
            </Animated.View>
          </TouchableOpacity>

          {/* BOTÃO 2: FAZER LOGIN (Já tenho conta) */}
          <TouchableOpacity
            activeOpacity={1}
            onPressIn={handleSecondaryPressIn}
            onPressOut={handleSecondaryPressOut}
            onPress={handleLoginPress}
            accessibilityRole="button"
            accessibilityLabel="Já tenho uma conta"
          >
            <Animated.View
              style={[
                styles.secondaryButton,
                {
                  transform: [
                    { translateY: secondaryBtnTranslateY },
                    { translateX: secondaryBtnTranslateX },
                    { scale: secondaryBtnScale },
                  ],
                },
              ]}
            >
              <Text style={styles.secondaryButtonText}>Já tenho uma conta (Login)</Text>
            </Animated.View>
          </TouchableOpacity>

          {/* VISITANTE */}
          {onNavigateToGuest && (
            <TouchableOpacity
              style={styles.guestButton}
              activeOpacity={0.7}
              onPress={onNavigateToGuest}
              accessibilityRole="button"
              accessibilityLabel="Explorar como visitante"
            >
              <Text style={styles.guestButtonText}>Explorar como visitante</Text>
            </TouchableOpacity>
          )}
        </Animated.View>

        {/* RODAPÉ */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            TCC • Culinária Acessível com Inteligência Artificial
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  /* HERO SECTION */
  heroSection: {
    alignItems: 'center',
    marginTop: theme.spacing.xl,
    width: '100%',
  },
  laughBadge: {
    position: 'absolute',
    top: -24,
    backgroundColor: theme.colors.blackContour,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 50,
  },
  laughBadgeText: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.bold,
    fontSize: theme.typography.sizes.xs,
  },

  /* MINI NANO AVATAR */
  nanoBadgeContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  miniHatTop: {
    width: 52,
    height: 28,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  miniHatBase: {
    width: 42,
    height: 10,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -4,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 3,
    zIndex: 10,
  },
  nanoFaceMini: {
    width: 82,
    height: 66,
    backgroundColor: theme.colors.primary,
    borderRadius: 33,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  eyesRowMini: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 38,
    marginBottom: 2,
  },
  eyeMini: {
    width: 14,
    height: 15,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    alignItems: 'flex-end',
    paddingTop: 2,
    paddingRight: 2,
  },
  eyeReflectionMini: {
    width: 4,
    height: 4,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 2,
  },
  beakMini: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  /* TÍTULO E BOAS-VINDAS */
  titleBadge: {
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  brandTitle: {
    fontSize: theme.typography.sizes.xxl,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.whiteChef,
    letterSpacing: 1,
  },
  welcomeHeading: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  welcomeSubtitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 20,
  },

  /* ACTION CARD */
  actionCard: {
    width: '100%',
    backgroundColor: theme.colors.whiteChef,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    marginBottom: theme.spacing.md,
  },
  actionTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },

  /* BOTÃO PRINCIPAL */
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginBottom: theme.spacing.md,
    minHeight: 58,
  },
  primaryButtonText: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  buttonArrowBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonArrowText: {
    color: theme.colors.whiteChef,
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    marginTop: -2,
  },

  /* BOTÃO SECUNDÁRIO */
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.whiteChef,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    minHeight: 56,
  },
  secondaryButtonText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },

  guestButton: {
    marginTop: theme.spacing.md,
    alignItems: 'center',
    paddingVertical: theme.spacing.xs,
  },
  guestButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
    textDecorationLine: 'underline',
  },

  footer: {
    paddingBottom: theme.spacing.xs,
  },
  footerText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    fontWeight: theme.typography.weights.medium,
    textAlign: 'center',
  },
});

export default AuthChoiceScreen;
