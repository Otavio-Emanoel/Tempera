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
import { DoctorNanoHeader } from '../components/DoctorNanoHeader';
import { DietaryRestrictionsSection } from '../components/DietaryRestrictionsSection';
import { TextureRestrictionsSection } from '../components/TextureRestrictionsSection';

interface StepRestricoesScreenProps {
  initialDietary?: string[];
  initialTextures?: string[];
  onNextStep?: (data: { dietary: string[]; textures: string[] }) => void;
  onBack?: () => void;
}

export const StepRestricoesScreen: React.FC<StepRestricoesScreenProps> = ({
  initialDietary = [],
  initialTextures = [],
  onNextStep,
  onBack,
}) => {
  // PERSISTÊNCIA DE ESTADO: Inicializa com os valores anteriores salvos!
  const [selectedDietary, setSelectedDietary] = useState<string[]>(initialDietary);
  const [selectedTextures, setSelectedTextures] = useState<string[]>(initialTextures);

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

  const handleToggleDietary = (id: string) => {
    setSelectedDietary((prev) => {
      if (id === 'none') {
        // Se clicar em "Sem restrições médicas", desmarca todas as outras restrições!
        return prev.includes('none') ? [] : ['none'];
      } else {
        // Se clicar em qualquer outra opção, remove "none" e adiciona/remove a opção clicada
        const withoutNone = prev.filter((item) => item !== 'none');
        if (withoutNone.includes(id)) {
          return withoutNone.filter((item) => item !== id);
        } else {
          return [...withoutNone, id];
        }
      }
    });
  };

  const handleToggleTexture = (id: string) => {
    setSelectedTextures((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNext = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    if (onNextStep) {
      onNextStep({
        dietary: selectedDietary,
        textures: selectedTextures,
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
              accessibilityLabel="Voltar ao aviso"
            >
              <Text style={styles.backButtonOrangeText}>← Voltar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* CONTAINER BRANCO FLUTUANTE DE INTERAÇÃO (SOBREPOSTO AO FUNDO LARANJA) */}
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
          {/* NANO MÉDICO SOBREPOSTO NO TOPO DO CARD BRANCO */}
          <DoctorNanoHeader
            title="Passo 1: Restrições Alimentares"
            subtitle="Selecione suas necessidades e preferências de textura para que nosso algoritmo médico customize suas sugestões!"
            totalSelectedCount={selectedDietary.length + selectedTextures.length}
            selectedDietaryCount={selectedDietary.length}
            totalDietaryOptionsCount={9}
            selectedTextureCount={selectedTextures.length}
            totalTextureOptionsCount={5}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* SEÇÃO 1: CONDICIONANTES E ALERGIAS (CHIPS AMARELOS) */}
            <DietaryRestrictionsSection
              selectedIds={selectedDietary}
              onToggleOption={handleToggleDietary}
            />

            {/* SEÇÃO 2: PREFERÊNCIAS DE TEXTURA EVITADAS (CHIPS VERMELHOS ALERTA) */}
            <TextureRestrictionsSection
              selectedIds={selectedTextures}
              onToggleOption={handleToggleTexture}
            />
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
              accessibilityLabel="Continuar para o Passo 2"
            >
              <Animated.View
                style={[
                  styles.submitButton,
                  { transform: [{ scale: btnScale }] },
                ]}
              >
                <Text style={styles.submitButtonText}>Salvar & Continuar</Text>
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
    marginTop: -2,
  },
});

export default StepRestricoesScreen;
