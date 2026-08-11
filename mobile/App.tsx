import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Animated } from 'react-native';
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

  // Valores de Animação de Saída e Entrada entre Telas
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  const navigateWithAnimation = (nextScreen: AuthScreenState) => {
    if (nextScreen === currentScreen) return;

    // 1. Animação de Saída (Exit)
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -15,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. Troca de Tela
      setCurrentScreen(nextScreen);
      slideAnim.setValue(20);

      // 3. Animação de Entrada (Enter)
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 7,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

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
    navigateWithAnimation('authChoice');
  };

  const handleNavigateToLogin = () => {
    setIsGuestUser(false);
    navigateWithAnimation('login');
  };

  const handleNavigateToRegister = () => {
    setIsGuestUser(false);
    navigateWithAnimation('register');
  };

  const handleNavigateToGuest = () => {
    setIsGuestUser(true);
    navigateWithAnimation('guestSurveyOffer');
  };

  const handleBackToAuthChoice = () => {
    navigateWithAnimation('authChoice');
  };

  const handleAcceptSurvey = () => {
    navigateWithAnimation('stepRestricoes');
  };

  const handleSkipSurvey = () => {
    navigateWithAnimation('home');
  };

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
    navigateWithAnimation('stepHabilidade');
  };

  const handleNextFromHabilidade = (level: SkillLevel) => {
    setSurveyData((prev) => ({
      ...prev,
      skillLevel: level,
    }));
    navigateWithAnimation('stepPreferencias');
  };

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
    navigateWithAnimation('stepAcessibilidade');
  };

  const handleBackFromHabilidade = (currentLevel: SkillLevel) => {
    setSurveyData((prev) => ({
      ...prev,
      skillLevel: currentLevel,
    }));
    navigateWithAnimation('stepRestricoes');
  };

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
    navigateWithAnimation('stepHabilidade');
  };

  const handleBackFromAcessibilidade = (currentData: {
    cameraEnabled: boolean;
    micEnabled: boolean;
  }) => {
    setSurveyData((prev) => ({
      ...prev,
      cameraEnabled: currentData.cameraEnabled,
      micEnabled: currentData.micEnabled,
    }));
    navigateWithAnimation('stepPreferencias');
  };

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
    navigateWithAnimation('home');
  };

  const handleCreateAccountFromModal = () => {
    setShowSuccessModal(false);
    setIsGuestUser(false);
    navigateWithAnimation('register');
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.animatedContentWrapper,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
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
            onLoginSuccess={() => navigateWithAnimation('home')}
          />
        )}
        {currentScreen === 'register' && (
          <RegisterScreen
            onBack={handleBackToAuthChoice}
            onNavigateToLogin={handleNavigateToLogin}
            onRegisterSuccess={() => navigateWithAnimation('home')}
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
            onBack={() => navigateWithAnimation('guestSurveyOffer')}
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
      </Animated.View>

      {/* MODAL DE CELEBRAÇÃO NANO */}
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
  animatedContentWrapper: {
    flex: 1,
  },
});
