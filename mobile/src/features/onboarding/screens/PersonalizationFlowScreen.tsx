import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../navigation/types';
import { useAuth } from '../../../contexts/AuthContext';
import api from '../../../services/api';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import { theme } from '../../../constants/theme';
import { GuestSurveyOfferScreen } from './GuestSurveyOfferScreen';
import { StepRestricoesScreen } from './StepRestricoesScreen';
import { StepHabilidadeScreen } from './StepHabilidadeScreen';
import { StepPreferenciasScreen } from './StepPreferenciasScreen';
import { StepAcessibilidadeScreen } from './StepAcessibilidadeScreen';
import {
  GUEST_SURVEY_STORAGE_KEY,
  OnboardingSurveyData,
  createDefaultSurveyData,
  profileToSurveyData,
  surveyDataToProfilePayload,
} from '../utils/preferencesMapper';

type PersonalizationStep =
  | 'offer'
  | 'restricoes'
  | 'habilidade'
  | 'preferencias'
  | 'acessibilidade';

type Props = NativeStackScreenProps<RootStackParamList, 'Personalization'>;

export const PersonalizationFlowScreen: React.FC<Props> = ({ route, navigation }) => {
  const mode = route.params?.mode ?? 'edit';
  const startAtOffer = route.params?.startAtOffer ?? false;

  const { user, isGuest, setProfileUser, clearPostRegisterPersonalization } = useAuth();

  const [step, setStep] = useState<PersonalizationStep>(
    startAtOffer ? 'offer' : 'restricoes'
  );
  const [ready, setReady] = useState<boolean>(() => !isGuest && Boolean(user));
  const [saving, setSaving] = useState<boolean>(false);
  const [surveyData, setSurveyData] = useState<OnboardingSurveyData>(() =>
    !isGuest && user ? profileToSurveyData(user) : createDefaultSurveyData()
  );

  useEffect(() => {
    let mounted = true;

    const hydrateInitialData = async () => {
      try {
        if (isGuest) {
          const raw = await AsyncStorage.getItem(GUEST_SURVEY_STORAGE_KEY);
          if (mounted && raw) {
            const parsed = JSON.parse(raw) as Partial<OnboardingSurveyData>;
            setSurveyData({
              ...createDefaultSurveyData(),
              ...parsed,
              portions: Math.max(1, Math.round(Number(parsed.portions) || 2)),
            });
          }
        } else if (user) {
          if (mounted) {
            setSurveyData(profileToSurveyData(user));
          }
        } else {
          const freshUser = await api.auth.getMe();
          if (mounted && freshUser) {
            setProfileUser(freshUser);
            setSurveyData(profileToSurveyData(freshUser));
          }
        }
      } catch {
        // Mantém valores padrão em caso de erro de leitura
      } finally {
        if (mounted) {
          setReady(true);
        }
      }
    };

    if (!ready) {
      hydrateInitialData();
    }

    return () => {
      mounted = false;
    };
  }, [isGuest]);

  const finishFlow = () => {
    if (mode === 'postRegister') {
      clearPostRegisterPersonalization();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleSaveAll = async (accessData: {
    cameraEnabled: boolean;
    micEnabled: boolean;
  }) => {
    if (saving) return;

    const completed: OnboardingSurveyData = {
      ...surveyData,
      ...accessData,
    };
    setSurveyData(completed);
    setSaving(true);

    try {
      if (isGuest) {
        await AsyncStorage.setItem(
          GUEST_SURVEY_STORAGE_KEY,
          JSON.stringify(completed)
        );
      } else {
        const skipHealthData =
          user?.lgpdConsent?.sensitiveHealthDataConsent === false;
        const payload = surveyDataToProfilePayload(completed, {
          skipHealthData,
        });
        const updatedUser = await api.auth.updateMe(payload);
        setProfileUser(updatedUser);
      }
      finishFlow();
    } catch (err: any) {
      const friendlyMsg = sanitizeErrorMessage(
        err,
        'Não foi possível salvar suas preferências agora.',
        'perfil'
      );
      Alert.alert('Erro ao Salvar', friendlyMsg);
    } finally {
      setSaving(false);
    }
  };

  if (!ready) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.secondary} />
        <Text style={styles.loadingText}>Carregando suas preferências...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {step === 'offer' && (
        <GuestSurveyOfferScreen
          onAcceptSurvey={() => setStep('restricoes')}
          onSkipSurvey={finishFlow}
        />
      )}

      {step === 'restricoes' && (
        <StepRestricoesScreen
          initialDiseases={surveyData.diseases}
          initialDiets={surveyData.diets}
          initialAllergies={surveyData.allergies}
          initialTextures={surveyData.textures}
          onBack={() => {
            if (startAtOffer) {
              setStep('offer');
            } else {
              finishFlow();
            }
          }}
          onNextStep={(data) => {
            setSurveyData((prev) => ({
              ...prev,
              diseases: data.diseases.filter((id) => id !== 'none_disease'),
              diets: data.diets.filter((id) => id !== 'none_diet'),
              allergies: data.allergies.filter((id) => id !== 'none_allergy'),
              textures: data.textures,
            }));
            setStep('habilidade');
          }}
        />
      )}

      {step === 'habilidade' && (
        <StepHabilidadeScreen
          initialLevel={surveyData.skillLevel}
          onBack={(currentLevel) => {
            setSurveyData((prev) => ({ ...prev, skillLevel: currentLevel }));
            setStep('restricoes');
          }}
          onNextStep={(level) => {
            setSurveyData((prev) => ({ ...prev, skillLevel: level }));
            setStep('preferencias');
          }}
        />
      )}

      {step === 'preferencias' && (
        <StepPreferenciasScreen
          initialCookingTime={surveyData.cookingTime}
          initialPortions={surveyData.portions}
          initialFavoriteIngredients={surveyData.favoriteIngredients}
          onBack={(currentPref) => {
            setSurveyData((prev) => ({ ...prev, ...currentPref }));
            setStep('habilidade');
          }}
          onFinishOnboarding={(prefData) => {
            setSurveyData((prev) => ({ ...prev, ...prefData }));
            setStep('acessibilidade');
          }}
        />
      )}

      {step === 'acessibilidade' && (
        <StepAcessibilidadeScreen
          initialCameraEnabled={surveyData.cameraEnabled}
          initialMicEnabled={surveyData.micEnabled}
          onBack={(currentAccess) => {
            setSurveyData((prev) => ({ ...prev, ...currentAccess }));
            setStep('preferencias');
          }}
          onFinishOnboarding={handleSaveAll}
        />
      )}

      {saving && (
        <View style={styles.savingOverlay}>
          <View style={styles.savingCard}>
            <ActivityIndicator size="large" color={theme.colors.secondary} />
            <Text style={styles.savingText}>Salvando suas preferências...</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  savingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 10, 9, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  savingCard: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    paddingHorizontal: 28,
    paddingVertical: 22,
    alignItems: 'center',
    gap: 12,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    elevation: 8,
  },
  savingText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.blackContour,
  },
});

export default PersonalizationFlowScreen;
