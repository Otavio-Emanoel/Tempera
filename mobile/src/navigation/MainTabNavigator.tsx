import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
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
    <View style={styles.tabBarWrapper}>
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
            const color = isFocused ? '#0C0A09' : '#787878';
            switch (route.name) {
              case 'FeedTab':
                return <HomeIcon size={20} color={color} />;
              case 'MealPlannerTab':
                return <CalendarIcon size={20} color={color} />;
              case 'AiFridgeTab':
                return <SparklesIcon size={22} color="#0C0A09" />;
              case 'ShoppingListTab':
                return <ShoppingCartIcon size={20} color={color} />;
              case 'ProfileTab':
                return <UserIcon size={20} color={color} />;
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
                activeOpacity={0.85}
                style={styles.centerTabBtn}
              >
                <View style={[styles.centerTabCircle, isFocused && styles.centerTabCircleActive]}>
                  {renderIcon()}
                </View>
                <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                  {getLabel()}
                </Text>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.8}
              style={[styles.tabItem, isFocused && styles.tabItemActive]}
            >
              <View style={[styles.iconWrapper, isFocused && styles.iconWrapperActive]}>
                {renderIcon()}
              </View>
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                {getLabel()}
              </Text>
            </TouchableOpacity>
          );
        })}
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
  tabBarWrapper: {
    backgroundColor: '#FFF9F2',
    borderTopWidth: 3,
    borderTopColor: '#0C0A09',
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
    paddingTop: 6,
  },
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  tabItemActive: {},
  iconWrapper: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
  },
  iconWrapperActive: {
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#787878',
  },
  tabLabelActive: {
    color: '#0C0A09',
    fontWeight: '900',
  },
  centerTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -16,
    gap: 3,
  },
  centerTabCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  centerTabCircleActive: {
    backgroundColor: '#F57820',
    borderColor: '#0C0A09',
  },
});
