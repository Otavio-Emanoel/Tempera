import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { theme } from '../constants/theme';

import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { PersonalizationFlowScreen } from '../features/onboarding/screens/PersonalizationFlowScreen';
import { RecipeDetailScreen } from '../features/recipes/screens/RecipeDetailScreen';
import { CookingModeScreen } from '../features/recipes/screens/CookingModeScreen';
import { CookingHistoryScreen } from '../features/history/screens/CookingHistoryScreen';
import { AchievementsScreen } from '../features/gamification/screens/AchievementsScreen';
import { SubscriptionScreen } from '../features/payments/screens/SubscriptionScreen';
import { CreateRecipeScreen } from '../features/recipes/screens/CreateRecipeScreen';

import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';

const RootStack = createNativeStackNavigator<RootStackParamList>();

const AuthScreen: React.FC = () => {
  const { authInitialRoute, finishAuthSuccess, finishRegisterSuccess, enterAsGuest } = useAuth();
  return (
    <AuthNavigator
      key={authInitialRoute}
      initialRouteName={authInitialRoute}
      onFinishAuth={finishAuthSuccess}
      onRegisterSuccess={finishRegisterSuccess}
      onEnterAsGuest={enterAsGuest}
    />
  );
};

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isLoading, pendingPostRegisterPersonalization } = useAuth();
  const { highContrastMode } = useAccessibility();

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, highContrastMode && { backgroundColor: '#09090B' }]}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={theme.colors.whiteChef} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={highContrastMode ? 'light' : 'dark'} />
      <NavigationContainer>
      <RootStack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {!isAuthenticated ? (
          <RootStack.Screen name="Auth" component={AuthScreen} />
        ) : pendingPostRegisterPersonalization ? (
          <RootStack.Screen
            name="Personalization"
            component={PersonalizationFlowScreen}
            initialParams={{ mode: 'postRegister', startAtOffer: true }}
            options={{ animation: 'fade' }}
          />
        ) : (
          <>
            <RootStack.Screen name="Main" component={MainTabNavigator} />
            <RootStack.Screen
              name="Personalization"
              component={PersonalizationFlowScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <RootStack.Screen
              name="RecipeDetail"
              component={RecipeDetailScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <RootStack.Screen
              name="CookingMode"
              component={CookingModeScreen}
              options={{ animation: 'fade', gestureEnabled: false }}
            />
            <RootStack.Screen
              name="CookingHistory"
              component={CookingHistoryScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <RootStack.Screen
              name="Achievements"
              component={AchievementsScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <RootStack.Screen
              name="Subscription"
              component={SubscriptionScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <RootStack.Screen
              name="CreateRecipe"
              component={CreateRecipeScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
          </>
        )}
      </RootStack.Navigator>
    </NavigationContainer>
    </>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
