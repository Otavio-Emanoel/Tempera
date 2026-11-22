import type { NavigatorScreenParams } from '@react-navigation/native';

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
  RecipeDetail: { recipeId: string };
  CookingMode: { recipeId: string };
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
