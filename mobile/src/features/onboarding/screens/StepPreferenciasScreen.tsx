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
import {
  IngredientPreferencesSection,
  TOTAL_INGREDIENT_OPTIONS,
} from '../components/IngredientPreferencesSection';
import { CheckIcon } from '../../../components/common/VectorIcons';

const TIME_LABELS: Record<CookingTimeOption, string> = {
  '15min': 'Até 15 min',
  '30min': '15 a 30 min',
  '60min': '30 a 60 min',
  weekend: 'Mais de 1h',
};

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
  initialFavoriteIngredients = [],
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

  const isInLove = favoriteIngredients.length >= TOTAL_INGREDIENT_OPTIONS;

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
            isInLove={isInLove}
            title="Seu Ritmo na Cozinha"
            subtitle="Defina seu tempo de preparo, porções padrão e ingredientes favoritos para personalizar suas sugestões."
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* BLOCO 01: TEMPO DISPONÍVEL */}
            <Animated.View
              style={[
                styles.sectionBlock,
                {
                  opacity: section1Anim,
                  transform: [
                    {
                      translateY: section1Anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [24, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.blockHeaderRow}>
                <View style={styles.blockTitleGroup}>
                  <View style={styles.blockBadge}>
                    <Text style={styles.blockBadgeText}>01</Text>
                  </View>
                  <Text style={styles.blockTitle}>Tempo Disponível</Text>
                </View>
                <View style={styles.blockMetaPill}>
                  <Text style={styles.blockMetaPillText}>{TIME_LABELS[cookingTime]}</Text>
                </View>
              </View>
              <Text style={styles.blockDescription}>
                Filtra e prioriza no feed e no cardápio receitas que cabem na sua rotina.
              </Text>
              <TimeSelector
                hideHeader
                selectedTime={cookingTime}
                onSelectTime={(time) => setCookingTime(time)}
              />
            </Animated.View>

            {/* BLOCO 02: PORÇÕES PADRÃO */}
            <Animated.View
              style={[
                styles.sectionBlock,
                {
                  opacity: section2Anim,
                  transform: [
                    {
                      translateY: section2Anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [24, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.blockHeaderRow}>
                <View style={styles.blockTitleGroup}>
                  <View style={styles.blockBadge}>
                    <Text style={styles.blockBadgeText}>02</Text>
                  </View>
                  <Text style={styles.blockTitle}>Porções Padrão</Text>
                </View>
                <View style={styles.blockMetaPill}>
                  <Text style={styles.blockMetaPillText}>
                    {portions} {portions === 1 ? 'pessoa' : 'pessoas'}
                  </Text>
                </View>
              </View>
              <Text style={styles.blockDescription}>
                Recalcula automaticamente as quantidades nas receitas e na lista de compras.
              </Text>
              <PortionStepper
                hideHeader
                portions={portions}
                onChangePortions={(p) => setPortions(p)}
              />
            </Animated.View>

            {/* BLOCO 03: INGREDIENTES FAVORITOS */}
            <Animated.View
              style={[
                styles.sectionBlock,
                {
                  opacity: section3Anim,
                  transform: [
                    {
                      translateY: section3Anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [24, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.blockHeaderRow}>
                <View style={styles.blockTitleGroup}>
                  <View style={styles.blockBadge}>
                    <Text style={styles.blockBadgeText}>03</Text>
                  </View>
                  <Text style={styles.blockTitle}>Ingredientes Favoritos</Text>
                </View>
                <View style={[styles.blockMetaPill, isInLove && styles.blockMetaPillLove]}>
                  <Text style={[styles.blockMetaPillText, isInLove && styles.blockMetaPillLoveText]}>
                    {isInLove
                      ? 'Gosta de tudo!'
                      : `${favoriteIngredients.length}/${TOTAL_INGREDIENT_OPTIONS}`}
                  </Text>
                </View>
              </View>
              <Text style={styles.blockDescription}>
                Destaca receitas com esses ingredientes no feed e na Geladeira com IA.
              </Text>
              <IngredientPreferencesSection
                hideHeader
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
    paddingTop: 6,
    paddingBottom: 24,
  },
  sectionBlock: {
    backgroundColor: '#FAF8F5',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#EAE4DC',
    padding: 15,
    marginBottom: 14,
  },
  blockHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  blockTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  blockBadge: {
    backgroundColor: '#FFF0E0',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  blockBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#EA580C',
  },
  blockTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1C1917',
    textTransform: 'uppercase',
    letterSpacing: 0.35,
    flexShrink: 1,
  },
  blockMetaPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  blockMetaPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#57534E',
  },
  blockMetaPillLove: {
    backgroundColor: '#FFE4E6',
    borderColor: '#FDA4AF',
  },
  blockMetaPillLoveText: {
    color: '#BE123C',
  },
  blockDescription: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 17,
    marginBottom: 12,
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
