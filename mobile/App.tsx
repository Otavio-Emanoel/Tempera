import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/contexts/AuthContext';
import { AccessibilityProvider } from './src/contexts/AccessibilityContext';
import { NetworkProvider } from './src/contexts/NetworkContext';
import { NetworkStatusOverlay } from './src/components/common/NetworkStatusOverlay';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AccessibilityProvider>
          <NetworkProvider>
            <StatusBar style="dark" />
            <View style={{ flex: 1 }}>
              <NetworkStatusOverlay />
              <RootNavigator />
            </View>
          </NetworkProvider>
        </AccessibilityProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
