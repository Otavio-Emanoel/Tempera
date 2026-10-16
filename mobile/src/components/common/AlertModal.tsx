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
} from 'react-native';
import { theme } from '../../constants/theme';

export interface AlertModalProps {
  visible: boolean;
  title?: string;
  message: string;
  buttonText?: string;
  onClose: () => void;
  variant?: 'angry' | 'success' | 'info';
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  visible,
  title = 'Opa! Pensei que faltava algo...',
  message,
  buttonText = 'Entendi!',
  onClose,
  variant = 'angry',
  secondaryButtonText,
  onSecondaryPress,
}) => {
  const [modalVisible, setModalVisible] = useState(visible);

  const backdropFade = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.7)).current;
  const modalTranslateY = useRef(new Animated.Value(50)).current;

  // Animação da cabeça do Nano Bravo (Balanço de contrariedade ou alegria)
  const nanoStompRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setModalVisible(true);
      backdropFade.setValue(0);
      modalScale.setValue(0.7);
      modalTranslateY.setValue(50);

      // Entrar com animação fluida
      Animated.parallel([
        Animated.timing(backdropFade, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(modalScale, {
          toValue: 1,
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }),
        Animated.spring(modalTranslateY, {
          toValue: 0,
          friction: 6,
          tension: 85,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Balanço do Nano
        if (variant === 'angry') {
          Animated.sequence([
            Animated.timing(nanoStompRotate, { toValue: -1, duration: 90, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: 1, duration: 110, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: -0.7, duration: 90, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: 0.7, duration: 90, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: 0, duration: 110, useNativeDriver: true }),
          ]).start();
        } else if (variant === 'success') {
          Animated.sequence([
            Animated.timing(nanoStompRotate, { toValue: 0.8, duration: 120, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: -0.8, duration: 120, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: 0.4, duration: 100, useNativeDriver: true }),
            Animated.timing(nanoStompRotate, { toValue: 0, duration: 100, useNativeDriver: true }),
          ]).start();
        }
      });
    } else {
      // Saída com animação fluida antes de fechar
      Animated.parallel([
        Animated.timing(backdropFade, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(modalScale, {
          toValue: 0.8,
          duration: 200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(modalTranslateY, {
          toValue: 30,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setModalVisible(false);
      });
    }
  }, [visible, variant]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.8,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(modalTranslateY, {
        toValue: 30,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      onClose();
    });
  };

  const handleSecondaryDismiss = () => {
    Animated.parallel([
      Animated.timing(backdropFade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(modalScale, {
        toValue: 0.8,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(modalTranslateY, {
        toValue: 30,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      if (onSecondaryPress) {
        onSecondaryPress();
      } else {
        onClose();
      }
    });
  };

  if (!modalVisible) return null;

  const nanoRotateDeg = nanoStompRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  return (
    <Modal transparent visible={modalVisible} animationType="none" onRequestClose={handleDismiss}>
      {/* OVERLAY TRANSLÚCIDO - CLICAR FORA FECHA O MODAL */}
      <TouchableWithoutFeedback onPress={handleDismiss}>
        <Animated.View style={[styles.backdrop, { opacity: backdropFade }]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View
              style={[
                styles.modalCard,
                {
                  transform: [{ scale: modalScale }, { translateY: modalTranslateY }],
                },
              ]}
            >
              {/* NANO AVATAR REATIVO (BRAVO, SUCESSO OU INFO) */}
              <View style={styles.nanoAvatarContainer}>
                {/* Badge temático de status */}
                <View
                  style={[
                    styles.angerBadge,
                    variant === 'success' && styles.successBadge,
                    variant === 'info' && styles.infoBadge,
                  ]}
                >
                  <Text style={styles.angerBadgeText}>
                    {variant === 'success' ? '✨ SUCESSO!' : variant === 'info' ? 'ℹ️ AVISO' : '⚠️ OPA!'}
                  </Text>
                </View>

                <Animated.View
                  style={[
                    styles.nanoBody,
                    { transform: [{ rotate: nanoRotateDeg }] },
                  ]}
                >
                  {/* Chapéu de chef levemente inclinado */}
                  <View style={styles.hatTop} />
                  <View style={styles.hatBase} />

                  {/* Rosto do Nano */}
                  <View
                    style={[
                      styles.nanoFaceAngry,
                      variant === 'success' && styles.nanoFaceSuccess,
                    ]}
                  >
                    {/* Sobrancelhas Adaptativas */}
                    <View style={styles.eyebrowsRow}>
                      <View
                        style={[
                          styles.eyebrowLeft,
                          variant === 'success' && styles.eyebrowHappyLeft,
                          variant === 'info' && styles.eyebrowNeutral,
                        ]}
                      />
                      <View
                        style={[
                          styles.eyebrowRight,
                          variant === 'success' && styles.eyebrowHappyRight,
                          variant === 'info' && styles.eyebrowNeutral,
                        ]}
                      />
                    </View>

                    {/* Olhos Adaptativos */}
                    <View style={styles.eyesRowAngry}>
                      <View style={[styles.eyeAngry, variant === 'success' && styles.eyeHappy]}>
                        <View style={styles.eyeReflection} />
                      </View>
                      <View style={[styles.eyeAngry, variant === 'success' && styles.eyeHappy]}>
                        <View style={styles.eyeReflection} />
                      </View>
                    </View>

                    {/* Bico */}
                    <View style={[styles.beakAngry, variant === 'success' && styles.beakHappy]} />

                    {/* Bochechas Coradas */}
                    <View style={styles.cheeksRow}>
                      <View style={[styles.cheekAngry, variant === 'success' && styles.cheekHappy]} />
                      <View style={[styles.cheekAngry, variant === 'success' && styles.cheekHappy]} />
                    </View>
                  </View>
                </Animated.View>
              </View>

              {/* CONTEÚDO DO AVISO */}
              <Text style={styles.modalTitle}>{title}</Text>
              <Text style={styles.modalMessage}>{message}</Text>

              {/* BOTÕES DE CONFIRMAÇÃO NEO-BRUTALISM */}
              {secondaryButtonText ? (
                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleSecondaryDismiss}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonText}>{secondaryButtonText}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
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
    marginTop: -theme.spacing.xs,
  },
  angerBadge: {
    position: 'absolute',
    top: -12,
    right: -10,
    backgroundColor: theme.colors.blackContour,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    zIndex: 30,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  },
  angerBadgeText: {
    fontSize: theme.typography.sizes.xs,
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
  successBadge: {
    backgroundColor: '#064E3B',
    borderColor: '#34D399',
  },
  infoBadge: {
    backgroundColor: '#1E1B4B',
    borderColor: '#818CF8',
  },
  nanoFaceSuccess: {
    backgroundColor: '#FED74C',
  },
  eyebrowHappyLeft: {
    transform: [{ rotate: '-12deg' }],
    backgroundColor: theme.colors.blackContour,
  },
  eyebrowHappyRight: {
    transform: [{ rotate: '12deg' }],
    backgroundColor: theme.colors.blackContour,
  },
  eyebrowNeutral: {
    transform: [{ rotate: '0deg' }],
    backgroundColor: theme.colors.blackContour,
  },
  eyeHappy: {
    height: 10,
    borderRadius: 5,
  },
  beakHappy: {
    backgroundColor: '#F59E0B',
  },
  cheekHappy: {
    backgroundColor: '#F472B6', // Rosadinho alegre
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
});

export default AlertModal;
