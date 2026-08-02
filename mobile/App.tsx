import React, { useState } from 'react';
import { StyleSheet, View, Alert } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from './src/features/auth/screens/AuthChoiceScreen';
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { RegisterScreen } from './src/features/auth/screens/RegisterScreen';
import { GuestSurveyOfferScreen } from './src/features/onboarding/screens/GuestSurveyOfferScreen';
import { StepRestricoesScreen } from './src/features/onboarding/screens/StepRestricoesScreen';
import { StepHabilidadeScreen } from './src/features/onboarding/screens/StepHabilidadeScreen';
import { StepPreferenciasScreen } from './src/features/onboarding/screens/StepPreferenciasScreen';
import { StepAcessibilidadeScreen } from './src/features/onboarding/screens/StepAcessibilidadeScreen';
import { SkillLevel } from './src/features/onboarding/components/SkillNanoHeader';
import { CookingTimeOption } from './src/features/onboarding/components/TimeNanoHeader';
import { theme } from './src/constants/theme';

type AuthScreenState =
  | 'splash'
  | 'authChoice'
  | 'login'
  | 'register'
  | 'guestSurveyOffer'
  | 'stepRestricoes'
  | 'stepHabilidade'
  | 'stepPreferencias'
  | 'stepAcessibilidade';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>('splash');
  const [surveyData, setSurveyData] = useState<{
    dietary: string[];
    textures: string[];
    skillLevel: SkillLevel;
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
    cameraEnabled: boolean;
    micEnabled: boolean;
  }>({
    dietary: [],
    textures: [],
    skillLevel: 0,
    cookingTime: '30min',
    portions: 2,
    favoriteIngredients: ['frango', 'massas'],
    cameraEnabled: true,
    micEnabled: true,
  });

  const handleInitializationComplete = () => {
    setCurrentScreen('authChoice');
  };

  const handleNavigateToLogin = () => {
    setCurrentScreen('login');
  };

  const handleNavigateToRegister = () => {
    setCurrentScreen('register');
  };

  const handleNavigateToGuest = () => {
    setCurrentScreen('guestSurveyOffer');
  };

  const handleBackToAuthChoice = () => {
    setCurrentScreen('authChoice');
  };

  const handleAcceptSurvey = () => {
    setCurrentScreen('stepRestricoes');
  };

  const handleSkipSurvey = () => {
    Alert.alert(
      'Bem-vindo ao Feed! 🍳',
      'Explorando receitas gerais como visitante.'
    );
  };

  // PASSO 1 -> PASSO 2
  const handleNextFromRestricoes = (data: { dietary: string[]; textures: string[] }) => {
    setSurveyData((prev) => ({
      ...prev,
      dietary: data.dietary,
      textures: data.textures,
    }));
    setCurrentScreen('stepHabilidade');
  };

  // PASSO 2 -> PASSO 3
  const handleNextFromHabilidade = (level: SkillLevel) => {
    setSurveyData((prev) => ({
      ...prev,
      skillLevel: level,
    }));
    setCurrentScreen('stepPreferencias');
  };

  // PASSO 3 -> PASSO 4
  const handleNextFromPreferencias = (prefData: {
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      cookingTime: prefData.cookingTime,
      portions: prefData.portions,
      favoriteIngredients: prefData.favoriteIngredients,
    }));
    setCurrentScreen('stepAcessibilidade');
  };

  // VOLTAR DO PASSO 2 PARA O PASSO 1
  const handleBackFromHabilidade = (currentLevel: SkillLevel) => {
    setSurveyData((prev) => ({
      ...prev,
      skillLevel: currentLevel,
    }));
    setCurrentScreen('stepRestricoes');
  };

  // VOLTAR DO PASSO 3 PARA O PASSO 2
  const handleBackFromPreferencias = (currentData: {
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      cookingTime: currentData.cookingTime,
      portions: currentData.portions,
      favoriteIngredients: currentData.favoriteIngredients,
    }));
    setCurrentScreen('stepHabilidade');
  };

  // VOLTAR DO PASSO 4 PARA O PASSO 3
  const handleBackFromAcessibilidade = (currentData: {
    cameraEnabled: boolean;
    micEnabled: boolean;
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      cameraEnabled: currentData.cameraEnabled,
      micEnabled: currentData.micEnabled,
    }));
    setCurrentScreen('stepPreferencias');
  };

  // PASSO 4 -> FINALIZAR ONBOARDING
  const handleFinishOnboarding = (accessData: {
    cameraEnabled: boolean;
    micEnabled: boolean;
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      cameraEnabled: accessData.cameraEnabled,
      micEnabled: accessData.micEnabled,
    }));

    const timeLabels: Record<CookingTimeOption, string> = {
      '15min': 'Até 15 min ⚡',
      '30min': '15-30 min 🥗',
      '60min': '30-60 min 🥘',
      'weekend': '+1 hora 👨‍🍳',
    };

    Alert.alert(
      'Onboarding Concluído! 🎉🍳',
      `O Tempera foi 100% calibrado para você!\n\n• Nível: Nível ${surveyData.skillLevel + 1}\n• Gestos (MediaPipe): ${accessData.cameraEnabled ? 'Ativado 🖐️' : 'Desativado'}\n• Voz: ${accessData.micEnabled ? 'Ativado 🎙️' : 'Desativado'}\n• Tempo: ${timeLabels[surveyData.cookingTime]}\n• Porções: ${surveyData.portions} pessoa(s)`
    );
  };

  return (
    <View style={styles.container}>
      {currentScreen === 'splash' && (
        <SplashScreen onInitializationComplete={handleInitializationComplete} />
      )}
      {currentScreen === 'authChoice' && (
        <AuthChoiceScreen
          onNavigateToLogin={handleNavigateToLogin}
          onNavigateToRegister={handleNavigateToRegister}
          onNavigateToGuest={handleNavigateToGuest}
        />
      )}
      {currentScreen === 'login' && (
        <LoginScreen
          onBack={handleBackToAuthChoice}
          onNavigateToRegister={handleNavigateToRegister}
          onLoginSuccess={handleBackToAuthChoice}
        />
      )}
      {currentScreen === 'register' && (
        <RegisterScreen
          onBack={handleBackToAuthChoice}
          onNavigateToLogin={handleNavigateToLogin}
          onRegisterSuccess={handleBackToAuthChoice}
        />
      )}
      {currentScreen === 'guestSurveyOffer' && (
        <GuestSurveyOfferScreen
          onAcceptSurvey={handleAcceptSurvey}
          onSkipSurvey={handleSkipSurvey}
        />
      )}
      {currentScreen === 'stepRestricoes' && (
        <StepRestricoesScreen
          initialDietary={surveyData.dietary}
          initialTextures={surveyData.textures}
          onBack={() => setCurrentScreen('guestSurveyOffer')}
          onNextStep={handleNextFromRestricoes}
        />
      )}
      {currentScreen === 'stepHabilidade' && (
        <StepHabilidadeScreen
          initialLevel={surveyData.skillLevel}
          onBack={handleBackFromHabilidade}
          onNextStep={handleNextFromHabilidade}
        />
      )}
      {currentScreen === 'stepPreferencias' && (
        <StepPreferenciasScreen
          initialCookingTime={surveyData.cookingTime}
          initialPortions={surveyData.portions}
          initialFavoriteIngredients={surveyData.favoriteIngredients}
          onBack={handleBackFromPreferencias}
          onFinishOnboarding={handleNextFromPreferencias}
        />
      )}
      {currentScreen === 'stepAcessibilidade' && (
        <StepAcessibilidadeScreen
          initialCameraEnabled={surveyData.cameraEnabled}
          initialMicEnabled={surveyData.micEnabled}
          onBack={handleBackFromAcessibilidade}
          onFinishOnboarding={handleFinishOnboarding}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
