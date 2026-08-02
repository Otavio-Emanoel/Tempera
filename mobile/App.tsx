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
  | 'stepPreferencias';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>('splash');
  const [surveyData, setSurveyData] = useState<{
    dietary: string[];
    textures: string[];
    skillLevel: SkillLevel;
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
  }>({
    dietary: [],
    textures: [],
    skillLevel: 0,
    cookingTime: '30min',
    portions: 2,
    favoriteIngredients: ['frango', 'massas'],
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

  // VOLTAR DO PASSO 2 PARA O PASSO 1 (PRESERVA O NÍVEL SELECIONADO)
  const handleBackFromHabilidade = (currentLevel: SkillLevel) => {
    setSurveyData((prev) => ({
      ...prev,
      skillLevel: currentLevel,
    }));
    setCurrentScreen('stepRestricoes');
  };

  // VOLTAR DO PASSO 3 PARA O PASSO 2 (PRESERVA TEMPO, PORÇÕES E INGREDIENTES)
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

  // PASSO 3 -> CONCLUIR PERFIL
  const handleFinishPreferencias = (prefData: {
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

    const timeLabels: Record<CookingTimeOption, string> = {
      '15min': 'Até 15 min ⚡',
      '30min': '15-30 min 🥗',
      '60min': '30-60 min 🥘',
      'weekend': '+1 hora 👨‍🍳',
    };

    Alert.alert(
      'Perfil Personalizado com Sucesso! 🎉',
      `O algoritmo do Tempera foi totalmente configurado!\n\n• Nível culinário: Nível ${surveyData.skillLevel + 1}\n• Tempo disponível: ${timeLabels[prefData.cookingTime]}\n• Porções: ${prefData.portions} pessoa(s)\n• Ingredientes favoritos: ${prefData.favoriteIngredients.length} selecionado(s)\n• Restrições alimentares: ${surveyData.dietary.length}`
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
          onFinishOnboarding={handleFinishPreferencias}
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
