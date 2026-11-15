import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import {
  GoogleAccountPickerModal,
  type EmulatorGoogleAccount,
} from '../../../components/auth/GoogleAccountPickerModal';
import { api } from '../../../services/api';

// COMPONENTES VETORIAIS DO ÍCONE DE OLHO (DENTRO DO INPUT DE SENHA - SEM EMOJI)
const EyeIcon = ({ color = theme.colors.blackContour }: { color?: string }) => (
  <View style={{ width: 22, height: 16, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: 20,
        height: 12,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: color,
        }}
      />
    </View>
  </View>
);

const EyeOffIcon = ({ color = theme.colors.blackContour }: { color?: string }) => (
  <View style={{ width: 22, height: 16, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: 20,
        height: 12,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 5,
          height: 5,
          borderRadius: 2.5,
          backgroundColor: color,
        }}
      />
    </View>
    <View
      style={{
        position: 'absolute',
        width: 22,
        height: 2,
        backgroundColor: color,
        transform: [{ rotate: '-45deg' }],
      }}
    />
  </View>
);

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
  const [isGooglePickerVisible, setIsGooglePickerVisible] = useState(false);

  // Estado de foco no campo de senha
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // ESTADO DO ALERT MODAL (NANO FELIZ OU CONFUSO)
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    buttonText?: string;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'confused',
  });

  // ANIMAÇÕES DO NANO (APROXIMAÇÃO, CAMINHADA CONTINUA PING-PONG E BRILHO DO OLHO)
  const nanoApproachY = useRef(new Animated.Value(0)).current;
  const nanoApproachScale = useRef(new Animated.Value(1)).current;
  const nanoTilt = useRef(new Animated.Value(0)).current;

  // Animação de Caminhada Suave e Contínua (Ping-Pong: 0 -> +25 -> 0 -> -25 -> 0 sem saltos)
  const nanoWalkX = useRef(new Animated.Value(0)).current;
  const nanoWaddleY = useRef(new Animated.Value(0)).current;
  const nanoWaddleRotate = useRef(new Animated.Value(0)).current;
  const walkLoopAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  // Rastreamento do BRILHO DO OLHO (Ponto Branco de Reflexo) para o último caractere digitado
  const glintX = useRef(new Animated.Value(0)).current;
  const glintY = useRef(new Animated.Value(0)).current;

  // Animações de entrada e saída (Iniciam em 1 para prevenir tela branca)
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const cardEntranceY = useRef(new Animated.Value(0)).current;
  const headerEntranceY = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    screenFadeAnim.setValue(1);
    headerEntranceY.setValue(0);
    cardEntranceY.setValue(0);
  }, []);

  // Garante que a tela sempre esteja visível ao voltar ou receber foco
  useFocusEffect(
    useCallback(() => {
      screenFadeAnim.setValue(1);
      headerEntranceY.setValue(0);
      cardEntranceY.setValue(0);
    }, [screenFadeAnim, headerEntranceY, cardEntranceY])
  );

  const stopWalkLoop = () => {
    if (walkLoopAnimRef.current) {
      walkLoopAnimRef.current.stop();
      walkLoopAnimRef.current = null;
    }
    Animated.parallel([
      Animated.spring(nanoWalkX, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.spring(nanoWaddleY, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.spring(nanoWaddleRotate, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
    ]).start();
  };

  // CAMINHADA SUAVE E SEM SALTOS EM LOOP (0 -> +25px -> 0 -> -25px -> 0)
  const startWalkLoop = () => {
    stopWalkLoop();

    const loop = Animated.loop(
      Animated.sequence([
        // 1. Vai para a Direita (+25px)
        Animated.parallel([
          Animated.timing(nanoWalkX, { toValue: 25, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(nanoWaddleRotate, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
        ]),
        // 2. Volta para o Centro (0px)
        Animated.parallel([
          Animated.timing(nanoWalkX, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(nanoWaddleRotate, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
        ]),
        // 3. Vai para a Esquerda (-25px)
        Animated.parallel([
          Animated.timing(nanoWalkX, { toValue: -25, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(nanoWaddleRotate, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
        ]),
        // 4. Volta para o Centro (0px)
        Animated.parallel([
          Animated.timing(nanoWalkX, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: -4, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleY, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(nanoWaddleRotate, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: -1, duration: 200, useNativeDriver: true }),
            Animated.timing(nanoWaddleRotate, { toValue: 0, duration: 200, useNativeDriver: true }),
          ]),
        ]),
      ])
    );

    walkLoopAnimRef.current = loop;
    loop.start();
  };

  // GERENCIA AS REAÇÕES DO NANO AO FOCAR OU REVELAR A SENHA
  useEffect(() => {
    if (isPasswordFocused) {
      if (!showPassword) {
        // MODO ESPIÃO DE PERTO: Para a caminhada, aproxima e direciona o brilho do olho pro cursor
        stopWalkLoop();

        Animated.parallel([
          Animated.spring(nanoApproachY, { toValue: 36, friction: 6, tension: 85, useNativeDriver: true }),
          Animated.spring(nanoApproachScale, { toValue: 1.3, friction: 5, tension: 90, useNativeDriver: true }),
          Animated.spring(nanoTilt, { toValue: -0.7, friction: 5, tension: 80, useNativeDriver: true }),
          Animated.spring(glintY, { toValue: 1.5, friction: 5, tension: 90, useNativeDriver: true }),
        ]).start();

        updateGlintTracking(password.length);
      } else {
        // MODO DISFARÇADO: Caminhada suave pelo topo com brilho do olho virado pro teto!
        Animated.parallel([
          Animated.spring(nanoApproachY, { toValue: 10, friction: 6, tension: 80, useNativeDriver: true }),
          Animated.spring(nanoApproachScale, { toValue: 1.15, friction: 5, tension: 90, useNativeDriver: true }),
          Animated.spring(nanoTilt, { toValue: 0.8, friction: 5, tension: 80, useNativeDriver: true }),
          Animated.spring(glintY, { toValue: -2.5, friction: 5, tension: 90, useNativeDriver: true }),
          Animated.spring(glintX, { toValue: 2.0, friction: 5, tension: 90, useNativeDriver: true }),
        ]).start();

        startWalkLoop();
      }
    } else {
      // RESET COMPLETO: Nano volta ao topo na posição inicial
      stopWalkLoop();

      Animated.parallel([
        Animated.spring(nanoApproachY, { toValue: 0, friction: 7, tension: 80, useNativeDriver: true }),
        Animated.spring(nanoApproachScale, { toValue: 1.0, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.spring(nanoTilt, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.spring(glintX, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.spring(glintY, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
      ]).start();
    }
  }, [isPasswordFocused, showPassword]);

  // RASTREAMENTO DO PONTO DE BRILHO DO OLHO PARA O ÚLTIMO CARACTERE DIGITADO
  const updateGlintTracking = (textLength: number) => {
    if (isPasswordFocused && !showPassword) {
      const maxChars = 16;
      // Desloca o brilho do olho de -2.5px (início) até +2.5px (fim da linha de texto)
      const targetX = Math.min(2.5, Math.max(-2.5, -2.5 + (textLength / maxChars) * 5));
      Animated.spring(glintX, { toValue: targetX, friction: 4, tension: 120, useNativeDriver: true }).start();
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    updateGlintTracking(text.length);
  };

  const showAlert = (
    title: string,
    message: string,
    variant: 'angry' | 'success' | 'info' | 'confused' = 'confused',
    buttonText: string = 'Entendi!',
    onConfirm?: () => void
  ) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      variant,
      buttonText,
      onConfirm,
    });
  };

  const closeAlert = () => {
    const callback = alertConfig.onConfirm;
    setAlertConfig((prev) => ({ ...prev, visible: false }));
    if (callback) callback();
  };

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
      onBack();
    }
  };

  const handleRegisterPress = () => {
    if (onNavigateToRegister) {
      onNavigateToRegister();
    }
  };

  const handleLoginSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      showAlert('Campos Incompletos!', 'Por favor, preencha seu e-mail e senha para continuar.', 'confused');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      showAlert('E-mail Inválido!', 'Por favor, insira um endereço de e-mail válido para continuar (exemplo: usuario@email.com).', 'confused');
      return;
    }

    if (password.length < 6) {
      showAlert('Senha Muito Curta!', 'Sua senha deve ter pelo menos 6 caracteres.', 'confused');
      return;
    }

    setIsLoading(true);

    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
    ]).start();

    try {
      await api.auth.login({
        email: email.trim().toLowerCase(),
        password,
      });

      setIsLoading(false);
      showAlert(
        'Que bom te ver de novo!',
        `Bem-vindo de volta ao Tempera! O Chef Nano está radiante em te receber novamente na nossa cozinha!`,
        'success',
        'Bora Cozinhar!',
        () => {
          if (onLoginSuccess) {
            onLoginSuccess();
          }
        }
      );
    } catch (err: any) {
      setIsLoading(false);
      const errorMessage = err?.message || 'E-mail ou senha incorretos. Por favor, tente novamente.';
      showAlert('Falha no Login', errorMessage, 'confused', 'Tentar Novamente');
    }
  };

  const handleGoogleLogin = () => {
    setIsGooglePickerVisible(true);
  };

  const handleSelectGoogleAccount = async (account: EmulatorGoogleAccount) => {
    setIsLoading(true);
    try {
      await api.auth.googleAuth({
        email: account.email,
        displayName: account.displayName,
        photoURL: account.photoURL || undefined,
      });
      setIsLoading(false);
      if (onLoginSuccess) {
        onLoginSuccess();
      }
    } catch (err: any) {
      setIsLoading(false);
      const errorMessage = err?.message || 'Não foi possível entrar com a conta Google.';
      showAlert('Falha no Login com Google', errorMessage, 'confused', 'Tentar Novamente');
    }
  };

  const nanoTiltDeg = nanoTilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '14deg'],
  });

  const waddleDeg = nanoWaddleRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-8deg', '0deg', '8deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        variant={alertConfig.variant}
        buttonText={alertConfig.buttonText}
        onClose={closeAlert}
      />

      <GoogleAccountPickerModal
        visible={isGooglePickerVisible}
        mode="login"
        onClose={() => setIsGooglePickerVisible(false)}
        onSelectAccount={handleSelectGoogleAccount}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.content, { opacity: screenFadeAnim }]}>
            {/* HEADER COM NANO E CHAPÉU CORRIGIDO */}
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

              {/* NANO AVATAR COM CHAPÉU UNIFICADO E ANIMAÇÃO DE CAMINHADA SUAVE */}
              <Animated.View
                style={[
                  styles.nanoHeaderContainer,
                  {
                    transform: [
                      { translateY: Animated.add(nanoApproachY, nanoWaddleY) },
                      { translateX: nanoWalkX },
                      { scale: nanoApproachScale },
                      { rotate: nanoTiltDeg },
                    ],
                  },
                ]}
              >
                <Animated.View style={{ transform: [{ rotate: waddleDeg }], alignItems: 'center' }}>
                  {/* CHAPÉU DE CHEF E ESTRUTURA REFORÇADA DA CABEÇA */}
                  <View style={styles.miniHatWrapper}>
                    <View style={styles.miniHatTop} />
                    <View style={styles.miniHatBase} />
                  </View>

                  <View style={styles.nanoFaceMini}>
                    {/* OLHOS PRETOS EM CÚPULA COM PONTO DE BRILHO BRANCO MOVEL */}
                    <View style={styles.eyesRowMini}>
                      <View style={styles.eyeMini}>
                        <Animated.View
                          style={[
                            styles.eyeReflectionMini,
                            {
                              transform: [
                                { translateX: glintX },
                                { translateY: glintY },
                              ],
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.eyeMini}>
                        <Animated.View
                          style={[
                            styles.eyeReflectionMini,
                            {
                              transform: [
                                { translateX: glintX },
                                { translateY: glintY },
                              ],
                            },
                          ]}
                        />
                      </View>
                    </View>
                    <View style={styles.beakMini} />
                  </View>
                </Animated.View>
              </Animated.View>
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

              {/* CAMPO DE SENHA COM ÍCONE DE OLHO VETORIAL EMBUTIDO */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Senha</Text>
                <View style={styles.inputWithIconContainer}>
                  <TextInput
                    style={[
                      styles.textInputWithIcon,
                      isPasswordFocused && styles.textInputFocused,
                    ]}
                    placeholder="Sua senha secreta"
                    placeholderTextColor={theme.colors.textMuted}
                    value={password}
                    onChangeText={handlePasswordChange}
                    onFocus={() => setIsPasswordFocused(true)}
                    onBlur={() => setIsPasswordFocused(false)}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />

                  <TouchableOpacity
                    style={styles.eyeIconContainer}
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                  >
                    {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                  </TouchableOpacity>
                </View>
              </View>

              {/* BOTÃO SUBMIT LOGIN */}
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={handleLoginSubmit}
                disabled={isLoading}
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

              {/* DIVISOR OU */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OU</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* BOTÃO ENTRAR COM GOOGLE */}
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={handleGoogleLogin}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel="Entrar com Google"
                style={styles.googleButton}
              >
                <View style={styles.googleBadge}>
                  <Text style={styles.googleBadgeText}>G</Text>
                </View>
                <Text style={styles.googleButtonText}>Entrar com Google</Text>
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
  },
  backButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },

  /* NANO AVATAR COM CHAPÉU E ESTRUTURA UNIFICADA */
  nanoHeaderContainer: {
    alignItems: 'center',
    zIndex: 60,
  },
  miniHatWrapper: {
    alignItems: 'center',
    zIndex: 20,
  },
  miniHatTop: {
    width: 36,
    height: 18,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  miniHatBase: {
    width: 28,
    height: 7,
    backgroundColor: theme.colors.whiteChef,
    marginTop: -3,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 2,
    zIndex: 25,
  },
  nanoFaceMini: {
    width: 50,
    height: 40,
    backgroundColor: theme.colors.primary,
    borderRadius: 20,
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
    width: 24,
    marginBottom: 1,
  },
  eyeMini: {
    width: 9,
    height: 10,
    backgroundColor: theme.colors.blackContour,
    borderTopLeftRadius: 4.5,
    borderTopRightRadius: 4.5,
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
    width: 7,
    height: 7,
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
  inputLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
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

  /* INPUT DE SENHA COM ÍCONE DE OLHO EMBUTIDO */
  inputWithIconContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  textInputWithIcon: {
    backgroundColor: theme.colors.background,
    borderWidth: theme.borders.medium,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingLeft: theme.spacing.md,
    paddingRight: 48,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.typography.sizes.md,
    color: theme.colors.blackContour,
    fontWeight: theme.typography.weights.medium,
  },
  textInputFocused: {
    borderColor: theme.colors.secondary,
    borderWidth: 2.5,
  },
  eyeIconContainer: {
    position: 'absolute',
    right: 12,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  /* BOTÃO SUBMIT */
  submitButton: {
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: theme.colors.blackContour,
    opacity: 0.2,
  },
  dividerText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.textMuted,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.whiteChef,
    paddingVertical: theme.spacing.sm + 4,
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
  googleBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBadgeText: {
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
    color: '#4285F4',
  },
  googleButtonText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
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
