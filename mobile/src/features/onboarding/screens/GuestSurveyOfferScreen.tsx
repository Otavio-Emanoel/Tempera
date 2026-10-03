import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
  Platform,
  Alert,
  StatusBar as RNStatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';

interface GuestSurveyOfferScreenProps {
  onAcceptSurvey?: () => void;
  onSkipSurvey?: () => void;
  onBack?: () => void;
}

export const GuestSurveyOfferScreen: React.FC<GuestSurveyOfferScreenProps> = ({
  onAcceptSurvey,
  onSkipSurvey,
  onBack,
}) => {
  // 1. Animações de Entrada e Saída
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const nanoEntranceY = useRef(new Animated.Value(-60)).current;
  const nanoEntranceScale = useRef(new Animated.Value(0.6)).current;

  const cardEntranceY = useRef(new Animated.Value(80)).current;
  const cardEntranceScale = useRef(new Animated.Value(0.92)).current;
  const cardFadeAnim = useRef(new Animated.Value(0)).current;

  const heroExitY = useRef(new Animated.Value(0)).current;
  const cardExitY = useRef(new Animated.Value(0)).current;

  // 2. Animação Contínua do Nano Detetive (Inspecionando com a Lupa ️‍️)
  const nanoInspectRotate = useRef(new Animated.Value(0)).current;
  const lensZoomScale = useRef(new Animated.Value(1)).current;

  // Reação ao Tocar no Nano Detetive
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;

  // 3. GESTOS DRAGGABLE INDEPENDENTES E ELÁSTICOS (PAN RESPONDERS)
  
  // Card do Formulário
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

  // Nano Detetive (Drag Isolado + Reação de Clique)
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
          handleNanoDetectiveTap();
        }
      },
    })
  ).current;

  // Botão SIM (Personalizar)
  const btn1Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn1Scale = useRef(new Animated.Value(1)).current;
  const btn1ArrowX = useRef(new Animated.Value(0)).current;

  const btn1PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: () => {
        Animated.parallel([
          Animated.timing(btn1Scale, { toValue: 0.93, duration: 80, useNativeDriver: true }),
          Animated.timing(btn1ArrowX, { toValue: 10, duration: 90, useNativeDriver: true }),
        ]).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        btn1Pan.setValue({
          x: gestureState.dx * 0.3,
          y: gestureState.dy * 0.3,
        });
      },
      onPanResponderRelease: (evt, gestureState) => {
        const dragDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);

        Animated.parallel([
          Animated.spring(btn1Pan, { toValue: { x: 0, y: 0 }, friction: 4, tension: 90, useNativeDriver: true }),
          Animated.spring(btn1Scale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: true }),
          Animated.spring(btn1ArrowX, { toValue: 0, friction: 5, tension: 90, useNativeDriver: true }),
        ]).start();

        if (dragDistance < 12) {
          handleAccept();
        }
      },
    })
  ).current;

  // Botão NÃO (Ir direto)
  const btn2Pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const btn2Scale = useRef(new Animated.Value(1)).current;

  const btn2PanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: () => {
        Animated.timing(btn2Scale, { toValue: 0.93, duration: 80, useNativeDriver: true }).start();
      },
      onPanResponderMove: (evt, gestureState) => {
        btn2Pan.setValue({
          x: gestureState.dx * 0.3,
          y: gestureState.dy * 0.3,
        });
      },
      onPanResponderRelease: (evt, gestureState) => {
        const dragDistance = Math.sqrt(gestureState.dx * gestureState.dx + gestureState.dy * gestureState.dy);

        Animated.parallel([
          Animated.spring(btn2Pan, { toValue: { x: 0, y: 0 }, friction: 4, tension: 90, useNativeDriver: true }),
          Animated.spring(btn2Scale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: true }),
        ]).start();

        if (dragDistance < 12) {
          handleSkip();
        }
      },
    })
  ).current;

  useEffect(() => {
    // Animação de Entrada
    Animated.sequence([
      Animated.parallel([
        Animated.timing(screenFadeAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.spring(nanoEntranceY, { toValue: 0, friction: 6, tension: 70, useNativeDriver: true }),
        Animated.spring(nanoEntranceScale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(cardFadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(cardEntranceY, { toValue: 0, friction: 7, tension: 75, useNativeDriver: true }),
        Animated.spring(cardEntranceScale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      ]),
    ]).start();

    // Loop do Nano Detetive procurando sabores com a Lupa ️‍️
    const inspectLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(nanoInspectRotate, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(nanoInspectRotate, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(nanoInspectRotate, { toValue: -1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(nanoInspectRotate, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    inspectLoop.start();

    return () => inspectLoop.stop();
  }, []);

  // Reação ao clicar no Nano Detetive
  const handleNanoDetectiveTap = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(nanoTapScale, { toValue: 1.28, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoTapScale, { toValue: 0.94, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoTapRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoTapRotate, { toValue: -1, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapRotate, { toValue: 0, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(lensZoomScale, { toValue: 1.45, duration: 150, useNativeDriver: true }),
        Animated.spring(lensZoomScale, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
    ]).start();
  };

  // Garante que a tela sempre esteja visível e em posição neutra ao receber foco na pilha
  useFocusEffect(
    useCallback(() => {
      screenFadeAnim.setValue(1);
      cardFadeAnim.setValue(1);
      heroExitY.setValue(0);
      cardExitY.setValue(0);
    }, [screenFadeAnim, cardFadeAnim, heroExitY, cardExitY])
  );

  const handleAccept = () => {
    if (onAcceptSurvey) {
      onAcceptSurvey();
    } else {
      Alert.alert('Iniciando Personalização!', 'Vamos responder o questionário para descobrir seus gostos culinários.');
    }
  };

  const handleSkip = () => {
    if (onSkipSurvey) {
      onSkipSurvey();
    } else {
      Alert.alert('Indo para o Feed!', 'Aproveite as receitas gerais do Tempera!');
    }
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

  const nanoInspectRotateDeg = nanoInspectRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const nanoDragRotate = nanoPan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-12deg', '0deg', '12deg'],
  });
  const nanoTapRotateDeg = nanoTapRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const btn1Rotate = btn1Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-8deg', '0deg', '8deg'],
  });
  const btn2Rotate = btn2Pan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-8deg', '0deg', '8deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <Animated.View style={[styles.content, { opacity: screenFadeAnim }]}>
        {onBack && (
          <View style={styles.topNavRow}>
            <TouchableOpacity
              style={styles.backButton}
              activeOpacity={0.8}
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Voltar para a tela anterior"
            >
              <Text style={styles.backButtonText}>← Voltar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* HERO SECTION COM NANO DETETIVE ️‍️ */}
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
          {/* AVATAR DO NANO DETETIVE (ILUSTRAÇÃO COM CHAPÉU DE DETETIVE E LUPA) */}
          <Animated.View
            {...nanoPanResponder.panHandlers}
            style={[
              styles.nanoAvatarContainer,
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
            <Animated.View
              style={{
                transform: [
                  { rotate: nanoInspectRotateDeg },
                  { rotate: nanoTapRotateDeg },
                ],
                alignItems: 'center',
              }}
            >
              {/* CHAPÉU DE DETETIVE (FEDORA COM FITA ESCURA) */}
              <View style={styles.detectiveHatWrapper}>
                <View style={styles.detectiveHatTop} />
                <View style={styles.detectiveHatRibbon} />
                <View style={styles.detectiveHatBrim} />
              </View>

              {/* ROSTO DO NANO COM LUPA EM FRENTE AO OLHO DIREITO  */}
              <View style={styles.nanoFaceDetective}>
                <View style={styles.eyesRowDetective}>
                  {/* Olho Esquerdo Normal */}
                  <View style={styles.eyeDetective}>
                    <View style={styles.eyeReflectionDetective} />
                  </View>

                  {/* Olho Direito Ampliado pela Lupa  */}
                  <Animated.View
                    style={[
                      styles.magnifiedEyeContainer,
                      { transform: [{ scale: lensZoomScale }] },
                    ]}
                  >
                    {/* Anel Externo da Lupa */}
                    <View style={styles.magnifyingLensRing}>
                      <View style={styles.eyeDetectiveMagnified}>
                        <View style={styles.eyeReflectionDetective} />
                      </View>
                    </View>
                    {/* Cabo da Lupa */}
                    <View style={styles.magnifyingHandle} />
                  </Animated.View>
                </View>

                <View style={styles.beakDetective} />
              </View>
            </Animated.View>
          </Animated.View>

          <Text style={styles.welcomeHeading}>Quer personalizar suas receitas?</Text>
          <Text style={styles.welcomeSubtitle}>
            Responda a um rápido questionário para o nosso algoritmo aprender seus gostos e restrições!
          </Text>
        </Animated.View>

        {/* CARD COM OPÇÕES SIM / NÃO */}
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
          <Text style={styles.actionTitle}>Aprimorar sugestões?</Text>

          {/* BOTÃO 1: SIM, QUERO PERSONALIZAR */}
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
            <Text style={styles.primaryButtonText}>Sim, personalizar!</Text>
            <Animated.View
              style={[
                styles.buttonArrowBadge,
                { transform: [{ translateX: btn1ArrowX }] },
              ]}
            >
              <Text style={styles.buttonArrowText}>→</Text>
            </Animated.View>
          </Animated.View>

          {/* BOTÃO 2: NÃO, IR DIRETO PARA O FEED */}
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
            <Text style={styles.secondaryButtonText}>Não, ir direto pras receitas</Text>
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

const ANDROID_STATUS_BAR = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 30) : 0;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === 'android' ? ANDROID_STATUS_BAR + 10 : 0,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  /* HERO SECTION */
  heroSection: {
    alignItems: 'center',
    marginTop: theme.spacing.md,
    width: '100%',
  },

  /* AVATAR DO NANO DETETIVE (CHAPÉU FEDORA + LUPA ️‍️) */
  nanoAvatarContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  detectiveHatWrapper: {
    alignItems: 'center',
    zIndex: 20,
  },
  detectiveHatTop: {
    width: 48,
    height: 22,
    backgroundColor: '#78350F', // Marrom chapéu de detetive estilo Sherlock/Fedora
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  detectiveHatRibbon: {
    width: 44,
    height: 6,
    backgroundColor: theme.colors.blackContour,
    marginTop: -4,
    zIndex: 22,
  },
  detectiveHatBrim: {
    width: 72,
    height: 8,
    backgroundColor: '#78350F',
    marginTop: -2,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 4,
    zIndex: 25,
  },

  nanoFaceDetective: {
    width: 82,
    height: 66,
    backgroundColor: theme.colors.primary,
    borderRadius: 33,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    zIndex: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    elevation: 4,
  },

  eyesRowDetective: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: 48,
    marginBottom: 2,
  },
  eyeDetective: {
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
  eyeReflectionDetective: {
    width: 4,
    height: 4,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 2,
  },

  /* LUPA DE DETETIVE E OLHO AMPLIADO  */
  magnifiedEyeContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  magnifyingLensRing: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    backgroundColor: 'rgba(56, 189, 248, 0.3)', // Lente azul translúcida
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  eyeDetectiveMagnified: {
    width: 15,
    height: 16,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 7.5,
    borderTopRightRadius: 7.5,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    alignItems: 'flex-end',
    paddingTop: 2,
    paddingRight: 2,
  },
  magnifyingHandle: {
    position: 'absolute',
    bottom: -7,
    right: 0,
    width: 5,
    height: 12,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 2.5,
    transform: [{ rotate: '-45deg' }],
    zIndex: 28,
  },

  beakDetective: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  welcomeHeading: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  welcomeSubtitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 310,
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

  /* BOTÃO PRINCIPAL (SIM) */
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

  /* BOTÃO SECUNDÁRIO (NÃO) */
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

  topNavRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: theme.spacing.xs,
    zIndex: 50,
  },
  backButton: {
    backgroundColor: theme.colors.whiteChef,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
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

export default GuestSurveyOfferScreen;
