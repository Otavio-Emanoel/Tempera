import React, { useState } from 'react';
import { StyleSheet, View, Alert } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from './src/features/auth/screens/AuthChoiceScreen';
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { RegisterScreen } from './src/features/auth/screens/RegisterScreen';
import { GuestSurveyOfferScreen } from './src/features/onboarding/screens/GuestSurveyOfferScreen';
import { theme } from './src/constants/theme';

type AuthScreenState = 'splash' | 'authChoice' | 'login' | 'register' | 'guestSurveyOffer';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AuthScreenState>('splash');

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
    Alert.alert(
      'Questionário de Sabores 📋',
      'Iniciando o questionário para o algoritmo aprender suas preferências!'
    );
  };

  const handleSkipSurvey = () => {
    Alert.alert(
      'Bem-vindo ao Feed! 🍳',
      'Explorando receitas gerais como visitante.'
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
