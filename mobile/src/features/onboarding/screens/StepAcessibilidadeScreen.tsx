import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ScrollView,
  Platform,
  useWindowDimensions,
  StatusBar as RNStatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import { TechNanoHeader } from '../components/TechNanoHeader';
import { PermissionToggleCard } from '../components/PermissionToggleCard';
import { GestureDemoInteractive } from '../components/GestureDemoInteractive';
import { CameraIcon, MicrophoneIcon, CheckIcon } from '../../../components/common/VectorIcons';

interface StepAcessibilidadeScreenProps {
  initialCameraEnabled?: boolean;
  initialMicEnabled?: boolean;
  onFinishOnboarding?: (data: { cameraEnabled: boolean; micEnabled: boolean }) => void;
  onBack?: (currentData: { cameraEnabled: boolean; micEnabled: boolean }) => void;
}

export const StepAcessibilidadeScreen: React.FC<StepAcessibilidadeScreenProps> = ({
  initialCameraEnabled = true,
  initialMicEnabled = true,
  onFinishOnboarding,
  onBack,
}) => {
  // PERSISTÊNCIA DE ESTADO: Inicializa com as permissões escolhidas!
  const [cameraEnabled, setCameraEnabled] = useState<boolean>(initialCameraEnabled);
  const [micEnabled, setMicEnabled] = useState<boolean>(initialMicEnabled);

  // ANIMAÇÕES DE ENTRADA DA TELA E ENTRADA ESCALONADA (STAGGER)
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const cardEntranceY = useRef(new Animated.Value(60)).current;
  const cardEntranceScale = useRef(new Animated.Value(0.94)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  // Entrada escalonada das seções
  const section1Anim = useRef(new Animated.Value(0)).current;
  const section2Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenFadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(cardEntranceY, { toValue: 0, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.spring(cardEntranceScale, { toValue: 1, friction: 6, tension: 85, useNativeDriver: true }),
    ]).start();

    Animated.stagger(120, [
      Animated.spring(section1Anim, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.spring(section2Anim, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleFinish = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    if (onFinishOnboarding) {
      onFinishOnboarding({
        cameraEnabled,
        micEnabled,
      });
    }
  };

  const handleGoBack = () => {
    if (onBack) {
      onBack({
        cameraEnabled,
        micEnabled,
      });
    }
  };

  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  return (
    <SafeAreaView style={styles.orangeContainer}>
      <StatusBar style="light" />

      <Animated.View style={[styles.mainLayout, { opacity: screenFadeAnim }]}>
        {/* ESPAÇADOR SUPERIOR COM BOTÃO VOLTAR */}
        <View style={styles.topOrangeHeaderRow}>
          {onBack && (
            <TouchableOpacity
              style={styles.backButtonOrange}
              onPress={handleGoBack}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Voltar ao passo anterior"
            >
              <Text style={styles.backButtonOrangeText}>← Voltar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* CONTAINER BRANCO FLUTUANTE DE INTERAÇÃO */}
        <Animated.View
          style={[
            styles.whiteInteractiveCard,
            {
              transform: [
                { translateY: cardEntranceY },
                { scale: cardEntranceScale },
              ],
            },
          ]}
        >
          {/* TECH NANO MASCOTE COM SCANNER E HEADSET */}
          <TechNanoHeader
            cameraEnabled={cameraEnabled}
            micEnabled={micEnabled}
            title="Passo 4: Cozinha Sem As Mãos"
            subtitle="Ative o controle por gestos (MediaPipe) e comandos de voz para cozinhar sem sujar a tela!"
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* SEÇÃO 1: CARDS DE PERMISSÃO */}
            <Animated.View
              style={{
                opacity: section1Anim,
                transform: [
                  {
                    translateY: section1Anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, 0],
                    }),
                  },
                ],
              }}
            >
              <Text style={styles.sectionLabel}>Controles & Permissões</Text>

              {/* CARD CÂMERA MEDIAPIPE */}
              <PermissionToggleCard
                title="Gestos com Câmera (MediaPipe)"
                subtitle="Navegue pelos passos da receita acenando a mão perto da câmera do celular!"
                icon={<CameraIcon size={20} color={theme.colors.blackContour} />}
                enabled={cameraEnabled}
                onToggle={() => setCameraEnabled(!cameraEnabled)}
                tag="GESTOS"
              />

              {/* CARD MICROFONE VOZ */}
              <PermissionToggleCard
                title="Comandos de Voz (Microfone)"
                subtitle="Fale 'Próximo passo' ou 'Repetir ingredientes' enquanto cozinha com as mãos ocupadas."
                icon={<MicrophoneIcon size={20} color={theme.colors.blackContour} />}
                enabled={micEnabled}
                onToggle={() => setMicEnabled(!micEnabled)}
                tag="VOZ"
              />
            </Animated.View>

            {/* SEÇÃO 2: SIMULADOR & CALIBRAÇÃO RÁPIDA */}
            <Animated.View
              style={{
                opacity: section2Anim,
                transform: [
                  {
                    translateY: section2Anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, 0],
                    }),
                  },
                ],
              }}
            >
              <GestureDemoInteractive />
            </Animated.View>
          </ScrollView>

          {/* BOTÃO FINALIZAR TUDO & IR PARA O FEED */}
          <View style={styles.footerContainer}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleFinish}
              onPressIn={() => {
                Animated.timing(btnScale, { toValue: 0.93, duration: 90, useNativeDriver: true }).start();
              }}
              onPressOut={() => {
                Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
              }}
              accessibilityRole="button"
              accessibilityLabel="Concluir Perfil e Começar a Cozinhar"
            >
              <Animated.View
                style={[
                  styles.submitButton,
                  { transform: [{ scale: btnScale }] },
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSmallDevice ? 'Finalizar' : 'Finalizar & Cozinhar!'}
                </Text>
                <View style={styles.submitArrowBadge}>
                  <CheckIcon size={14} color="#0C0A09" />
                </View>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </SafeAreaView>
  );
};

const ANDROID_STATUS_BAR = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 30) : 0;

const styles = StyleSheet.create({
  orangeContainer: {
    flex: 1,
    backgroundColor: theme.colors.secondary,
    paddingTop: Platform.OS === 'android' ? ANDROID_STATUS_BAR + 10 : 0,
  },
  mainLayout: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  topOrangeHeaderRow: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    marginTop: Platform.OS === 'android' ? 4 : 2,
    marginBottom: 8,
    zIndex: 100,
  },
  backButtonOrange: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: theme.colors.whiteChef,
  },
  backButtonOrangeText: {
    color: theme.colors.whiteChef,
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
  },
  whiteInteractiveCard: {
    flex: 1,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 24,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 10,
    overflow: 'visible',
  },
  scrollContent: {
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
  },
  sectionLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  footerContainer: {
    paddingTop: theme.spacing.xs,
    backgroundColor: theme.colors.whiteChef,
  },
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
    minHeight: 54,
  },
  submitButtonText: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  submitArrowBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitArrowText: {
    color: theme.colors.whiteChef,
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.bold,
    marginTop: -1,
  },
});

export default StepAcessibilidadeScreen;
