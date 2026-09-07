import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import type { MainTabParamList } from './types';

import { FeedScreen } from '../features/feed/screens/FeedScreen';
import { MealPlannerScreen } from '../features/meal-planner/screens/MealPlannerScreen';
import { AiFridgeScreen } from '../features/ai-fridge/screens/AiFridgeScreen';
import { ShoppingListScreen } from '../features/shopping-list/screens/ShoppingListScreen';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';

import {
  HomeIcon,
  CalendarIcon,
  SparklesIcon,
  ShoppingCartIcon,
  UserIcon,
} from '../components/common/VectorIcons';

const Tab = createBottomTabNavigator<MainTabParamList>();

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.floatingWrapper} pointerEvents="box-none">
      <View style={styles.dockShadowContainer}>
        <View style={styles.dockGlassContainer}>
          {/* Camada Nativa de Desfoque Vidro Líquido (iOS Frosted Glass) */}
          <BlurView
            intensity={Platform.OS === 'ios' ? 85 : 95}
            tint="light"
            style={StyleSheet.absoluteFill}
          />

          {/* Brilho Especular Superior do Vidro (Top Reflection Highlight) */}
          <View style={styles.specularTopLine} />

          <View style={styles.tabBarContainer}>
            {state.routes.map((route, index) => {
              const isFocused = state.index === index;
              const isCenter = route.name === 'AiFridgeTab';

              const onPress = () => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });

                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              };

              const renderIcon = () => {
                const color = isFocused ? '#0C0A09' : '#8C8479';
                switch (route.name) {
                  case 'FeedTab':
                    return <HomeIcon size={21} color={color} />;
                  case 'MealPlannerTab':
                    return <CalendarIcon size={21} color={color} />;
                  case 'AiFridgeTab':
                    return <SparklesIcon size={23} color={isFocused ? '#FFFFFF' : '#0C0A09'} />;
                  case 'ShoppingListTab':
                    return <ShoppingCartIcon size={21} color={color} />;
                  case 'ProfileTab':
                    return <UserIcon size={21} color={color} />;
                  default:
                    return null;
                }
              };

              const getLabel = () => {
                switch (route.name) {
                  case 'FeedTab':
                    return 'Início';
                  case 'MealPlannerTab':
                    return 'Cardápio';
                  case 'AiFridgeTab':
                    return 'Geladeira';
                  case 'ShoppingListTab':
                    return 'Compras';
                  case 'ProfileTab':
                    return 'Perfil';
                  default:
                    return '';
                }
              };

              if (isCenter) {
                return (
                  <TouchableOpacity
                    key={route.key}
                    onPress={onPress}
                    activeOpacity={0.88}
                    style={styles.centerTabBtn}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isFocused }}
                    accessibilityLabel="Acessar Geladeira Inteligente com IA"
                  >
                    <View style={[styles.centerGlassOrb, isFocused && styles.centerGlassOrbActive]}>
                      {/* Reflexo Superior do Orbe de Vidro */}
                      <View style={styles.orbShine} />
                      {renderIcon()}
                    </View>
                    <Text style={[styles.centerTabLabel, isFocused && styles.centerTabLabelActive]}>
                      {getLabel()}
                    </Text>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={route.key}
                  onPress={onPress}
                  activeOpacity={0.72}
                  style={styles.tabItem}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isFocused }}
                  accessibilityLabel={getLabel()}
                >
                  <View style={[styles.liquidGlassPill, isFocused && styles.liquidGlassPillActive]}>
                    {renderIcon()}
                    {isFocused && <View style={styles.activeDot} />}
                  </View>
                  <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                    {getLabel()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};

export const MainTabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
    >
      <Tab.Screen name="FeedTab">
        {(props) => (
          <FeedScreen
            onNavigateToRecipe={(recipeId) => props.navigation.navigate('RecipeDetail', { recipeId })}
            onNavigateToCreateRecipe={() => props.navigation.navigate('CreateRecipe')}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="MealPlannerTab">
        {(props) => (
          <MealPlannerScreen
            onNavigateToRecipe={(recipeId) => props.navigation.navigate('RecipeDetail', { recipeId })}
            onNavigateToShoppingList={() => props.navigation.navigate('ShoppingListTab')}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="AiFridgeTab">
        {(props) => (
          <AiFridgeScreen
            onNavigateToRecipe={(recipeId) => props.navigation.navigate('RecipeDetail', { recipeId })}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="ShoppingListTab" component={ShoppingListScreen} />

      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'ios' ? 24 : 16,
    alignItems: 'center',
    zIndex: 99,
  },
  dockShadowContainer: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 36,
    shadowColor: '#1F1404',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 16,
    backgroundColor: 'transparent',
  },
  dockGlassContainer: {
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.75)',
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomColor: 'rgba(255, 255, 255, 0.45)',
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255, 253, 248, 0.72)' : 'rgba(255, 250, 243, 0.92)',
  },
  specularTopLine: {
    position: 'absolute',
    top: 1,
    left: 32,
    right: 32,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    zIndex: 1,
  },
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    height: 66,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  liquidGlassPill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 18,
    backgroundColor: 'transparent',
    minWidth: 42,
    minHeight: 32,
  },
  liquidGlassPillActive: {
    backgroundColor: 'rgba(254, 215, 76, 0.32)',
    borderWidth: 1,
    borderColor: 'rgba(254, 215, 76, 0.65)',
    shadowColor: '#FED74C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  activeDot: {
    position: 'absolute',
    bottom: 2,
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#0C0A09',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#8C8479',
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  centerTabBtn: {
    flex: 1.15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -18,
    gap: 2,
  },
  centerGlassOrb: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F57820',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 12,
    overflow: 'hidden',
  },
  centerGlassOrbActive: {
    backgroundColor: '#F57820',
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.05 }],
  },
  orbShine: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 13,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  centerTabLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#8C8479',
    letterSpacing: 0.1,
  },
  centerTabLabelActive: {
    color: '#D8620D',
    fontWeight: '900',
  },
});
