import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Modal,
  TouchableWithoutFeedback,
  PanResponder,
  Easing,
  Platform,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
import { theme } from '../../constants/theme';

export interface GuestWarningModalProps {
  visible: boolean;
  onClose: () => void; // Fecha sem entrar como convidado
  onConfirm: () => void; // Entra como convidado ao clicar no botão "Entendi"
}

export const GuestWarningModal: React.FC<GuestWarningModalProps> = ({
  visible,
  onClose,
  onConfirm,
}) => {
  const [modalVisible, setModalVisible] = useState(visible);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const modalVisibleRef = useRef(modalVisible);
  modalVisibleRef.current = modalVisible;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  // Animações de Entrada/Saída do Modal
  const backdropFade = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.7)).current;
  const modalTranslateY = useRef(new Animated.Value(50)).current;

  // Animação em Loop Perfeito do Nano Explicando (Balanço de cabeça suave)
  const nanoExplainRotate = useRef(new Animated.Value(0)).current;

  // Animação da Reação ao Clicar no Nano (Pulo, Giro, Piscada e Bico - Sem texto)
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const nanoEyeScaleY = useRef(new Animated.Value(1)).current;
  const nanoBeakScale = useRef(new Animated.Value(1)).current;

  // 1. DRAG DO MODAL CARD INTEIRO (PAN RESPONDER ELÁSTICO PESADO)
  const modalPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const modalPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 8 || Math.abs(gestureState.dy) > 8,
      onPanResponderMove: (_, gestureState) => {
        modalPan.setValue({
          x: gestureState.dx * 0.22,
          y: gestureState.dy * 0.22,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(modalPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(modalPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // REAÇÃO AO CLICAR NO NANO (SEM TEXTO - PURE CHARACTER ANIMATION)
  const handleNanoTapReaction = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(nanoTapScale, { toValue: 1.32, duration: 120, useNativeDriver: true }),
        Animated.timing(nanoTapScale, { toValue: 0.92, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoTapRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(nanoTapRotate, { toValue: -1, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoTapRotate, { toValue: 0, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 80, useNativeDriver: true }),
        Animated.spring(nanoEyeScaleY, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoBeakScale, { toValue: 1.4, duration: 100, useNativeDriver: true }),
        Animated.spring(nanoBeakScale, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
    ]).start();
  };

  // 2. DRAG E CLIQUE DO NANO DENTRO DO MODAL
  const nanoPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const nanoPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 8 || Math.abs(gestureState.dy) > 8,
      onPanResponderMove: (_, gestureState) => {
        nanoPan.setValue({
          x: gestureState.dx * 0.28,
          y: gestureState.dy * 0.28,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(nanoPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(nanoPan, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // 3. ANIMAÇÃO DO BOTÃO "ENTENDI" (PRESSIONÁVEL COM PRESSABLE)
  const btnScale = useRef(new Animated.Value(1)).current;

  const handleBtnPressIn = () => {
    Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }).start();
  };

  const handleBtnPressOut = () => {
    Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (visible) {
      activeAnimRef.current?.stop();
      setModalVisible(true);
      backdropFade.setValue(0);
      modalScale.setValue(0.7);
      modalTranslateY.setValue(50);

      // Entrada em cascata
      const enterAnim = Animated.parallel([
        Animated.timing(backdropFade, {
          toValue: 1,
          duration: 250,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(modalScale, {
          toValue: 1,
          friction: 5,
          tension: 90,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(modalTranslateY, {
          toValue: 0,
          friction: 6,
          tension: 85,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      activeAnimRef.current = enterAnim;
      enterAnim.start();

      // Loop PERFEITO E CONTÍNUO do Nano balançando a cabeça (0 -> +1 -> 0 -> -1 -> 0 sem saltos)
      const explainLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(nanoExplainRotate, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER }),
          Animated.timing(nanoExplainRotate, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER }),
          Animated.timing(nanoExplainRotate, { toValue: -1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER }),
          Animated.timing(nanoExplainRotate, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER }),
        ])
      );
      explainLoop.start();

      return () => {
        explainLoop.stop();
      };
    } else if (modalVisibleRef.current) {
      activeAnimRef.current?.stop();
      const exitAnim = Animated.parallel([
        Animated.timing(backdropFade, {
          toValue: 0,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(modalScale, {
          toValue: 0.8,
          duration: 200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(modalTranslateY, {
          toValue: 30,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      activeAnimRef.current = exitAnim;
      exitAnim.start(({ finished }) => {
        if (finished && !visibleRef.current) {
          setModalVisible(false);
        }
      });
    }
  }, [visible]);

  // Clicar fora fecha SEM entrar como convidado
  const handleDismissBackdrop = () => {
    activeAnimRef.current?.stop();
    const exitAnim = Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(modalScale, {
        toValue: 0.8,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    activeAnimRef.current = exitAnim;
    exitAnim.start(() => {
      setModalVisible(false);
      onClose();
    });
  };

  // Clicar no botão "Entendi" confirma e entra como visitante
  const handleConfirm = () => {
    activeAnimRef.current?.stop();
    const exitAnim = Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(modalScale, {
        toValue: 0.8,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    activeAnimRef.current = exitAnim;
    exitAnim.start(() => {
      setModalVisible(false);
      onConfirm();
    });
  };

  if (!modalVisible) return null;

  // Interpolações de arrastar e esticar o Modal Card
  const cardRotate = modalPan.x.interpolate({
    inputRange: [-120, 0, 120],
    outputRange: ['-8deg', '0deg', '8deg'],
  });
  const cardStretchX = modalPan.x.interpolate({
    inputRange: [-150, 0, 150],
    outputRange: [1.06, 1.0, 1.06],
  });
  const cardStretchY = modalPan.y.interpolate({
    inputRange: [-150, 0, 150],
    outputRange: [1.06, 1.0, 1.06],
  });

  // Interpolações do Balanço de Cabeça do Nano
  const nanoExplainRotateDeg = nanoExplainRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const nanoDragRotate = nanoPan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-12deg', '0deg', '12deg'],
  });
  const nanoTapRotateDeg = nanoTapRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-16deg', '0deg', '16deg'],
  });

  return (
    <Modal transparent visible={modalVisible} animationType="none" onRequestClose={handleDismissBackdrop}>
      {/* OVERLAY TRANSLÚCIDO - CLICAR FORA APENAS FECHA SEM ENTRAR */}
      <TouchableWithoutFeedback onPress={handleDismissBackdrop}>
        <Animated.View style={[styles.backdrop, { opacity: backdropFade }]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            {/* MODAL CARD ARRASTÁVEL E ELÁSTICO */}
            <Animated.View
              testID="guest-warning-modal"
              {...modalPanResponder.panHandlers}
              style={[
                styles.modalCard,
                {
                  transform: [
                    { scale: modalScale },
                    { translateY: Animated.add(modalTranslateY, modalPan.y) },
                    { translateX: modalPan.x },
                    { rotate: cardRotate },
                    { scaleX: cardStretchX },
                    { scaleY: cardStretchY },
                  ],
                },
              ]}
            >
              {/* NANO EXPLICANDO (ARRASTÁVEL, BALANÇANDO EM LOOP PERFEITO E COM REAÇÃO DE TOQUE) */}
              <Pressable onPress={handleNanoTapReaction}>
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
                        { rotate: nanoExplainRotateDeg },
                        { rotate: nanoTapRotateDeg },
                      ],
                      alignItems: 'center',
                    }}
                  >
                    <View style={styles.miniHatWrapper}>
                      <View style={styles.miniHatTop} />
                      <View style={styles.miniHatBase} />
                    </View>

                    <View style={styles.nanoFaceMini}>
                      <View style={styles.eyesRowMini}>
                        <View style={styles.eyeMini}>
                          <Animated.View
                            style={[
                              styles.eyeReflectionMini,
                              { transform: [{ scaleY: nanoEyeScaleY }] },
                            ]}
                          />
                        </View>
                        <View style={styles.eyeMini}>
                          <Animated.View
                            style={[
                              styles.eyeReflectionMini,
                              { transform: [{ scaleY: nanoEyeScaleY }] },
                            ]}
                          />
                        </View>
                      </View>

                      <Animated.View
                        style={[
                          styles.beakMini,
                          { transform: [{ rotate: '45deg' }, { scale: nanoBeakScale }] },
                        ]}
                      />
                    </View>
                  </Animated.View>
                </Animated.View>
              </Pressable>

              {/* TÍTULO E MENSAGEM */}
              <Text style={styles.modalTitle}>Entrar sem conta?</Text>
              <Text style={styles.modalMessage}>
                Suas receitas e preferências serão salvas <Text style={styles.highlightText}>apenas neste celular</Text>.
                {'\n\n'}
                Se você desinstalar o app ou trocar de aparelho, não será possível recuperá-las!
              </Text>

              {/* BOTÃO "ENTENDI" SUBSTITUÍDO POR PRESSABLE */}
              <Pressable
                testID="guest-warning-confirm"
                onPress={handleConfirm}
                onPressIn={handleBtnPressIn}
                onPressOut={handleBtnPressOut}
                style={{ width: '100%' }}
                accessibilityRole="button"
                accessibilityLabel="Entendi, quero continuar"
              >
                <Animated.View
                  style={[
                    styles.confirmButton,
                    {
                      transform: [{ scale: btnScale }],
                    },
                  ]}
                >
                  <Text style={styles.confirmButtonText}>Entendi, quero continuar</Text>
                </Animated.View>
              </Pressable>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 25, 0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.lg,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },

  /* AVATAR DO NANO EXPLICANDO */
  nanoAvatarContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },

  miniHatWrapper: {
    alignItems: 'center',
    zIndex: 20,
  },
  miniHatTop: {
    width: 40,
    height: 20,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  miniHatBase: {
    width: 30,
    height: 8,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    zIndex: 25,
  },
  nanoFaceMini: {
    width: 58,
    height: 46,
    backgroundColor: theme.colors.primary,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -3,
    zIndex: 10,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    elevation: 3,
  },

  eyesRowMini: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 26,
    marginBottom: 2,
  },
  eyeMini: {
    width: 10,
    height: 11,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    paddingTop: 1,
    paddingRight: 1,
    alignItems: 'flex-end',
  },
  eyeReflectionMini: {
    width: 3.5,
    height: 3.5,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.8,
  },
  beakMini: {
    width: 8,
    height: 8,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },

  /* TEXTOS */
  modalTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  modalMessage: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    lineHeight: 20,
  },
  highlightText: {
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  /* BOTÃO "ENTENDI" */
  confirmButton: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    minHeight: 52,
    justifyContent: 'center',
  },
  confirmButtonText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default GuestWarningModal;