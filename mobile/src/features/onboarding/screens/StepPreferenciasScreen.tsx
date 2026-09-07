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
import { TimeNanoHeader, CookingTimeOption } from '../components/TimeNanoHeader';
import { TimeSelector } from '../components/TimeSelector';
import { PortionStepper } from '../components/PortionStepper';
import { IngredientPreferencesSection } from '../components/IngredientPreferencesSection';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface StepPreferenciasScreenProps {
  initialCookingTime?: CookingTimeOption;
  initialPortions?: number;
  initialFavoriteIngredients?: string[];
  onFinishOnboarding?: (data: {
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
  }) => void;
  onBack?: (currentData: {
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
  }) => void;
}

export const StepPreferenciasScreen: React.FC<StepPreferenciasScreenProps> = ({
  initialCookingTime = '30min',
  initialPortions = 2,
  initialFavoriteIngredients = ['frango', 'massas'],
  onFinishOnboarding,
  onBack,
}) => {
  // PERSISTÊNCIA DE ESTADO: Inicializa com os valores previamente selecionados!
  const [cookingTime, setCookingTime] = useState<CookingTimeOption>(initialCookingTime);
  const [portions, setPortions] = useState<number>(initialPortions);
  const [favoriteIngredients, setFavoriteIngredients] = useState<string[]>(initialFavoriteIngredients);

  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  // ANIMAÇÕES DE ENTRADA DA TELA E ENTRADA ESCALONADA (STAGGER) DAS SEÇÕES
  const screenFadeAnim = useRef(new Animated.Value(0)).current;
  const cardEntranceY = useRef(new Animated.Value(60)).current;
  const cardEntranceScale = useRef(new Animated.Value(0.94)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  // Animações de entrada escalonada dos 3 blocos de opções
  const section1Anim = useRef(new Animated.Value(0)).current;
  const section2Anim = useRef(new Animated.Value(0)).current;
  const section3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenFadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(cardEntranceY, { toValue: 0, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.spring(cardEntranceScale, { toValue: 1, friction: 6, tension: 85, useNativeDriver: true }),
    ]).start();

    // Entrada escalonada fluida das 3 seções do formulário (Staggered Animation)
    Animated.stagger(120, [
      Animated.spring(section1Anim, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.spring(section2Anim, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.spring(section3Anim, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleToggleIngredient = (id: string) => {
    setFavoriteIngredients((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFinish = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    if (onFinishOnboarding) {
      onFinishOnboarding({
        cookingTime,
        portions,
        favoriteIngredients,
      });
    }
  };

  const handleGoBack = () => {
    if (onBack) {
      onBack({
        cookingTime,
        portions,
        favoriteIngredients,
      });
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
          {/* NANO REGENTE DO TEMPO & PORÇÕES SOBREPOSTO */}
          <TimeNanoHeader
            cookingTime={cookingTime}
            portions={portions}
            title="Passo 3: Seu Ritmo na Cozinha"
            subtitle="Configure seu tempo disponível, porções e ingredientes favoritos!"
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* SEÇÃO 1: TEMPO DISPONÍVEL (COM ENTRADA ESCALONADA) */}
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
              <TimeSelector
                selectedTime={cookingTime}
                onSelectTime={(time) => setCookingTime(time)}
              />
            </Animated.View>

            {/* SEÇÃO 2: PORÇÕES / FAMÍLIA (COM ENTRADA ESCALONADA) */}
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
              <PortionStepper
                portions={portions}
                onChangePortions={(p) => setPortions(p)}
              />
            </Animated.View>

            {/* SEÇÃO 3: INGREDIENTES QUERIDINHOS (COM ENTRADA ESCALONADA) */}
            <Animated.View
              style={{
                opacity: section3Anim,
                transform: [
                  {
                    translateY: section3Anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, 0],
                    }),
                  },
                ],
              }}
            >
              <IngredientPreferencesSection
                selectedIngredients={favoriteIngredients}
                onToggleIngredient={handleToggleIngredient}
              />
            </Animated.View>
          </ScrollView>

          {/* BOTÃO FINALIZAR PERFIL */}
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
              accessibilityLabel="Concluir e Criar Perfil"
            >
              <Animated.View
                style={[
                  styles.submitButton,
                  { transform: [{ scale: btnScale }] },
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSmallDevice ? 'Continuar' : 'Concluir & Personalizar!'}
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

export default StepPreferenciasScreen;
