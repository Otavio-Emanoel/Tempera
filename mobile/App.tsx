import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SplashScreen } from './src/features/auth/screens/SplashScreen';
import { theme } from './src/constants/theme';

export default function App() {
  const handleInitializationComplete = () => {
    // Ponto de transição para verificação de sessão, navegação ou slider de onboarding
    console.log('[Tempera Mobile] Inicialização concluída com sucesso.');
  };

  return (
    <View style={styles.container}>
      <SplashScreen onInitializationComplete={handleInitializationComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
