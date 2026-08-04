import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from './src/features/auth/screens/AuthChoiceScreen';
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { RegisterScreen } from './src/features/auth/screens/RegisterScreen';
import { GuestSurveyOfferScreen } from './src/features/onboarding/screens/GuestSurveyOfferScreen';
import { StepRestricoesScreen } from './src/features/onboarding/screens/StepRestricoesScreen';
import { StepHabilidadeScreen } from './src/features/onboarding/screens/StepHabilidadeScreen';
import { StepPreferenciasScreen } from './src/features/onboarding/screens/StepPreferenciasScreen';
import { StepAcessibilidadeScreen } from './src/features/onboarding/screens/StepAcessibilidadeScreen';
import { OnboardingSuccessModal } from './src/features/onboarding/components/OnboardingSuccessModal';
import { HomeScreen } from './src/features/home/screens/HomeScreen';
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
  | 'stepAcessibilidade'
  | 'home';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>('splash');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isGuestUser, setIsGuestUser] = useState(true);

  const [surveyData, setSurveyData] = useState<{
    diseases: string[];
    diets: string[];
    allergies: string[];
    textures: string[];
    skillLevel: SkillLevel;
    cookingTime: CookingTimeOption;
    portions: number;
    favoriteIngredients: string[];
    cameraEnabled: boolean;
    micEnabled: boolean;
  }>({
    diseases: [],
    diets: [],
    allergies: [],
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
    setIsGuestUser(false);
    setCurrentScreen('login');
  };

  const handleNavigateToRegister = () => {
    setIsGuestUser(false);
    setCurrentScreen('register');
  };

  const handleNavigateToGuest = () => {
    setIsGuestUser(true);
    setCurrentScreen('guestSurveyOffer');
  };

  const handleBackToAuthChoice = () => {
    setCurrentScreen('authChoice');
  };

  const handleAcceptSurvey = () => {
    setCurrentScreen('stepRestricoes');
  };

  // SE PULAR O QUESTIONÁRIO, VAI DIRETO PARA A HOMESCREEN
  const handleSkipSurvey = () => {
    setCurrentScreen('home');
  };

  // PASSO 1 (DOENÇAS -> DIETAS -> ALERGIAS -> TEXTURAS) -> PASSO 2 (HABILIDADE)
  const handleNextFromRestricoes = (data: {
    diseases: string[];
    diets: string[];
    allergies: string[];
    textures: string[];
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      diseases: data.diseases,
      diets: data.diets,
      allergies: data.allergies,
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

  // PASSO 4 -> EXIBE O MODAL CELEBRAÇÃO DO NANO E DEPOIS VAI PARA O FEED (HOMESCREEN)
  const handleFinishOnboarding = (accessData: {
    cameraEnabled: boolean;
    micEnabled: boolean;
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      cameraEnabled: accessData.cameraEnabled,
      micEnabled: accessData.micEnabled,
    }));

    setShowSuccessModal(true);
  };

  const handleExploreRecipesFromModal = () => {
    setShowSuccessModal(false);
    setCurrentScreen('home');
  };

  const handleCreateAccountFromModal = () => {
    setShowSuccessModal(false);
    setIsGuestUser(false);
    setCurrentScreen('register');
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
          onLoginSuccess={() => setCurrentScreen('home')}
        />
      )}
      {currentScreen === 'register' && (
        <RegisterScreen
          onBack={handleBackToAuthChoice}
          onNavigateToLogin={handleNavigateToLogin}
          onRegisterSuccess={() => setCurrentScreen('home')}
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
          initialDiseases={surveyData.diseases}
          initialDiets={surveyData.diets}
          initialAllergies={surveyData.allergies}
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
      {currentScreen === 'home' && (
        <HomeScreen
          isGuest={isGuestUser}
          userPreferences={surveyData}
          onNavigateToRegister={handleNavigateToRegister}
          onNavigateToLogin={handleNavigateToLogin}
        />
      )}

      {/* MODAL DE CONCLUÍDO / NANO CELEBRAÇÃO */}
      <OnboardingSuccessModal
        visible={showSuccessModal}
        isGuest={isGuestUser}
        onExploreRecipes={handleExploreRecipesFromModal}
        onCreateAccount={handleCreateAccountFromModal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
