import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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

  // ANIMAÇÕES DE ENTRADA DA TELA (Iniciam em 1 para garantir visibilidade imediata sem tela branca)
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const cardEntranceY = useRef(new Animated.Value(0)).current;
  const cardEntranceScale = useRef(new Animated.Value(1)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  // Entrada das seções
  const section1Anim = useRef(new Animated.Value(1)).current;
  const section2Anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    screenFadeAnim.setValue(1);
    cardEntranceY.setValue(0);
    cardEntranceScale.setValue(1);
    section1Anim.setValue(1);
    section2Anim.setValue(1);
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

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  return (
    <SafeAreaView style={styles.screenContainer} edges={['top']}>
      <StatusBar style="light" />

      <Animated.View style={[styles.mainLayout, { opacity: screenFadeAnim }]}>
        {/* ESPAÇADOR SUPERIOR COM BOTÃO VOLTAR */}
        <View style={styles.topHeaderRow}>
          {onBack && (
            <TouchableOpacity
              testID="onboarding-back-button"
              style={styles.backButton}
              onPress={handleGoBack}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Voltar ao passo anterior"
            >
              <Text style={styles.backButtonText}>← Voltar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* FOLHA BRANCA FULL-WIDTH ESTENDIDA ATÉ A PARTE INFERIOR */}
        <Animated.View
          style={[
            styles.whiteSurface,
            {
              transform: [
                { translateY: cardEntranceY },
                { scale: cardEntranceScale },
              ],
            },
          ]}
        >
          {/* TECH NANO */}
          <TechNanoHeader
            cameraEnabled={cameraEnabled}
            micEnabled={micEnabled}
            title="Cozinha Sem as Mãos"
            subtitle="Configure os controles de acessibilidade para cozinhar sem tocar na tela."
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
              <Text style={styles.sectionLabel}>Controles e Permissões</Text>
              <View style={styles.functionBanner}>
                <Text style={styles.functionText}>
                  Função: permite avançar etapas ou ouvir instruções sem tocar na tela enquanto cozinha.
                </Text>
              </View>

              {/* CARD CÂMERA MEDIAPIPE */}
              <PermissionToggleCard
                title="Gestos com Câmera"
                subtitle="Navegue pelos passos da receita acenando perto da câmera."
                icon={<CameraIcon size={18} color={cameraEnabled ? '#F57820' : '#57534E'} />}
                enabled={cameraEnabled}
                onToggle={() => setCameraEnabled(!cameraEnabled)}
                tag="GESTOS"
              />

              {/* CARD MICROFONE VOZ */}
              <PermissionToggleCard
                title="Comandos de Voz"
                subtitle="Fale 'Próximo passo' ou 'Repetir ingredientes' com as mãos ocupadas."
                icon={<MicrophoneIcon size={18} color={micEnabled ? '#F57820' : '#57534E'} />}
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

          {/* RODAPÉ FIXO BRANCO ATÉ A BORDA INFERIOR */}
          <View style={[styles.footerContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <TouchableOpacity
              testID="onboarding-finish-button"
              activeOpacity={0.9}
              onPress={handleFinish}
              onPressIn={() => {
                Animated.timing(btnScale, { toValue: 0.96, duration: 90, useNativeDriver: true }).start();
              }}
              onPressOut={() => {
                Animated.spring(btnScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
              }}
              accessibilityRole="button"
              accessibilityLabel="Concluir perfil e começar a cozinhar"
            >
              <Animated.View
                style={[
                  styles.submitButton,
                  { transform: [{ scale: btnScale }] },
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSmallDevice ? 'Finalizar' : 'Finalizar e Cozinhar'}
                </Text>
                <View style={styles.submitIconBadge}>
                  <CheckIcon size={14} color="#FFFFFF" />
                </View>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: theme.colors.secondary,
  },
  mainLayout: {
    flex: 1,
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  topHeaderRow: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 4,
    zIndex: 100,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  whiteSurface: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 0,
    zIndex: 10,
  },
  scrollContent: {
    paddingTop: 4,
    paddingBottom: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1C1917',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  functionBanner: {
    backgroundColor: '#F8F7F5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    marginBottom: 12,
  },
  functionText: {
    fontSize: 12.5,
    color: '#57534E',
    lineHeight: 18,
  },
  footerContainer: {
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0ECE7',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.secondary,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    minHeight: 52,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  submitIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default StepAcessibilidadeScreen;
