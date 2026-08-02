import React, { useState } from 'react';
import { StyleSheet, View, Alert } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from './src/features/auth/screens/AuthChoiceScreen';
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { RegisterScreen } from './src/features/auth/screens/RegisterScreen';
import { GuestSurveyOfferScreen } from './src/features/onboarding/screens/GuestSurveyOfferScreen';
import { StepRestricoesScreen } from './src/features/onboarding/screens/StepRestricoesScreen';
import { StepHabilidadeScreen } from './src/features/onboarding/screens/StepHabilidadeScreen';
import { SkillLevel } from './src/features/onboarding/components/SkillNanoHeader';
import { theme } from './src/constants/theme';

type AuthScreenState =
  | 'splash'
  | 'authChoice'
  | 'login'
  | 'register'
  | 'guestSurveyOffer'
  | 'stepRestricoes'
  | 'stepHabilidade';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>('splash');
  const [surveyData, setSurveyData] = useState<{
    dietary: string[];
    textures: string[];
    skillLevel: SkillLevel;
  }>({
    dietary: [],
    textures: [],
    skillLevel: 0,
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

  const handleNextFromRestricoes = (data: { dietary: string[]; textures: string[] }) => {
    setSurveyData((prev) => ({
      ...prev,
      dietary: data.dietary,
      textures: data.textures,
    }));
    setCurrentScreen('stepHabilidade');
  };

  const handleNextFromHabilidade = (level: SkillLevel) => {
    const levelNames = ['Iniciante 🍳', 'Intermediário 🥗', 'MasterChef Caseiro 👨‍🍳🔥'];
    Alert.alert(
      'Personalização Concluída! 🎉',
      `O algoritmo do Tempera foi configurado!\n\nNível selecionado: ${levelNames[level]}\nRestrições alimentares: ${surveyData.dietary.length}\nTexturas evitadas: ${surveyData.textures.length}`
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
          onBack={() => setCurrentScreen('guestSurveyOffer')}
          onNextStep={handleNextFromRestricoes}
        />
      )}
      {currentScreen === 'stepHabilidade' && (
        <StepHabilidadeScreen
          onBack={() => setCurrentScreen('stepRestricoes')}
          onNextStep={handleNextFromHabilidade}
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
