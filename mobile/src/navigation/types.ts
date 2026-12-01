import type { NavigatorScreenParams } from '@react-navigation/native';

import type { Recipe } from '../types/api';

export type AuthStackParamList = {
  Splash: undefined;
  AuthChoice: undefined;
  Login: undefined;
  Register: undefined;
  GuestSurveyOffer: undefined;
  StepRestricoes: undefined;
  StepHabilidade: undefined;
  StepPreferencias: undefined;
  StepAcessibilidade: undefined;
};

export type MainTabParamList = {
  FeedTab: undefined;
  MealPlannerTab: undefined;
  AiFridgeTab: undefined;
  ShoppingListTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
  Personalization: { mode?: 'edit' | 'postRegister'; startAtOffer?: boolean } | undefined;
  RecipeDetail: { recipeId: string };
  CookingMode: { recipeId: string; recipe?: Recipe };
  CookingHistory: undefined;
  Achievements: undefined;
  Subscription: undefined;
  CreateRecipe: { recipeId?: string } | undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
