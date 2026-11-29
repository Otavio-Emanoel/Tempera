import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  TouchableWithoutFeedback,
  Easing,
  Platform,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
import { theme } from '../../constants/theme';
import { RatingNanoMascot } from '../../features/reviews/components/RatingNanoMascot';

export interface AlertModalAction {
  text: string;
  onPress: () => void;
  style?: 'primary' | 'secondary' | 'accent' | 'cancel' | 'ghost';
}

export interface AlertModalProps {
  visible: boolean;
  title?: string;
  message: string;
  buttonText?: string;
  onClose: () => void;
  variant?: 'angry' | 'success' | 'info' | 'confused';
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
  /** Callback seguro chamado ao tocar fora do card ou usar Voltar do sistema. */
  onDismiss?: () => void;
  actions?: AlertModalAction[];
  useNativeModal?: boolean;
  rating?: number;
  testID?: string;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  visible,
  title = 'Opa! Pensei que faltava algo...',
  message,
  buttonText = 'Entendi!',
  onClose,
  variant = 'info',
  secondaryButtonText,
  onSecondaryPress,
  onDismiss,
  actions,
  useNativeModal = true,
  rating,
  testID = 'alert-modal',
}) => {
  const [modalVisible, setModalVisible] = useState(visible);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const modalVisibleRef = useRef(modalVisible);
  modalVisibleRef.current = modalVisible;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const backdropFade = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.7)).current;
  const modalTranslateY = useRef(new Animated.Value(50)).current;

  // Animação da cabeça do Nano Bravo (Balanço de contrariedade ou alegria)
  const nanoStompRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      activeAnimRef.current?.stop();
      setModalVisible(true);
      backdropFade.setValue(0);
      modalScale.setValue(0.7);
      modalTranslateY.setValue(50);

      // Entrar com animação fluida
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
      enterAnim.start(({ finished }) => {
        if (!finished || !visibleRef.current) return;
        // Balanço do Nano
        if (variant === 'angry') {
          Animated.sequence([
            Animated.timing(nanoStompRotate, { toValue: -1, duration: 90, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: 1, duration: 110, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: -0.7, duration: 90, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: 0.7, duration: 90, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: 0, duration: 110, useNativeDriver: USE_NATIVE_DRIVER }),
          ]).start();
        } else if (variant === 'success') {
          Animated.sequence([
            Animated.timing(nanoStompRotate, { toValue: 0.8, duration: 120, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: -0.8, duration: 120, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: 0.4, duration: 100, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: 0, duration: 100, useNativeDriver: USE_NATIVE_DRIVER }),
          ]).start();
        } else if (variant === 'confused') {
          Animated.sequence([
            Animated.timing(nanoStompRotate, { toValue: -1.0, duration: 160, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: -0.6, duration: 120, useNativeDriver: USE_NATIVE_DRIVER }),
            Animated.timing(nanoStompRotate, { toValue: -0.85, duration: 100, useNativeDriver: USE_NATIVE_DRIVER }),
          ]).start();
        }
      });
    } else if (modalVisibleRef.current) {
      activeAnimRef.current?.stop();
      // Saída com animação fluida antes de fechar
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
  }, [visible, variant, title, message]);

  const runExitAnimation = (afterClose: () => void) => {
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
    exitAnim.start(() => {
      setModalVisible(false);
      afterClose();
    });
  };

  const handleDismiss = () => {
    runExitAnimation(onClose);
  };

  const handleSecondaryDismiss = () => {
    runExitAnimation(() => {
      if (onSecondaryPress) {
        onSecondaryPress();
      } else if (onDismiss) {
        onDismiss();
      } else {
        onClose();
      }
    });
  };

  const handleSafeCancelDismiss = () => {
    if (onDismiss) {
      runExitAnimation(onDismiss);
      return;
    }
    if (secondaryButtonText || (actions && actions.length > 1)) {
      runExitAnimation(() => {
        onSecondaryPress?.();
      });
      return;
    }
    runExitAnimation(onClose);
  };

  const handleActionPress = (callback: () => void) => {
    runExitAnimation(callback);
  };

  if (!modalVisible) return null;

  const nanoRotateDeg = nanoStompRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const modalContent = (
    <TouchableWithoutFeedback onPress={handleSafeCancelDismiss}>
      <Animated.View
        testID={testID}
        style={[styles.backdrop, { opacity: backdropFade }, !useNativeModal && styles.inlineBackdrop]}
      >
        <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
          <Animated.View
            style={[
              styles.modalCard,
              {
                transform: [{ scale: modalScale }, { translateY: modalTranslateY }],
              },
            ]}
          >
            {/* NANO AVATAR REATIVO (POR NOTA OU BRAVO/SUCESSO/INFO) */}
            <View style={styles.nanoAvatarContainer}>
              {rating !== undefined || variant === 'success' ? (
                <RatingNanoMascot rating={rating ?? 5} showSubtitle={false} />
              ) : (
                <Animated.View
                  style={[
                    styles.nanoBody,
                    { transform: [{ rotate: nanoRotateDeg }] },
                  ]}
                >
                  {/* Ponto de interrogação flutuante para o Nano Confuso */}
                  {variant === 'confused' && (
                    <View style={styles.questionMarkBadge}>
                      <Text style={styles.questionMarkText}>?</Text>
                    </View>
                  )}

                  {/* Chapéu de chef levemente inclinado */}
                  <View style={styles.hatTop} />
                  <View style={styles.hatBase} />

                  {/* Rosto do Nano */}
                  <View
                    style={[
                      styles.nanoFaceAngry,
                      variant === 'confused' && styles.nanoFaceConfused,
                    ]}
                  >
                    {/* Sobrancelhas Adaptativas */}
                    <View style={styles.eyebrowsRow}>
                      <View
                        style={[
                          styles.eyebrowLeft,
                          variant === 'info' && styles.eyebrowNeutral,
                          variant === 'confused' && styles.eyebrowConfusedLeft,
                        ]}
                      />
                      <View
                        style={[
                          styles.eyebrowRight,
                          variant === 'info' && styles.eyebrowNeutral,
                          variant === 'confused' && styles.eyebrowConfusedRight,
                        ]}
                      />
                    </View>

                    {/* Olhos Adaptativos */}
                    <View style={styles.eyesRowAngry}>
                      <View
                        style={[
                          styles.eyeAngry,
                          variant === 'confused' && styles.eyeConfusedLeft,
                        ]}
                      >
                        <View style={styles.eyeReflection} />
                      </View>
                      <View
                        style={[
                          styles.eyeAngry,
                          variant === 'confused' && styles.eyeConfusedRight,
                        ]}
                      >
                        <View style={styles.eyeReflection} />
                      </View>
                    </View>

                    {/* Bico Adaptativo */}
                    <View
                      style={[
                        styles.beakAngry,
                        variant === 'confused' && styles.beakConfused,
                      ]}
                    />

                    {/* Bochechas Coradas */}
                    <View style={styles.cheeksRow}>
                      <View
                        style={[
                          styles.cheekAngry,
                          variant === 'confused' && styles.cheekConfused,
                        ]}
                      />
                      <View
                        style={[
                          styles.cheekAngry,
                          variant === 'confused' && styles.cheekConfused,
                        ]}
                      />
                    </View>
                  </View>
                </Animated.View>
              )}
            </View>

            {/* CONTEÚDO DO AVISO */}
            <Text style={styles.modalTitle}>{title}</Text>
            <Text style={styles.modalMessage}>{message}</Text>

            {/* BOTÕES DE CONFIRMAÇÃO NEO-BRUTALISM */}
            {actions && actions.length > 0 ? (
              <View style={styles.actionsContainer}>
                {actions.map((act, idx) => (
                  <TouchableOpacity
                    key={idx}
                    testID={`alert-modal-action-${idx}`}
                    accessibilityRole="button"
                    accessibilityLabel={act.text}
                    activeOpacity={0.85}
                    onPress={() => handleActionPress(act.onPress)}
                    style={[
                      styles.actionButtonBase,
                      act.style === 'primary' && styles.actionButtonPrimary,
                      act.style === 'secondary' && styles.actionButtonSecondary,
                      act.style === 'accent' && styles.actionButtonAccent,
                      act.style === 'cancel' && styles.actionButtonCancel,
                      act.style === 'ghost' && styles.actionButtonGhost,
                      !act.style && styles.actionButtonPrimary,
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionButtonTextBase,
                        act.style === 'primary' && styles.actionButtonTextPrimary,
                        act.style === 'secondary' && styles.actionButtonTextSecondary,
                        act.style === 'accent' && styles.actionButtonTextAccent,
                        act.style === 'cancel' && styles.actionButtonTextCancel,
                        act.style === 'ghost' && styles.actionButtonTextGhost,
                        !act.style && styles.actionButtonTextPrimary,
                      ]}
                    >
                      {act.text}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : secondaryButtonText ? (
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  testID="alert-modal-secondary"
                  accessibilityRole="button"
                  accessibilityLabel={secondaryButtonText}
                  activeOpacity={0.85}
                  onPress={handleSecondaryDismiss}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>{secondaryButtonText}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  testID="alert-modal-primary"
                  accessibilityRole="button"
                  accessibilityLabel={buttonText}
                  activeOpacity={0.85}
                  onPress={handleDismiss}
                  style={[
                    styles.primaryButtonWithSecondary,
                    variant === 'success' && styles.successButton,
                  ]}
                >
                  <Text style={styles.confirmButtonText}>{buttonText}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                testID="alert-modal-primary"
                accessibilityRole="button"
                accessibilityLabel={buttonText}
                activeOpacity={0.85}
                onPress={handleDismiss}
                style={[
                  styles.confirmButton,
                  variant === 'success' && styles.successButton,
                ]}
              >
                <Text style={styles.confirmButtonText}>{buttonText}</Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        </TouchableWithoutFeedback>
      </Animated.View>
    </TouchableWithoutFeedback>
  );

  if (!useNativeModal) {
    return modalContent;
  }

  return (
    <Modal transparent visible={modalVisible} animationType="none" onRequestClose={handleSafeCancelDismiss}>
      {modalContent}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 25, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  inlineBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99999,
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

  /* AVATAR DO NANO BRAVO */
  nanoAvatarContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },

  nanoBody: {
    alignItems: 'center',
  },
  hatTop: {
    width: 48,
    height: 24,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  hatBase: {
    width: 38,
    height: 9,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 3,
    zIndex: 10,
  },
  nanoFaceAngry: {
    width: 76,
    height: 60,
    backgroundColor: theme.colors.primary, // #FED74C Amarelo
    borderRadius: 30,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -3,
  },

  /* SOBRANCELHAS BRAVAS (\ /) */
  eyebrowsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 38,
    zIndex: 25,
    marginBottom: -3,
    marginTop: 2,
  },
  eyebrowLeft: {
    width: 14,
    height: 4,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 2,
    transform: [{ rotate: '22deg' }],
  },
  eyebrowRight: {
    width: 14,
    height: 4,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 2,
    transform: [{ rotate: '-22deg' }],
  },

  /* OLHOS FOCO / BRAVO */
  eyesRowAngry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 36,
    marginBottom: 2,
  },
  eyeAngry: {
    width: 13,
    height: 12,
    backgroundColor: theme.colors.blackContour,
    borderRadius: 6,
    alignItems: 'flex-end',
    paddingTop: 1,
    paddingRight: 1,
  },
  eyeReflection: {
    width: 3.5,
    height: 3.5,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.8,
  },

  /* BICO SÉRIO */
  beakAngry: {
    width: 10,
    height: 10,
    backgroundColor: theme.colors.secondary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  cheeksRow: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 52,
  },
  cheekAngry: {
    width: 8,
    height: 5,
    backgroundColor: '#F87171', // Vermelhinho de raivinha
    borderRadius: 3,
    opacity: 0.8,
  },

  /* TEXTOS DO MODAL */
  modalTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  modalMessage: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    lineHeight: 22,
  },

  /* BOTÃO NEO-BRUTALISM */
  confirmButton: {
    width: '100%',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  confirmButtonText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  /* VARIAÇÕES TEMÁTICAS */
  nanoFaceSuccess: {
    backgroundColor: '#FED74C',
  },
  eyebrowHappyLeft: {
    transform: [{ translateY: -4 }, { rotate: '0deg' }],
    backgroundColor: theme.colors.blackContour,
  },
  eyebrowHappyRight: {
    transform: [{ translateY: -4 }, { rotate: '0deg' }],
    backgroundColor: theme.colors.blackContour,
  },
  eyebrowNeutral: {
    transform: [{ rotate: '0deg' }],
    backgroundColor: theme.colors.blackContour,
  },
  eyeHappyArc: {
    width: 14,
    height: 8,
    borderTopWidth: 3.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: 'transparent',
  },
  beakHappyOpen: {
    width: 14,
    height: 12,
    backgroundColor: '#F59E0B',
    borderRadius: 3,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  beakTongue: {
    width: 8,
    height: 5,
    backgroundColor: '#EF4444',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  cheekHappy: {
    width: 10,
    height: 6,
    backgroundColor: '#F472B6', // Rosadinho alegre
    borderRadius: 3,
    opacity: 1,
  },

  /* LAYOUT COM DOIS BOTÕES */
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#FFF9F2',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  secondaryButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.textSecondary,
  },
  primaryButtonWithSecondary: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  successButton: {
    backgroundColor: '#34D399',
  },

  /* NANO CONFUSO */
  nanoFaceConfused: {
    backgroundColor: '#FED74C',
  },
  questionMarkBadge: {
    position: 'absolute',
    top: -8,
    right: 2,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 12,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    zIndex: 50,
  },
  questionMarkText: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.blackContour,
    lineHeight: 16,
  },
  eyebrowConfusedLeft: {
    transform: [{ rotate: '-22deg' }, { translateY: -4 }],
    backgroundColor: theme.colors.blackContour,
  },
  eyebrowConfusedRight: {
    transform: [{ rotate: '12deg' }, { translateY: 2 }],
    backgroundColor: theme.colors.blackContour,
  },
  eyeConfusedLeft: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  eyeConfusedRight: {
    width: 11,
    height: 9,
    borderRadius: 4.5,
  },
  beakConfused: {
    backgroundColor: '#F59E0B',
    transform: [{ rotate: '25deg' }],
  },
  cheekConfused: {
    backgroundColor: '#FDBA74',
  },

  /* LAYOUT COM LISTA DE AÇÕES CUSTOMIZADAS */
  actionsContainer: {
    width: '100%',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  actionButtonBase: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  actionButtonPrimary: {
    backgroundColor: theme.colors.primary,
  },
  actionButtonAccent: {
    backgroundColor: theme.colors.secondary,
  },
  actionButtonSecondary: {
    backgroundColor: '#FFF9F2',
  },
  actionButtonCancel: {
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#9CA3AF',
    shadowOpacity: 0.3,
  },
  actionButtonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  actionButtonTextBase: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    textAlign: 'center',
  },
  actionButtonTextPrimary: {
    color: theme.colors.blackContour,
  },
  actionButtonTextAccent: {
    color: '#FFFFFF',
  },
  actionButtonTextSecondary: {
    color: theme.colors.blackContour,
  },
  actionButtonTextCancel: {
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.bold,
  },
  actionButtonTextGhost: {
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
});

export default AlertModal;
