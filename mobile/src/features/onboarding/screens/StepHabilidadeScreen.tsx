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
import { SkillNanoHeader, SkillLevel } from '../components/SkillNanoHeader';
import { SkillSlider } from '../components/SkillSlider';
import { SkillLevelCard } from '../components/SkillLevelCard';

interface StepHabilidadeScreenProps {
  initialLevel?: SkillLevel;
  onNextStep?: (level: SkillLevel) => void;
  onBack?: (currentLevel: SkillLevel) => void;
}

export const StepHabilidadeScreen: React.FC<StepHabilidadeScreenProps> = ({
  initialLevel = 0,
  onNextStep,
  onBack,
}) => {
  // PERSISTÊNCIA DE ESTADO: Inicializa com o nível salvo anteriormente!
  const [selectedLevel, setSelectedLevel] = useState<SkillLevel>(initialLevel);
  const [isScrollEnabled, setIsScrollEnabled] = useState(true);

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  // ANIMAÇÕES DE ENTRADA DA TELA (Iniciam em 1 para garantir visibilidade imediata sem tela branca)
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const cardEntranceY = useRef(new Animated.Value(0)).current;
  const cardEntranceScale = useRef(new Animated.Value(1)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    screenFadeAnim.setValue(1);
    cardEntranceY.setValue(0);
    cardEntranceScale.setValue(1);
  }, []);

  const handleNext = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    if (onNextStep) {
      onNextStep(selectedLevel);
    }
  };

  const handleGoBack = () => {
    if (onBack) {
      onBack(selectedLevel);
    }
  };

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
          {/* NANO SOBREPOSTO */}
          <SkillNanoHeader
            level={selectedLevel}
            title="Habilidade Culinária"
            subtitle="Escolha seu nível de experiência na cozinha."
          />

          <ScrollView
            scrollEnabled={isScrollEnabled}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.functionBanner}>
              <Text style={styles.functionText}>
                Função: ajusta o nível de detalhe do passo a passo e das dicas durante o preparo.
              </Text>
            </View>

            {/* SLIDER ARRASTÁVEL COM 3 NÍVEIS */}
            <SkillSlider
              level={selectedLevel}
              onLevelChange={(lvl) => setSelectedLevel(lvl)}
              onScrollEnableChange={(enabled) => setIsScrollEnabled(enabled)}
            />

            {/* SELEÇÃO POR CARDS CLICÁVEIS */}
            <View style={styles.cardsSection}>
              <SkillLevelCard
                levelIndex={0}
                title="Iniciante"
                subtitle="Receitas detalhadas, com orientações passo a passo desde o básico."
                tag="Nível 1"
                selected={selectedLevel === 0}
                onSelect={() => setSelectedLevel(0)}
              />

              <SkillLevelCard
                levelIndex={1}
                title="Intermediário"
                subtitle="Instruções objetivas para quem já domina o básico do dia a dia."
                tag="Nível 2"
                selected={selectedLevel === 1}
                onSelect={() => setSelectedLevel(1)}
              />

              <SkillLevelCard
                levelIndex={2}
                title="Avançado"
                subtitle="Passos diretos ao ponto com espaço para técnicas mais elaboradas."
                tag="Nível 3"
                selected={selectedLevel === 2}
                onSelect={() => setSelectedLevel(2)}
              />
            </View>
          </ScrollView>

          {/* RODAPÉ FIXO BRANCO ATÉ A BORDA INFERIOR */}
          <View style={[styles.footerContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <TouchableOpacity
              testID="onboarding-next-button"
              activeOpacity={0.9}
              onPress={handleNext}
              onPressIn={() => {
                Animated.timing(btnScale, { toValue: 0.96, duration: 90, useNativeDriver: true }).start();
              }}
              onPressOut={() => {
                Animated.spring(btnScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
              }}
              accessibilityRole="button"
              accessibilityLabel="Salvar e Continuar"
            >
              <Animated.View
                style={[
                  styles.submitButton,
                  { transform: [{ scale: btnScale }] },
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSmallDevice ? 'Continuar' : 'Salvar e Continuar'}
                </Text>
                <View style={styles.submitIconBadge}>
                  <Text style={styles.submitArrowText}>→</Text>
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

  functionBanner: {
    backgroundColor: '#F8F7F5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    marginBottom: 6,
  },
  functionText: {
    fontSize: 12.5,
    color: '#57534E',
    lineHeight: 18,
  },

  cardsSection: {
    marginTop: 4,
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
  submitArrowText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginTop: -2,
  },
});

export default StepHabilidadeScreen;
