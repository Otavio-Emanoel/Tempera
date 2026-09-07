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

  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  // ANIMAÇÕES DE ENTRADA DA TELA
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const cardEntranceY = useRef(new Animated.Value(60)).current;
  const cardEntranceScale = useRef(new Animated.Value(0.94)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenFadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(cardEntranceY, { toValue: 0, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.spring(cardEntranceScale, { toValue: 1, friction: 6, tension: 85, useNativeDriver: true }),
    ]).start();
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
          {/* NANO SOBREPOSTO COM DYNAMIC SKINS POR NÍVEL (INICIANTE, INTERMEDIÁRIO, MASTERCHEF) */}
          <SkillNanoHeader
            level={selectedLevel}
            title="Passo 2: Habilidade Culinária"
            subtitle="Selecione seu nível de experiência para adaptarmos os detalhes das receitas!"
          />

          <ScrollView
            scrollEnabled={isScrollEnabled}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* SLIDER ARRASTÁVEL COM 3 NÍVEIS SNAP E BLOQUEIO DE SCROLL */}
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
                subtitle="&quot;Não sei nem fritar um ovo!&quot; • Receitas super detalhadas e explicativas passo a passo."
                tag="Nível 1"
                selected={selectedLevel === 0}
                onSelect={() => setSelectedLevel(0)}
              />

              <SkillLevelCard
                levelIndex={1}
                title="Intermediário"
                subtitle="&quot;Faço o básico do dia a dia.&quot; • Instruções objetivas e sugestões de temperos."
                tag="Nível 2"
                selected={selectedLevel === 1}
                onSelect={() => setSelectedLevel(1)}
              />

              <SkillLevelCard
                levelIndex={2}
                title="MasterChef Caseiro"
                subtitle="&quot;Cozinho muito bem e adoro receitas gourmet!&quot; • Resumo rápido e técnicas avançadas."
                tag="Nível 3"
                selected={selectedLevel === 2}
                onSelect={() => setSelectedLevel(2)}
              />
            </View>
          </ScrollView>

          {/* BOTÃO CONTINUAR / AVANÇAR */}
          <View style={styles.footerContainer}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleNext}
              onPressIn={() => {
                Animated.timing(btnScale, { toValue: 0.93, duration: 90, useNativeDriver: true }).start();
              }}
              onPressOut={() => {
                Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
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
                  {isSmallDevice ? 'Continuar' : 'Salvar & Continuar'}
                </Text>
                <View style={styles.submitArrowBadge}>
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

  cardsSection: {
    marginTop: theme.spacing.xs,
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
    marginTop: -2,
  },
});

export default StepHabilidadeScreen;
