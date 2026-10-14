import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';

import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { RecipeDetailScreen } from '../features/recipes/screens/RecipeDetailScreen';
import { CookingModeScreen } from '../features/recipes/screens/CookingModeScreen';
import { CookingHistoryScreen } from '../features/history/screens/CookingHistoryScreen';
import { AchievementsScreen } from '../features/gamification/screens/AchievementsScreen';
import { SubscriptionScreen } from '../features/payments/screens/SubscriptionScreen';
import { CreateRecipeScreen } from '../features/recipes/screens/CreateRecipeScreen';

import { useAuth } from '../contexts/AuthContext';

const RootStack = createNativeStackNavigator<RootStackParamList>();

const AuthScreen: React.FC = () => {
  const { authInitialRoute, finishAuthSuccess, enterAsGuest } = useAuth();
  return (
    <AuthNavigator
      initialRouteName={authInitialRoute}
      onFinishAuth={finishAuthSuccess}
      onEnterAsGuest={enterAsGuest}
    />
  );
};

export const RootNavigator: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <NavigationContainer>
      <RootStack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {!isAuthenticated ? (
          <RootStack.Screen name="Auth" component={AuthScreen} />
        ) : (
          <>
            <RootStack.Screen name="Main" component={MainTabNavigator} />
            <RootStack.Screen
              name="RecipeDetail"
              component={RecipeDetailScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <RootStack.Screen
              name="CookingMode"
              component={CookingModeScreen}
              options={{ animation: 'fade' }}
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
  );
};
