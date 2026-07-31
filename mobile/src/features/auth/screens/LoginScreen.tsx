import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  Easing,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';

interface LoginScreenProps {
  onBack?: () => void;
  onNavigateToRegister?: () => void;
  onLoginSuccess?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onBack,
  onNavigateToRegister,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Animações de Entrada e Saída
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const cardEntranceY = useRef(new Animated.Value(60)).current;
  const headerEntranceY = useRef(new Animated.Value(-40)).current;

  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animação de Entrada
    Animated.parallel([
      Animated.timing(screenFadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(headerEntranceY, {
        toValue: 0,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.spring(cardEntranceY, {
        toValue: 0,
        friction: 7,
        tension: 75,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleExitAndNavigate = (action: () => void) => {
    Animated.parallel([
      Animated.timing(screenFadeAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.timing(cardEntranceY, {
        toValue: 80,
        duration: 350,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      action();
    });
  };

  const handleBackPress = () => {
    if (onBack) {
      handleExitAndNavigate(onBack);
    }
  };

  const handleRegisterPress = () => {
    if (onNavigateToRegister) {
      handleExitAndNavigate(onNavigateToRegister);
    }
  };

  const handleLoginSubmit = () => {
    if (!email || !password) {
      Alert.alert('Preencha os campos', 'Por favor, informe seu e-mail e senha para entrar.');
      return;
    }

    setIsLoading(true);

    // Efeito de clique no botão
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
    ]).start();

    // Simulação de requisição de Login com o backend
    setTimeout(() => {
      setIsLoading(false);
      Alert.alert('Login Realizado! 🎉', `Bem-vindo de volta ao Tempera! (Conta: ${email})`, [
        {
          text: 'Continuar',
          onPress: () => {
            if (onLoginSuccess) {
              onLoginSuccess();
            }
          },
        },
      ]);
    }, 1200);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" backgroundColor={theme.colors.background} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.content, { opacity: screenFadeAnim }]}>
            {/* HEADER COM BOTÃO VOLTAR */}
            <Animated.View
              style={[
                styles.headerRow,
                { transform: [{ translateY: headerEntranceY }] },
              ]}
            >
              <TouchableOpacity
                style={styles.backButton}
                activeOpacity={0.8}
                onPress={handleBackPress}
                accessibilityRole="button"
                accessibilityLabel="Voltar para a tela anterior"
              >
                <Text style={styles.backButtonText}>← Voltar</Text>
              </TouchableOpacity>

              <View style={styles.nanoHeaderMini}>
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
            </Animated.View>

            {/* TÍTULO */}
            <Animated.View
              style={[
                styles.titleSection,
                { transform: [{ translateY: headerEntranceY }] },
              ]}
            >
              <Text style={styles.headingTitle}>Entrar na sua conta</Text>
              <Text style={styles.headingSubtitle}>
                Digite suas credenciais para acessar suas receitas e preferências por IA.
              </Text>
            </Animated.View>

            {/* CARD DO FORMULÁRIO DE LOGIN */}
            <Animated.View
              style={[
                styles.formCard,
                { transform: [{ translateY: cardEntranceY }] },
              ]}
            >
              {/* CAMPO DE E-MAIL */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>E-mail</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="exemplo@email.com"
                  placeholderTextColor={theme.colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              {/* CAMPO DE SENHA */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.inputLabel}>Senha</Text>
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.forgotPasswordText}>
                      {showPassword ? 'Ocultar' : 'Mostrar'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={styles.textInput}
                  placeholder="Sua senha secreta"
                  placeholderTextColor={theme.colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              </View>

              {/* BOTÃO SUBMIT LOGIN */}
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={handleLoginSubmit}
                accessibilityRole="button"
                accessibilityLabel="Entrar"
              >
                <Animated.View
                  style={[
                    styles.submitButton,
                    { transform: [{ scale: btnScale }] },
                  ]}
                >
                  <Text style={styles.submitButtonText}>
                    {isLoading ? 'Entrando...' : 'Entrar no Tempera'}
                  </Text>
                  <View style={styles.submitArrowBadge}>
                    <Text style={styles.submitArrowText}>→</Text>
                  </View>
                </Animated.View>
              </TouchableOpacity>

              {/* LINK PARA CADASTRO */}
              <View style={styles.switchAuthRow}>
                <Text style={styles.switchAuthText}>Ainda não tem conta? </Text>
                <TouchableOpacity onPress={handleRegisterPress} activeOpacity={0.8}>
                  <Text style={styles.switchAuthLink}>Cadastre-se aqui</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* RODAPÉ */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Tempera • Culinária Acessível com Inteligência Artificial
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingVertical: theme.spacing.md,
    justifyContent: 'space-between',
  },

  /* HEADER */
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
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
  },
  backButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  nanoHeaderMini: {
    alignItems: 'center',
  },
  nanoFaceMini: {
    width: 46,
    height: 38,
    backgroundColor: theme.colors.primary,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyesRowMini: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 22,
    marginBottom: 1,
  },
  eyeMini: {
    width: 8,
    height: 9,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    alignItems: 'flex-end',
    paddingTop: 1,
    paddingRight: 1,
  },
  eyeReflectionMini: {
    width: 2.5,
    height: 2.5,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 1.2,
  },
  beakMini: {
    width: 6,
    height: 6,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    transform: [{ rotate: '45deg' }],
  },

  /* TÍTULOS */
  titleSection: {
    marginBottom: theme.spacing.lg,
  },
  headingTitle: {
    fontSize: theme.typography.sizes.xxl,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
  },
  headingSubtitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },

  /* FORM CARD */
  formCard: {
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
    marginBottom: theme.spacing.lg,
  },
  inputGroup: {
    marginBottom: theme.spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
  },
  forgotPasswordText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.secondary,
    marginBottom: theme.spacing.xs,
  },
  textInput: {
    backgroundColor: theme.colors.background,
    borderWidth: theme.borders.medium,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.typography.sizes.md,
    color: theme.colors.blackContour,
    fontWeight: theme.typography.weights.medium,
  },

  /* BOTÃO SUBMIT */
  submitButton: {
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
    marginTop: theme.spacing.sm,
    minHeight: 56,
  },
  submitButtonText: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  submitArrowBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitArrowText: {
    color: theme.colors.whiteChef,
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    marginTop: -2,
  },

  /* SWITCH AUTH LINK */
  switchAuthRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.md,
  },
  switchAuthText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
  switchAuthLink: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.blackContour,
    fontWeight: theme.typography.weights.bold,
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

export default LoginScreen;
