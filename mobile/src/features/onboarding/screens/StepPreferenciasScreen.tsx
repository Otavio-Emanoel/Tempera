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

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  // ANIMAÇÕES DE ENTRADA DA TELA (Iniciam em 1 para garantir visibilidade imediata sem tela branca)
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const cardEntranceY = useRef(new Animated.Value(0)).current;
  const cardEntranceScale = useRef(new Animated.Value(1)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  // Animações das 3 seções do formulário
  const section1Anim = useRef(new Animated.Value(1)).current;
  const section2Anim = useRef(new Animated.Value(1)).current;
  const section3Anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    screenFadeAnim.setValue(1);
    cardEntranceY.setValue(0);
    cardEntranceScale.setValue(1);
    section1Anim.setValue(1);
    section2Anim.setValue(1);
    section3Anim.setValue(1);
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
          {/* NANO REGENTE DO TEMPO & PORÇÕES */}
          <TimeNanoHeader
            cookingTime={cookingTime}
            portions={portions}
            title="Seu Ritmo na Cozinha"
            subtitle="Defina seu tempo de preparo, porções padrão e ingredientes favoritos para personalizar suas sugestões."
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* SEÇÃO 1: TEMPO DISPONÍVEL */}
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

            {/* SEÇÃO 2: PORÇÕES / FAMÍLIA */}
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

            {/* SEÇÃO 3: INGREDIENTES FAVORITOS */}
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

          {/* RODAPÉ FIXO BRANCO ATÉ A BORDA INFERIOR */}
          <View style={[styles.footerContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <TouchableOpacity
              testID="onboarding-next-button"
              activeOpacity={0.9}
              onPress={handleFinish}
              onPressIn={() => {
                Animated.timing(btnScale, { toValue: 0.96, duration: 90, useNativeDriver: true }).start();
              }}
              onPressOut={() => {
                Animated.spring(btnScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
              }}
              accessibilityRole="button"
              accessibilityLabel="Concluir e continuar"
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

export default StepPreferenciasScreen;
