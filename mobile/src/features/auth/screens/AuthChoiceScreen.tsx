import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  Easing,
  PanResponder,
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

  // 2. INTERAÇÃO DRAGGABLE ELÁSTICA (PAN RESPONDER COM REBOUND EM MOLA)
  // Gestos de arrastar/esticar o Card Principal
  const cardPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const cardPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        cardPan.setValue({
          x: gestureState.dx * 0.35, // Resistência elástica
          y: gestureState.dy * 0.35,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(cardPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 80,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // Gestos de arrastar/esticar o Botão de Cadastro
  const btn1Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn1PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        btn1Pan.setValue({
          x: gestureState.dx * 0.4,
          y: gestureState.dy * 0.4,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(btn1Pan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // Gestos de arrastar/esticar o Botão de Login
  const btn2Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn2PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        btn2Pan.setValue({
          x: gestureState.dx * 0.4,
          y: gestureState.dy * 0.4,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(btn2Pan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // 3. ANIMAÇÃO EXPANDIDA DO NANO RINDO + LÁGRIMAS DE RISO (🤣)
  const nanoLaughRotate = useRef(new Animated.Value(0)).current;
  const nanoLaughScale = useRef(new Animated.Value(1)).current;
  const nanoEyeScaleY = useRef(new Animated.Value(1)).current;
  const laughBadgeY = useRef(new Animated.Value(0)).current;
  const laughBadgeOpacity = useRef(new Animated.Value(0)).current;
  const tearProgressAnim = useRef(new Animated.Value(0)).current;
  const tearOpacityAnim = useRef(new Animated.Value(0)).current;
  const [laughText, setLaughText] = useState('🤣 HAHAHAHA!! 💙');

  // Animações dos Botões no Toque
  const primaryBtnScale = useRef(new Animated.Value(1)).current;
  const primaryArrowX = useRef(new Animated.Value(0)).current;
  const secondaryBtnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrada Fluida em Cascata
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

  // GARGALHADA PROLONGADA DO NANO COM LÁGRIMAS DE RISO 🤣
  const handleNanoPress = () => {
    const laughs = [
      '🤣 HAHAHAHA!! 💙',
      '😂 Rindo até chorar!! 🐥',
      '🍳 Huuum! Kkkkk! 😋',
      '👨‍🍳 Hahaha! Vamos lá! 🎉',
    ];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);

    // Reseta badges e lágrimas
    laughBadgeY.setValue(0);
    laughBadgeOpacity.setValue(1);
    tearProgressAnim.setValue(0);

    Animated.parallel([
      // 1. Badge de texto flutuando e sumindo
      Animated.sequence([
        Animated.timing(laughBadgeY, {
          toValue: -38,
          duration: 1800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(laughBadgeOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),

      // 2. LÁGRIMAS DE RISO ESPIRRANDO DOS OLHOS DO NANO 🤣
      Animated.sequence([
        Animated.timing(tearOpacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(tearProgressAnim, { toValue: 1, duration: 1200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(tearOpacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        // Segunda onda de lágrimas
        Animated.timing(tearProgressAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.timing(tearOpacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(tearProgressAnim, { toValue: 1, duration: 1000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(tearOpacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),

      // 3. Gargalhada e pulos do corpo (mais longa ~2.6s)
      Animated.sequence([
        Animated.timing(nanoLaughScale, { toValue: 1.25, duration: 140, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.93, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.18, duration: 140, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.96, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.10, duration: 140, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.98, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.0, duration: 200, useNativeDriver: true }),
      ]),

      // 4. Balanço da cabeça rindo sem parar
      Animated.sequence([
        Animated.timing(nanoLaughRotate, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -1, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0.9, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -0.9, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0.6, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -0.6, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0, duration: 120, useNativeDriver: true }),
      ]),

      // 5. Piscadas intensas de gargalhada (olhos fechando de tanto rir)
      Animated.sequence([
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 1.0, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 1.0, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoEyeScaleY, { toValue: 1.0, duration: 120, useNativeDriver: true }),
      ]),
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

  // Interpolações de arrastar e esticar o Card
  const cardRotate = cardPan.x.interpolate({
    inputRange: [-120, 0, 120],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  const cardStretchX = cardPan.x.interpolate({
    inputRange: [-150, 0, 150],
    outputRange: [1.08, 1.0, 1.08],
  });

  const cardStretchY = cardPan.y.interpolate({
    inputRange: [-150, 0, 150],
    outputRange: [1.08, 1.0, 1.08],
  });

  // Interpolações de arrastar os botões
  const btn1Rotate = btn1Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-8deg', '0deg', '8deg'],
  });

  const btn2Rotate = btn2Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-8deg', '0deg', '8deg'],
  });

  // Interpolação das Lágrimas de Riso (🤣)
  const leftTearX = tearProgressAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -20, -28],
  });
  const leftTearY = tearProgressAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -4, 20],
  });

  const rightTearX = tearProgressAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 20, 28],
  });
  const rightTearY = tearProgressAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -4, 20],
  });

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

          {/* AVATAR NANO CLICÁVEL COM REAÇÃO DE RISO E LÁGRIMAS */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleNanoPress}
            accessibilityRole="button"
            accessibilityLabel="Toque no mascote Nano para fazê-lo dar uma gargalhada"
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

              {/* Cabeça com Lágrimas de Riso Espirrando */}
              <View style={styles.nanoFaceMini}>
                {/* Lágrima Esquerda */}
                <Animated.View
                  style={[
                    styles.tearLeft,
                    {
                      opacity: tearOpacityAnim,
                      transform: [
                        { translateX: leftTearX },
                        { translateY: leftTearY },
                      ],
                    },
                  ]}
                >
                  <View style={styles.tearDropInner} />
                </Animated.View>

                {/* Lágrima Direita */}
                <Animated.View
                  style={[
                    styles.tearRight,
                    {
                      opacity: tearOpacityAnim,
                      transform: [
                        { translateX: rightTearX },
                        { translateY: rightTearY },
                      ],
                    },
                  ]}
                >
                  <View style={styles.tearDropInner} />
                </Animated.View>

                {/* Olhos Animados */}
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
            Toque no Nano ou mecha nos cards para interagir!
          </Text>
        </Animated.View>

        {/* CARD PRINCIPAL ARRASTÁVEL E ELÁSTICO (PAN RESPONDER) */}
        <Animated.View
          {...cardPanResponder.panHandlers}
          style={[
            styles.actionCard,
            {
              opacity: cardFadeAnim,
              transform: [
                { translateY: Animated.add(cardEntranceY, cardPan.y) },
                { translateX: cardPan.x },
                { rotate: cardRotate },
                { scaleX: cardStretchX },
                { scaleY: cardStretchY },
                { scale: cardEntranceScale },
              ],
            },
          ]}
        >
          <Text style={styles.actionTitle}>Como deseja começar?</Text>

          {/* BOTÃO 1: CRIAR CONTA (ARRASTÁVEL E PRESSIONÁVEL) */}
          <Animated.View
            {...btn1PanResponder.panHandlers}
            style={{
              transform: [
                { translateX: btn1Pan.x },
                { translateY: btn1Pan.y },
                { rotate: btn1Rotate },
              ],
            }}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleRegisterPress}
              accessibilityRole="button"
              accessibilityLabel="Criar minha conta"
            >
              <View style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Criar minha conta</Text>
                <View style={styles.buttonArrowBadge}>
                  <Text style={styles.buttonArrowText}>→</Text>
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* BOTÃO 2: FAZER LOGIN (ARRASTÁVEL E PRESSIONÁVEL) */}
          <Animated.View
            {...btn2PanResponder.panHandlers}
            style={{
              marginTop: theme.spacing.md,
              transform: [
                { translateX: btn2Pan.x },
                { translateY: btn2Pan.y },
                { rotate: btn2Rotate },
              ],
            }}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleLoginPress}
              accessibilityRole="button"
              accessibilityLabel="Já tenho uma conta"
            >
              <View style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Já tenho uma conta (Login)</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>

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
    marginTop: theme.spacing.lg,
    width: '100%',
  },
  laughBadge: {
    position: 'absolute',
    top: -26,
    backgroundColor: theme.colors.blackContour,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    zIndex: 50,
    borderWidth: 2,
    borderColor: theme.colors.primary,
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

  /* LÁGRIMAS DE RISO (🤣) */
  tearLeft: {
    position: 'absolute',
    top: 22,
    left: 10,
    zIndex: 40,
  },
  tearRight: {
    position: 'absolute',
    top: 22,
    right: 10,
    zIndex: 40,
  },
  tearDropInner: {
    width: 10,
    height: 12,
    backgroundColor: '#38BDF8',
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    transform: [{ rotate: '-45deg' }],
  },

  eyesRowMini: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 38,
    marginBottom: 2,
    zIndex: 10,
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

  /* ACTION CARD ARRASTÁVEL */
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
