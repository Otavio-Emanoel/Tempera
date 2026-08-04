import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Easing,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface OnboardingSuccessModalProps {
  visible: boolean;
  isGuest?: boolean;
  onExploreRecipes: () => void;
  onCreateAccount?: () => void;
}

export const OnboardingSuccessModal: React.FC<OnboardingSuccessModalProps> = ({
  visible,
  isGuest = true,
  onExploreRecipes,
  onCreateAccount,
}) => {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const nanoBounceY = useRef(new Animated.Value(0)).current;
  const confettiRotate = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      // Animação de entrada do Modal
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 110,
        useNativeDriver: true,
      }).start();

      // Animação contínua do Nano pulando de alegria 🎉
      const bounceLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(nanoBounceY, { toValue: -12, duration: 400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(nanoBounceY, { toValue: 0, duration: 450, easing: Easing.bounce, useNativeDriver: true }),
          Animated.delay(200),
        ])
      );
      bounceLoop.start();

      // Rotação de confetes
      const confettiLoop = Animated.loop(
        Animated.timing(confettiRotate, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true })
      );
      confettiLoop.start();

      return () => {
        bounceLoop.stop();
        confettiLoop.stop();
      };
    } else {
      scaleAnim.setValue(0.85);
    }
  }, [visible]);

  if (!visible) return null;

  const confettiSpin = confettiRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.backdrop}>
        <TouchableWithoutFeedback>
          <Animated.View
            style={[
              styles.modalCard,
              { transform: [{ scale: scaleAnim }] },
            ]}
          >
            {/* ANIMAÇÃO DO NANO FELIZ CHEF 🎉 */}
            <View style={styles.nanoCelebrationWrapper}>
              {/* CONFETES VOANDO AO REDOR */}
              <Animated.View
                style={[
                  styles.confettiRing,
                  { transform: [{ rotate: confettiSpin }] },
                ]}
              >
                <View style={[styles.confettiPiece, { top: 0, left: 10, backgroundColor: '#FF8A00' }]} />
                <View style={[styles.confettiPiece, { top: 10, right: 0, backgroundColor: '#38BDF8' }]} />
                <View style={[styles.confettiPiece, { bottom: 0, left: 20, backgroundColor: '#4ADE80' }]} />
                <View style={[styles.confettiPiece, { bottom: 10, right: 10, backgroundColor: '#EC4899' }]} />
              </Animated.View>

              <Animated.View
                style={[
                  styles.nanoAvatarContainer,
                  { transform: [{ translateY: nanoBounceY }] },
                ]}
              >
                {/* CHAPÉU DE CHEF CELEBRAÇÃO */}
                <View style={styles.chefHatWrapper}>
                  <View style={styles.chefHatTop} />
                  <View style={styles.chefHatBase} />
                </View>

                {/* ROSTO DO NANO FELIZ 😃 */}
                <View style={styles.nanoFaceHappy}>
                  <View style={styles.eyesRowHappy}>
                    <View style={styles.eyeHappyCurve} />
                    <View style={styles.eyeHappyCurve} />
                  </View>
                  <View style={styles.beakHappyOpen} />
                  {/* BOCHECHINHAS ROSADAS */}
                  <View style={styles.blushLeft} />
                  <View style={styles.blushRight} />
                </View>
              </Animated.View>
            </View>

            {/* TÍTULO & MENSAGEM DO NANO */}
            <Text style={styles.modalTitle}>Tudo Pronto! 🎉</Text>
            <Text style={styles.nanoSpeechText}>
              "Oba! Seu perfil está 100% calibrado. Agora você pode aproveitar e cozinhar várias receitas incríveis sob medida para você!"
            </Text>

            {/* ALERTA DE ARMAZENAMENTO LOCAL (SE FOR VISITANTE / SEM CONTA) */}
            {isGuest && (
              <View style={styles.guestNoticeBox}>
                <Text style={styles.guestNoticeBadgeTitle}>📱 SALVO NESTE DISPOSITIVO</Text>
                <Text style={styles.guestNoticeText}>
                  Suas preferências estão salvas no aparelho. A qualquer momento você pode salvar na nuvem criando uma conta grátis!
                </Text>
              </View>
            )}

            {/* BOTÕES DE AÇÃO */}
            <View style={styles.buttonsContainer}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={onExploreRecipes}
                onPressIn={() => {
                  Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }).start();
                }}
                onPressOut={() => {
                  Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
                }}
                style={{ width: '100%' }}
              >
                <Animated.View
                  style={[
                    styles.primaryButton,
                    { transform: [{ scale: btnScale }] },
                  ]}
                >
                  <Text style={styles.primaryButtonText}>Explorar Receitas no Feed 🍳</Text>
                  <View style={styles.arrowBadge}>
                    <CheckIcon size={14} color={theme.colors.whiteChef} />
                  </View>
                </Animated.View>
              </TouchableOpacity>

              {isGuest && onCreateAccount && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.secondaryButton}
                  onPress={onCreateAccount}
                >
                  <Text style={styles.secondaryButtonText}>Criar uma Conta Grátis 🔒</Text>
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>
        </TouchableWithoutFeedback>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  modalCard: {
    width: '100%',
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.lg,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },

  nanoCelebrationWrapper: {
    width: 100,
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -38,
    marginBottom: theme.spacing.xs,
  },
  confettiRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiPiece: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: theme.colors.blackContour,
  },

  nanoAvatarContainer: {
    alignItems: 'center',
  },

  chefHatWrapper: {
    alignItems: 'center',
    zIndex: 20,
  },
  chefHatTop: {
    width: 44,
    height: 22,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  chefHatBase: {
    width: 32,
    height: 6,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
  },

  nanoFaceHappy: {
    width: 72,
    height: 56,
    backgroundColor: theme.colors.primary,
    borderRadius: 28,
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
    position: 'relative',
  },

  eyesRowHappy: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 32,
    marginBottom: 4,
  },
  eyeHappyCurve: {
    width: 10,
    height: 6,
    borderTopWidth: 2.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 5,
  },

  beakHappyOpen: {
    width: 10,
    height: 9,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
  },

  blushLeft: {
    position: 'absolute',
    left: 8,
    bottom: 12,
    width: 8,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FF8A8A',
  },
  blushRight: {
    position: 'absolute',
    right: 8,
    bottom: 12,
    width: 8,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FF8A8A',
  },

  modalTitle: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  nanoSpeechText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },

  guestNoticeBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  guestNoticeBadgeTitle: {
    fontSize: 11,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 4,
  },
  guestNoticeText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.blackContour,
    lineHeight: 17,
  },

  buttonsContainer: {
    width: '100%',
    gap: 10,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    minHeight: 52,
  },
  primaryButtonText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  arrowBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButton: {
    backgroundColor: '#F1F5F9',
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default OnboardingSuccessModal;
