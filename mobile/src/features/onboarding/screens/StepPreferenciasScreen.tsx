import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  ScrollView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from '../../../constants/theme';
import { TimeNanoHeader, CookingTimeOption } from '../components/TimeNanoHeader';
import { TimeSelector } from '../components/TimeSelector';
import { PortionStepper } from '../components/PortionStepper';
import { IngredientPreferencesSection } from '../components/IngredientPreferencesSection';

interface StepPreferenciasScreenProps {
  onFinishOnboarding?: (data: {
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
  }) => void;
  onBack?: () => void;
}

export const StepPreferenciasScreen: React.FC<StepPreferenciasScreenProps> = ({
  onFinishOnboarding,
  onBack,
}) => {
  const [cookingTime, setCookingTime] = useState<CookingTimeOption>('30min');
  const [portions, setPortions] = useState<number>(2);
  const [favoriteIngredients, setFavoriteIngredients] = useState<string[]>(['frango', 'massas']);

  // Animações de Entrada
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

  return (
    <SafeAreaView style={styles.orangeContainer}>
      <StatusBar style="light" backgroundColor={theme.colors.secondary} />

      <Animated.View style={[styles.mainLayout, { opacity: screenFadeAnim }]}>
        {/* ESPAÇADOR SUPERIOR COM BOTÃO VOLTAR */}
        <View style={styles.topOrangeHeaderRow}>
          {onBack && (
            <TouchableOpacity
              style={styles.backButtonOrange}
              onPress={onBack}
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
            {/* SEÇÃO 1: TEMPO DISPONÍVEL */}
            <TimeSelector
              selectedTime={cookingTime}
              onSelectTime={(time) => setCookingTime(time)}
            />

            {/* SEÇÃO 2: PORÇÕES / FAMÍLIA */}
            <PortionStepper
              portions={portions}
              onChangePortions={(p) => setPortions(p)}
            />

            {/* SEÇÃO 3: INGREDIENTES QUERIDINHOS */}
            <IngredientPreferencesSection
              selectedIngredients={favoriteIngredients}
              onToggleIngredient={handleToggleIngredient}
            />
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
                <Text style={styles.submitButtonText}>Concluir & Personalizar!</Text>
                <View style={styles.submitArrowBadge}>
                  <Text style={styles.submitArrowText}>✓</Text>
                </View>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </SafeAreaView>
  );
};

const isAndroid = Platform.OS === 'android';

const styles = StyleSheet.create({
  orangeContainer: {
    flex: 1,
    backgroundColor: theme.colors.secondary,
    paddingTop: isAndroid ? 12 : 0,
  },
  mainLayout: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },

  topOrangeHeaderRow: {
    height: 38,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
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
