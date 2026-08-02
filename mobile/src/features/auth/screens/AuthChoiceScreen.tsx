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
  Platform,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import { GuestWarningModal } from '../../../components/common/GuestWarningModal';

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
  const [isLaughing, setIsLaughing] = useState(false);
  const [laughText, setLaughText] = useState('🤣 HAHAHAHA!! 🐥💛');

  // Estado do Modal de Aviso para Entrar como Visitante / Sem Conta
  const [isGuestModalVisible, setIsGuestModalVisible] = useState(false);

  // 1. Animações de Entrada Escalonadas
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const nanoEntranceY = useRef(new Animated.Value(-60)).current;
  const nanoEntranceScale = useRef(new Animated.Value(0.6)).current;

  const cardEntranceY = useRef(new Animated.Value(80)).current;
  const cardEntranceScale = useRef(new Animated.Value(0.92)).current;
  const cardFadeAnim = useRef(new Animated.Value(0)).current;

  // Animações de Saída ao Clicar no Botão para Mudar de Tela
  const heroExitY = useRef(new Animated.Value(0)).current;
  const cardExitY = useRef(new Animated.Value(0)).current;

  // 2. Drag Handlers
  const cardPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const cardPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        cardPan.setValue({
          x: gestureState.dx * 0.22,
          y: gestureState.dy * 0.22,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(cardPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const titlePan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const titlePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        titlePan.setValue({
          x: gestureState.dx * 0.25,
          y: gestureState.dy * 0.25,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(titlePan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // Funções de Transição de Saída
  const handleExitAndNavigate = (target: 'register' | 'login' | 'guest') => {
    Animated.parallel([
      Animated.timing(screenFadeAnim, {
        toValue: 0,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.timing(heroExitY, {
        toValue: -90,
        duration: 380,
        easing: Easing.in(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(cardExitY, {
        toValue: 110,
        duration: 380,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (target === 'register' && onNavigateToRegister) {
        onNavigateToRegister();
      } else if (target === 'login' && onNavigateToLogin) {
        onNavigateToLogin();
      } else if (target === 'guest' && onNavigateToGuest) {
        onNavigateToGuest();
      }
    });
  };

  const handleRegisterPress = () => {
    handleExitAndNavigate('register');
  };

  const handleLoginPress = () => {
    handleExitAndNavigate('login');
  };

  const handleGuestClick = () => {
    setIsGuestModalVisible(true);
  };

  const handleConfirmGuest = () => {
    setIsGuestModalVisible(false);
    handleExitAndNavigate('guest');
  };

  // BOTÃO 1 (CADASTRO)
  const btn1Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn1Scale = useRef(new Animated.Value(1)).current;
  const btn1ArrowX = useRef(new Animated.Value(0)).current;
  const btn1ArrowScale = useRef(new Animated.Value(1)).current;

  const btn1PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.parallel([
          Animated.timing(btn1Scale, { toValue: 0.93, duration: 90, useNativeDriver: true }),
          Animated.timing(btn1ArrowX, { toValue: 12, duration: 100, useNativeDriver: true }),
          Animated.timing(btn1ArrowScale, { toValue: 1.3, duration: 100, useNativeDriver: true }),
        ]).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        btn1Pan.setValue({
          x: gestureState.dx * 0.35,
          y: gestureState.dy * 0.35,
        });
      },
      onPanResponderRelease: (evt, gestureState) => {
        const dragDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);

        Animated.parallel([
          Animated.spring(btn1Pan, { toValue: { x: 0, y: 0 }, friction: 4, tension: 90, useNativeDriver: true }),
          Animated.spring(btn1Scale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: true }),
          Animated.spring(btn1ArrowX, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
          Animated.spring(btn1ArrowScale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
        ]).start();

        if (dragDistance < 12) {
          handleRegisterPress();
        }
      },
    })
  ).current;

  // BOTÃO 2 (LOGIN)
  const btn2Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn2Scale = useRef(new Animated.Value(1)).current;

  const btn2PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.timing(btn2Scale, { toValue: 0.93, duration: 90, useNativeDriver: true }).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        btn2Pan.setValue({
          x: gestureState.dx * 0.35,
          y: gestureState.dy * 0.35,
        });
      },
      onPanResponderRelease: (evt, gestureState) => {
        const dragDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);

        Animated.parallel([
          Animated.spring(btn2Pan, { toValue: { x: 0, y: 0 }, friction: 4, tension: 90, useNativeDriver: true }),
          Animated.spring(btn2Scale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: true }),
        ]).start();

        if (dragDistance < 12) {
          handleLoginPress();
        }
      },
    })
  ).current;

  // BOTÃO 3 (ENTRAR SEM CONTA / VISITANTE)
  const btn3Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn3Scale = useRef(new Animated.Value(1)).current;

  const btn3PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.timing(btn3Scale, { toValue: 0.93, duration: 90, useNativeDriver: true }).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        btn3Pan.setValue({
          x: gestureState.dx * 0.35,
          y: gestureState.dy * 0.35,
        });
      },
      onPanResponderRelease: (evt, gestureState) => {
        const dragDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);

        Animated.parallel([
          Animated.spring(btn3Pan, { toValue: { x: 0, y: 0 }, friction: 4, tension: 90, useNativeDriver: true }),
          Animated.spring(btn3Scale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: true }),
        ]).start();

        if (dragDistance < 12) {
          handleGuestClick();
        }
      },
    })
  ).current;

  // 3. ANIMAÇÃO DE RISO DO NANO
  const nanoLaughRotate = useRef(new Animated.Value(0)).current;
  const nanoLaughScale = useRef(new Animated.Value(1)).current;
  const beakLaughScale = useRef(new Animated.Value(1)).current;
  const beakLaughRotate = useRef(new Animated.Value(0)).current;

  const laughBadgeY = useRef(new Animated.Value(0)).current;
  const laughBadgeOpacity = useRef(new Animated.Value(0)).current;
  const tearProgressAnim = useRef(new Animated.Value(0)).current;
  const tearOpacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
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

  const handleNanoPress = () => {
    const laughs = [
      '🤣 HAHAHAHA!! 🐥💛',
      '😂 Rindo até chorar!! 🐥',
      '🍳 Huuum! Kkkkk! 😋',
      '👨‍🍳 Hahaha! Vamos lá! 🎉',
      '🐥 Hahaha! Adoro isso! 😂',
      '🐥 Vamos cozinhar? 🍳',
      '🐥💛',
    ];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);

    setIsLaughing(true);

    laughBadgeY.setValue(0);
    laughBadgeOpacity.setValue(1);
    tearProgressAnim.setValue(0);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(laughBadgeY, {
          toValue: -42,
          duration: 2200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(laughBadgeOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(tearOpacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(tearProgressAnim, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(tearOpacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(tearProgressAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.timing(tearOpacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(tearProgressAnim, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(tearOpacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoLaughScale, { toValue: 1.25, duration: 140, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.93, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.18, duration: 140, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.96, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.10, duration: 140, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 0.98, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughScale, { toValue: 1.0, duration: 200, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(beakLaughScale, { toValue: 1.4, duration: 150, useNativeDriver: true }),
        Animated.timing(beakLaughRotate, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(beakLaughScale, { toValue: 1.1, duration: 800, useNativeDriver: true }),
        Animated.timing(beakLaughScale, { toValue: 1.35, duration: 600, useNativeDriver: true }),
        Animated.timing(beakLaughScale, { toValue: 1.0, duration: 300, useNativeDriver: true }),
        Animated.timing(beakLaughRotate, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoLaughRotate, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -1, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0.9, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -0.9, duration: 100, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0.6, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: -0.6, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoLaughRotate, { toValue: 0, duration: 120, useNativeDriver: true }),
      ]),
    ]).start(() => {
      setIsLaughing(false);
    });
  };

  // Interpolações
  const cardRotate = cardPan.x.interpolate({
    inputRange: [-120, 0, 120],
    outputRange: ['-8deg', '0deg', '8deg'],
  });
  const cardStretchX = cardPan.x.interpolate({
    inputRange: [-150, 0, 150],
    outputRange: [1.06, 1.0, 1.06],
  });
  const cardStretchY = cardPan.y.interpolate({
    inputRange: [-150, 0, 150],
    outputRange: [1.06, 1.0, 1.06],
  });

  const titleRotate = titlePan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  const btn1Rotate = btn1Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const btn2Rotate = btn2Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const btn3Rotate = btn3Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  const beakRotateDeg = beakLaughRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['35deg', '45deg', '55deg'],
  });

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

      {/* MODAL DE AVISO DE ENTRADA COMO VISITANTE / SEM CONTA */}
      <GuestWarningModal
        visible={isGuestModalVisible}
        onClose={() => setIsGuestModalVisible(false)} // Clicar fora APENAS FECHA
        onConfirm={handleConfirmGuest} // Clicar em "Entendi" ENTRA como visitante
      />

      <Animated.View style={[styles.content, { opacity: screenFadeAnim }]}>
        {/* HERO SECTION RESPONSIVA COM SAÍDA ANIMADA */}
        <Animated.View
          style={[
            styles.heroSection,
            {
              transform: [
                { translateY: Animated.add(nanoEntranceY, heroExitY) },
                { scale: nanoEntranceScale },
              ],
            },
          ]}
        >
          {/* Toast de Risada Flutuante */}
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

          {/* AVATAR NANO CLICÁVEL */}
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
                {/* Lágrimas de Riso */}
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

                {/* OLHOS DO NANO */}
                {isLaughing ? (
                  <View style={styles.eyesRowMini}>
                    <View style={styles.happyClosedEyeArc} />
                    <View style={styles.happyClosedEyeArc} />
                  </View>
                ) : (
                  <View style={styles.eyesRowMini}>
                    <View style={styles.eyeMini}>
                      <View style={styles.eyeReflectionMini} />
                    </View>
                    <View style={styles.eyeMini}>
                      <View style={styles.eyeReflectionMini} />
                    </View>
                  </View>
                )}

                {/* BICO EM LOSANGO */}
                <Animated.View
                  style={[
                    styles.beakMini,
                    {
                      transform: [
                        { rotate: beakRotateDeg },
                        { scale: beakLaughScale },
                      ],
                    },
                  ]}
                />
              </View>
            </Animated.View>
          </TouchableOpacity>

          {/* BADGE DO TÍTULO TEMPERA */}
          <Animated.View
            {...titlePanResponder.panHandlers}
            style={{
              zIndex: 30,
              transform: [
                { translateX: titlePan.x },
                { translateY: titlePan.y },
                { rotate: titleRotate },
              ],
            }}
          >
            <View style={styles.titleBadge}>
              <Text style={styles.brandTitle}>Tempera</Text>
            </View>
          </Animated.View>

          <Text style={styles.welcomeHeading}>Sua cozinha inteligente</Text>
          <Text style={styles.welcomeSubtitle}>
            Toque no Nano ou puxe os cards e botões para interagir!
          </Text>
        </Animated.View>

        {/* CARD PRINCIPAL ARRASTÁVEL COM SAÍDA ANIMADA */}
        <Animated.View
          {...cardPanResponder.panHandlers}
          style={[
            styles.actionCard,
            {
              opacity: cardFadeAnim,
              transform: [
                { translateY: Animated.add(Animated.add(cardEntranceY, cardPan.y), cardExitY) },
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

          {/* BOTÃO 1: CRIAR CONTA */}
          <Animated.View
            {...btn1PanResponder.panHandlers}
            style={[
              styles.primaryButton,
              {
                transform: [
                  { translateX: btn1Pan.x },
                  { translateY: btn1Pan.y },
                  { rotate: btn1Rotate },
                  { scale: btn1Scale },
                ],
              },
            ]}
          >
            <Text style={styles.primaryButtonText}>Criar minha conta</Text>
            <Animated.View
              style={[
                styles.buttonArrowBadge,
                {
                  transform: [
                    { translateX: btn1ArrowX },
                    { scale: btn1ArrowScale },
                  ],
                },
              ]}
            >
              <Text style={styles.buttonArrowText}>→</Text>
            </Animated.View>
          </Animated.View>

          {/* BOTÃO 2: FAZER LOGIN */}
          <Animated.View
            {...btn2PanResponder.panHandlers}
            style={[
              styles.secondaryButton,
              {
                marginTop: theme.spacing.md,
                transform: [
                  { translateX: btn2Pan.x },
                  { translateY: btn2Pan.y },
                  { rotate: btn2Rotate },
                  { scale: btn2Scale },
                ],
              },
            ]}
          >
            <Text style={styles.secondaryButtonText}>Já tenho uma conta</Text>
          </Animated.View>

          {/* BOTÃO 3: ENTRAR SEM CONTA (VISITANTE) */}
          <Animated.View
            {...btn3PanResponder.panHandlers}
            style={[
              styles.guestChoiceButton,
              {
                marginTop: theme.spacing.md,
                transform: [
                  { translateX: btn3Pan.x },
                  { translateY: btn3Pan.y },
                  { rotate: btn3Rotate },
                  { scale: btn3Scale },
                ],
              },
            ]}
          >
            <Text style={styles.guestChoiceButtonText}>Entrar sem conta</Text>
          </Animated.View>
        </Animated.View>

        {/* RODAPÉ */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            TCC • Culinária Acessível e Inclusiva
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const isAndroid = Platform.OS === 'android';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: isAndroid ? 16 : 0,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  /* HERO SECTION RESPONSIVA */
  heroSection: {
    alignItems: 'center',
    marginTop: theme.spacing.md,
    paddingTop: 32,
    width: '100%',
  },
  laughBadge: {
    position: 'absolute',
    top: -4,
    backgroundColor: theme.colors.blackContour,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
    zIndex: 100,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.8,
    elevation: 8,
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

  /* LÁGRIMAS DE RISO */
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

  /* OLHOS DE RISADA (^ ^) */
  happyClosedEyeArc: {
    width: 15,
    height: 9,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 3.5,
    borderColor: theme.colors.blackContour,
    borderBottomWidth: 0,
    backgroundColor: 'transparent',
    marginTop: 4,
  },

  beakMini: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  /* BADGE DO TÍTULO TEMPERA */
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
    elevation: 6,
    zIndex: 30,
    marginBottom: -10,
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
    paddingTop: 12,
    marginBottom: theme.spacing.xs,
    zIndex: 10,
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

  /* BOTÃO PRINCIPAL (CRIAR CONTA) */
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

  /* BOTÃO SECUNDÁRIO (LOGIN) */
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

  /* BOTÃO 3: ENTRAR SEM CONTA (VISITANTE) */
  guestChoiceButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    minHeight: 52,
  },
  guestChoiceButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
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
