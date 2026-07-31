import React, { useEffect, useRef } from 'react';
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
  // Animações de entrada da tela
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleRegisterPress = () => {
    if (onNavigateToRegister) {
      onNavigateToRegister();
    } else {
      Alert.alert(
        'Tela de Cadastro',
        'Você selecionou a opção de Cadastro. A tela de formulário de cadastro será conectada em breve!'
      );
    }
  };

  const handleLoginPress = () => {
    if (onNavigateToLogin) {
      onNavigateToLogin();
    } else {
      Alert.alert(
        'Tela de Login',
        'Você selecionou a opção de Login. A tela de formulário de login será conectada em breve!'
      );
    }
  };

  return (
    <SafeAreaView
      style={styles.container}
      accessibilityRole="header"
      accessibilityLabel="Tela de Seleção de Autenticação do Tempera"
    >
      <StatusBar style="dark" backgroundColor={theme.colors.background} />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Top Hero Section com Mascote Nano Mini & Boas-Vindas */}
        <View style={styles.heroSection}>
          {/* Avatar Nano Estilizado Neo-Brutalism */}
          <View style={styles.nanoBadgeContainer}>
            <View style={styles.miniHatTop} />
            <View style={styles.miniHatBase} />
            <View style={styles.nanoFaceMini}>
              <View style={styles.eyesRowMini}>
                <View style={styles.eyeMini}>
                  <View style={styles.eyeReflectionMini} />
                </View>
                <View style={styles.eyeMini}>
                  <View style={styles.eyeReflectionMini} />
                </View>
              </View>
              <View style={styles.beakMini} />
            </View>
          </View>

          {/* Destaque do Título e Boas-Vindas */}
          <View style={styles.titleBadge}>
            <Text style={styles.brandTitle}>Tempera</Text>
          </View>

          <Text style={styles.welcomeHeading}>Sua cozinha inteligente</Text>
          <Text style={styles.welcomeSubtitle}>
            Acesse receitas personalizadas por IA com controle por voz e gestos hands-free.
          </Text>
        </View>

        {/* Card Principal de Opções de Cadastro e Login */}
        <View style={styles.actionCard}>
          <Text style={styles.actionTitle}>Como deseja começar?</Text>

          {/* Botão 1: Criar Conta (Cadastro - Destaque Amarelo Tempera) */}
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.88}
            onPress={handleRegisterPress}
            accessibilityRole="button"
            accessibilityLabel="Criar uma nova conta no Tempera"
          >
            <Text style={styles.primaryButtonText}>Criar minha conta</Text>
            <View style={styles.buttonArrowBadge}>
              <Text style={styles.buttonArrowText}>→</Text>
            </View>
          </TouchableOpacity>

          {/* Botão 2: Fazer Login (Já tenho conta - Branco Chef Neo-Brutalism) */}
          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.88}
            onPress={handleLoginPress}
            accessibilityRole="button"
            accessibilityLabel="Fazer login na minha conta existente"
          >
            <Text style={styles.secondaryButtonText}>Já tenho uma conta (Login)</Text>
          </TouchableOpacity>

          {/* Opção Secundária: Entrar como Visitante */}
          {onNavigateToGuest && (
            <TouchableOpacity
              style={styles.guestButton}
              activeOpacity={0.7}
              onPress={onNavigateToGuest}
              accessibilityRole="button"
              accessibilityLabel="Entrar como visitante sem criar conta"
            >
              <Text style={styles.guestButtonText}>Explorar como visitante</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Rodapé Informativo */}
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
    backgroundColor: theme.colors.background, // Fundo Cremoso #FFF9F2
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

  /* MINI NANO AVATAR */
  nanoBadgeContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  miniHatTop: {
    width: 48,
    height: 26,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  miniHatBase: {
    width: 40,
    height: 10,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -4,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: 3,
    zIndex: 10,
  },
  nanoFaceMini: {
    width: 78,
    height: 64,
    backgroundColor: theme.colors.primary, // Amarelo Tempera #FED74C
    borderRadius: 32,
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
    width: 36,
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
    backgroundColor: theme.colors.secondary, // Laranja Vivo #F57820
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  /* TÍTULO E BOAS-VINDAS */
  titleBadge: {
    backgroundColor: theme.colors.secondary, // Laranja Vivo #F57820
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
    marginBottom: theme.spacing.sm,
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

  /* ACTION CARD (Opções de Cadastro / Login) */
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

  /* BOTÃO PRINCIPAL: CADASTRO */
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.primary, // Amarelo Tempera #FED74C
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

  /* BOTÃO SECUNDÁRIO: LOGIN */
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

  /* BOTÃO VISITANTE */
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

  /* RODAPÉ */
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
