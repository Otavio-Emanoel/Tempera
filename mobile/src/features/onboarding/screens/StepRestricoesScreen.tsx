import React, { useEffect, useRef, useState, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../../constants/theme';
import { DoctorNanoHeader } from '../components/DoctorNanoHeader';
import {
  DietaryRestrictionsSection,
  DietaryCategory,
} from '../components/DietaryRestrictionsSection';
import { TextureRestrictionsSection } from '../components/TextureRestrictionsSection';

interface StepRestricoesScreenProps {
  initialDiseases?: string[];
  initialDiets?: string[];
  initialAllergies?: string[];
  initialTextures?: string[];
  onNextStep?: (data: {
    diseases: string[];
    diets: string[];
    allergies: string[];
    textures: string[];
  }) => void;
  onBack?: () => void;
}

export type SubStepIndex = 1 | 2 | 3 | 4;

export const StepRestricoesScreen: React.FC<StepRestricoesScreenProps> = ({
  initialDiseases = [],
  initialDiets = [],
  initialAllergies = [],
  initialTextures = [],
  onNextStep,
  onBack,
}) => {
  // SUB-ETAPAS: 1 (Doenças) -> 2 (Dietas) -> 3 (Alergias) -> 4 (Texturas)
  const [subStep, setSubStep] = useState<SubStepIndex>(1);

  // ESTADOS SEPARADOS PARA CADA SUB-ETAPA
  const [selectedDiseases, setSelectedDiseases] = useState<string[]>(initialDiseases);
  const [selectedDiets, setSelectedDiets] = useState<string[]>(initialDiets);
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(initialAllergies);
  const [selectedTextures, setSelectedTextures] = useState<string[]>(initialTextures);

  // ANIMAÇÕES DE ENTRADA (Iniciam em 1 para garantir visibilidade imediata sem tela branca)
  const screenFadeAnim = useRef(new Animated.Value(1)).current;
  const cardEntranceY = useRef(new Animated.Value(0)).current;
  const cardEntranceScale = useRef(new Animated.Value(1)).current;
  const btnScale = useRef(new Animated.Value(1)).current;
  const subStepFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    screenFadeAnim.setValue(1);
    cardEntranceY.setValue(0);
    cardEntranceScale.setValue(1);
    subStepFadeAnim.setValue(1);
  }, []);

  // Garante que ao voltar de outras etapas a tela reative opacidade e posições completas
  useFocusEffect(
    useCallback(() => {
      screenFadeAnim.setValue(1);
      cardEntranceY.setValue(0);
      cardEntranceScale.setValue(1);
      subStepFadeAnim.setValue(1);
    }, [screenFadeAnim, cardEntranceY, cardEntranceScale, subStepFadeAnim])
  );

  const animateSubStepTransition = (nextSubStep: SubStepIndex) => {
    Animated.sequence([
      Animated.timing(subStepFadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.timing(subStepFadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    setSubStep(nextSubStep);
  };

  // TOGGLE COM EXCLUSIVIDADE MÚTUA PARA CADA SUB-ETAPA
  const handleToggleDiseases = (id: string) => {
    setSelectedDiseases((prev) => {
      if (id === 'none_disease') {
        return prev.includes('none_disease') ? [] : ['none_disease'];
      } else {
        const withoutNone = prev.filter((item) => item !== 'none_disease');
        return withoutNone.includes(id)
          ? withoutNone.filter((item) => item !== id)
          : [...withoutNone, id];
      }
    });
  };

  const handleToggleDiets = (id: string) => {
    setSelectedDiets((prev) => {
      if (id === 'none_diet') {
        return prev.includes('none_diet') ? [] : ['none_diet'];
      } else {
        const withoutNone = prev.filter((item) => item !== 'none_diet');
        return withoutNone.includes(id)
          ? withoutNone.filter((item) => item !== id)
          : [...withoutNone, id];
      }
    });
  };

  const handleToggleAllergies = (id: string) => {
    setSelectedAllergies((prev) => {
      if (id === 'none_allergy') {
        return prev.includes('none_allergy') ? [] : ['none_allergy'];
      } else {
        const withoutNone = prev.filter((item) => item !== 'none_allergy');
        return withoutNone.includes(id)
          ? withoutNone.filter((item) => item !== id)
          : [...withoutNone, id];
      }
    });
  };

  const handleToggleTexture = (id: string) => {
    setSelectedTextures((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // NAVEGAÇÃO "AVANÇAR" DA SUB-ETAPA
  const handleNext = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    if (subStep < 4) {
      animateSubStepTransition((subStep + 1) as SubStepIndex);
    } else {
      if (onNextStep) {
        onNextStep({
          diseases: selectedDiseases,
          diets: selectedDiets,
          allergies: selectedAllergies,
          textures: selectedTextures,
        });
      }
    }
  };

  // NAVEGAÇÃO "VOLTAR" DA SUB-ETAPA
  const handleGoBack = () => {
    if (subStep > 1) {
      animateSubStepTransition((subStep - 1) as SubStepIndex);
    } else {
      if (onBack) {
        onBack();
      }
    }
  };

  const { width, height } = useWindowDimensions();
  const isSmallDevice = width < 370 || height < 680;

  // SELEÇÕES ÚTEIS (SEM AS OPÇÕES "NENHUMA")
  const validDiseases = selectedDiseases.filter((id) => id !== 'none_disease');
  const validDiets = selectedDiets.filter((id) => id !== 'none_diet');
  const validAllergies = selectedAllergies.filter((id) => id !== 'none_allergy');

  // TOTAL ACUMULADO DE TODAS AS TELAS DA FASE 1
  const accumulatedTotalCount =
    validDiseases.length +
    validDiets.length +
    validAllergies.length +
    selectedTextures.length;

  // VERIFICA SE A SUB-ETAPA ATUAL FOI 100% SELECIONADA (NANO MORRE KO NA HORA!)
  const isCategoryFullySelected =
    (subStep === 1 && validDiseases.length >= 5) ||
    (subStep === 2 && validDiets.length >= 4) ||
    (subStep === 3 && validAllergies.length >= 4) ||
    (subStep === 4 && selectedTextures.length >= 5);

  // TÍTULOS E ETIQUETAS DINÂMICAS PARA O MASCOTE E PROGRESSO
  const headerInfo = {
    1: {
      title: 'Passo 1.1: Doenças & Condições Médicas',
      subtitle: 'Selecione se você possui alguma condição médica acompanhada por profissionais.',
      category: 'diseases' as DietaryCategory,
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Dietas',
    },
    2: {
      title: 'Passo 1.2: Dietas & Estilo de Vida',
      subtitle: 'Selecione suas diretrizes alimentares (como vegano, celíaco ou zero lactose).',
      category: 'diets' as DietaryCategory,
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Alergias',
    },
    3: {
      title: 'Passo 1.3: Alergias Alimentares',
      subtitle: 'Assinale alergias graves para bloqueio e substituição automática de ingredientes.',
      category: 'allergies' as DietaryCategory,
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Texturas',
    },
    4: {
      title: 'Passo 1.4: Sensibilidade a Texturas',
      subtitle: 'Selecione as consistências alimentares que você prefere evitar na alimentação.',
      category: 'textures',
      nextText: isSmallDevice ? 'Continuar' : 'Salvar & Ir para Habilidade',
    },
  }[subStep];

  return (
    <SafeAreaView style={styles.orangeContainer}>
      <StatusBar style="light" />

      <Animated.View style={[styles.mainLayout, { opacity: screenFadeAnim }]}>
        {/* ESPAÇADOR SUPERIOR COM BOTÃO VOLTAR E BARRA DE ETAPA */}
        <View style={styles.topOrangeHeaderRow}>
          <TouchableOpacity
            style={styles.backButtonOrange}
            onPress={handleGoBack}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Voltar à etapa anterior"
          >
            <Text style={styles.backButtonOrangeText}>← Voltar</Text>
          </TouchableOpacity>

          <View style={styles.stepBadgeOrange}>
            <Text style={styles.stepBadgeOrangeText}>Etapa {subStep} de 4</Text>
          </View>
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
          {/* NANO MÉDICO SOBREPOSTO */}
          <DoctorNanoHeader
            title={headerInfo.title}
            subtitle={headerInfo.subtitle}
            totalSelectedCount={accumulatedTotalCount}
            isCategoryFullySelected={isCategoryFullySelected}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View style={{ opacity: subStepFadeAnim }}>
              {/* SUB-ETAPAS 1.1, 1.2, 1.3: GRID DE CARDS EM 2 COLUNAS */}
              {subStep <= 3 && (
                <DietaryRestrictionsSection
                  category={headerInfo.category as DietaryCategory}
                  selectedIds={
                    subStep === 1
                      ? selectedDiseases
                      : subStep === 2
                      ? selectedDiets
                      : selectedAllergies
                  }
                  onToggleOption={
                    subStep === 1
                      ? handleToggleDiseases
                      : subStep === 2
                      ? handleToggleDiets
                      : handleToggleAllergies
                  }
                />
              )}

              {/* SUB-ETAPA 1.4: BARRAS HORIZONTAIS 100% PARA TEXTURAS */}
              {subStep === 4 && (
                <TextureRestrictionsSection
                  selectedIds={selectedTextures}
                  onToggleOption={handleToggleTexture}
                />
              )}
            </Animated.View>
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
              accessibilityLabel={headerInfo.nextText}
            >
              <Animated.View
                style={[
                  styles.submitButton,
                  { transform: [{ scale: btnScale }] },
                ]}
              >
                <Text
                  style={styles.submitButtonText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {headerInfo.nextText}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xs,
    marginTop: Platform.OS === 'android' ? 4 : 2,
    marginBottom: 8,
    zIndex: 100,
  },
  backButtonOrange: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.whiteChef,
  },
  backButtonOrangeText: {
    color: theme.colors.whiteChef,
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
  },
  stepBadgeOrange: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.whiteChef,
  },
  stepBadgeOrangeText: {
    color: theme.colors.whiteChef,
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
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
    flex: 1,
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginRight: 8,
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

export default StepRestricoesScreen;
