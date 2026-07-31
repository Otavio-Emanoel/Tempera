import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from './src/features/auth/screens/AuthChoiceScreen';
import { theme } from './src/constants/theme';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'splash' | 'authChoice'>('splash');

  const handleInitializationComplete = () => {
    // Transição acionada 1s após o carregamento da SplashScreen
    setCurrentScreen('authChoice');
  };

  const handleNavigateToLogin = () => {
    console.log('[Tempera Navigation] Solicitado redirecionamento para a Tela de Login.');
  };

  const handleNavigateToRegister = () => {
    console.log('[Tempera Navigation] Solicitado redirecionamento para a Tela de Cadastro.');
  };

  return (
    <View style={styles.container}>
      {currentScreen === 'splash' ? (
        <SplashScreen onInitializationComplete={handleInitializationComplete} />
      ) : (
        <AuthChoiceScreen
          onNavigateToLogin={handleNavigateToLogin}
          onNavigateToRegister={handleNavigateToRegister}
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
