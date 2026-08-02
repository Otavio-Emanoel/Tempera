import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from './src/features/auth/screens/AuthChoiceScreen';
import { LoginScreen } from './src/features/auth/screens/LoginScreen';
import { RegisterScreen } from './src/features/auth/screens/RegisterScreen';
import { theme } from './src/constants/theme';

type AuthScreenState = 'splash' | 'authChoice' | 'login' | 'register';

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

  const handleBackToAuthChoice = () => {
    setCurrentScreen('authChoice');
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
          onNavigateToGuest={() => {
            console.log('[Tempera Navigation] Usuário confirmou entrada como visitante!');
          }}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
