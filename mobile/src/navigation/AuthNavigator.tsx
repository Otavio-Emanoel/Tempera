import React, { useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AuthStackParamList } from './types';

import { SplashScreen } from '../features/auth/screens/SplashScreen';
import { AuthChoiceScreen } from '../features/auth/screens/AuthChoiceScreen';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { RegisterScreen } from '../features/auth/screens/RegisterScreen';
import { GuestSurveyOfferScreen } from '../features/onboarding/screens/GuestSurveyOfferScreen';
import { StepRestricoesScreen } from '../features/onboarding/screens/StepRestricoesScreen';
import { StepHabilidadeScreen } from '../features/onboarding/screens/StepHabilidadeScreen';
import { StepPreferenciasScreen } from '../features/onboarding/screens/StepPreferenciasScreen';
import { StepAcessibilidadeScreen } from '../features/onboarding/screens/StepAcessibilidadeScreen';
import type { SkillLevel } from '../features/onboarding/components/SkillNanoHeader';
import type { CookingTimeOption } from '../features/onboarding/components/TimeNanoHeader';

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface AuthNavigatorProps {
  onFinishAuth: () => void;
  onEnterAsGuest?: () => void;
  initialRouteName?: keyof AuthStackParamList;
}

export const AuthNavigator: React.FC<AuthNavigatorProps> = ({
  onFinishAuth,
  onEnterAsGuest,
  initialRouteName = 'Splash',
}) => {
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

  const handleGuestEntry = () => {
    if (onEnterAsGuest) {
      onEnterAsGuest();
    } else {
      onFinishAuth();
    }
  };

  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Stack.Screen name="Splash">
        {({ navigation }) => (
          <SplashScreen onInitializationComplete={() => navigation.replace('AuthChoice')} />
        )}
      </Stack.Screen>

      <Stack.Screen name="AuthChoice">
        {({ navigation }) => (
          <AuthChoiceScreen
            onNavigateToLogin={() => navigation.navigate('Login')}
            onNavigateToRegister={() => navigation.navigate('Register')}
            onNavigateToGuest={() => navigation.navigate('GuestSurveyOffer')}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="Login">
        {({ navigation }) => (
          <LoginScreen
            onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('AuthChoice'))}
            onNavigateToRegister={() => navigation.navigate('Register')}
            onLoginSuccess={onFinishAuth}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="Register">
        {({ navigation }) => (
          <RegisterScreen
            onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('AuthChoice'))}
            onNavigateToLogin={() => navigation.navigate('Login')}
            onRegisterSuccess={onFinishAuth}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="GuestSurveyOffer">
        {({ navigation }) => (
          <GuestSurveyOfferScreen
            onAcceptSurvey={() => navigation.navigate('StepRestricoes')}
            onSkipSurvey={handleGuestEntry}
            onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('AuthChoice'))}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="StepRestricoes">
        {({ navigation }) => (
          <StepRestricoesScreen
            initialDiseases={surveyData.diseases}
            initialDiets={surveyData.diets}
            initialAllergies={surveyData.allergies}
            initialTextures={surveyData.textures}
            onBack={() => navigation.goBack()}
            onNextStep={(data) => {
              setSurveyData((prev) => ({ ...prev, ...data }));
              navigation.navigate('StepHabilidade');
            }}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="StepHabilidade">
        {({ navigation }) => (
          <StepHabilidadeScreen
            initialLevel={surveyData.skillLevel}
            onBack={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('StepRestricoes');
              }
            }}
            onNextStep={(level) => {
              setSurveyData((prev) => ({ ...prev, skillLevel: level }));
              navigation.navigate('StepPreferencias');
            }}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="StepPreferencias">
        {({ navigation }) => (
          <StepPreferenciasScreen
            initialCookingTime={surveyData.cookingTime}
            initialPortions={surveyData.portions}
            initialFavoriteIngredients={surveyData.favoriteIngredients}
            onBack={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('StepHabilidade');
              }
            }}
            onFinishOnboarding={(prefData) => {
              setSurveyData((prev) => ({ ...prev, ...prefData }));
              navigation.navigate('StepAcessibilidade');
            }}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="StepAcessibilidade">
        {({ navigation }) => (
          <StepAcessibilidadeScreen
            initialCameraEnabled={surveyData.cameraEnabled}
            initialMicEnabled={surveyData.micEnabled}
            onBack={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('StepPreferencias');
              }
            }}
            onFinishOnboarding={(accessData) => {
              setSurveyData((prev) => ({ ...prev, ...accessData }));
              handleGuestEntry();
            }}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
};
