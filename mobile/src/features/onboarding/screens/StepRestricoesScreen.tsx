import React, { useEffect, useRef, useState, useCallback } from 'react';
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

  const insets = useSafeAreaInsets();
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
      title: 'Condições Médicas',
      subtitle: 'Selecione se você possui alguma condição acompanhada por profissionais de saúde.',
      category: 'diseases' as DietaryCategory,
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Dietas',
    },
    2: {
      title: 'Dietas e Estilo Alimentar',
      subtitle: 'Escolha as diretrizes alimentares que fazem parte da sua rotina.',
      category: 'diets' as DietaryCategory,
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Alergias',
    },
    3: {
      title: 'Alergias Alimentares',
      subtitle: 'Marque suas alergias para bloqueio e substituição segura de ingredientes.',
      category: 'allergies' as DietaryCategory,
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Texturas',
    },
    4: {
      title: 'Sensibilidade a Texturas',
      subtitle: 'Indique quais consistências você prefere evitar nas receitas.',
      category: 'textures',
      nextText: isSmallDevice ? 'Continuar' : 'Continuar para Habilidade',
    },
  }[subStep];

  return (
    <SafeAreaView style={styles.screenContainer} edges={['top']}>
      <StatusBar style="light" />

      <Animated.View style={[styles.mainLayout, { opacity: screenFadeAnim }]}>
        {/* ESPAÇADOR SUPERIOR COM BOTÃO VOLTAR E BARRA DE ETAPA */}
        <View style={styles.topHeaderRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleGoBack}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Voltar à etapa anterior"
          >
            <Text style={styles.backButtonText}>← Voltar</Text>
          </TouchableOpacity>

          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>Etapa {subStep} de 4</Text>
          </View>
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
          {/* NANO MÉDICO */}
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
              {/* SUB-ETAPAS 1.1, 1.2, 1.3: LISTA LIMPA DE OPÇÕES COM EXPLICAÇÃO */}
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

              {/* SUB-ETAPA 1.4: TEXTURAS */}
              {subStep === 4 && (
                <TextureRestrictionsSection
                  selectedIds={selectedTextures}
                  onToggleOption={handleToggleTexture}
                />
              )}
            </Animated.View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 4,
    zIndex: 100,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  stepBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stepBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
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
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginRight: 8,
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

export default StepRestricoesScreen;
