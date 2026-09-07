import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
  Easing,
} from 'react-native';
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

interface TabItemProps {
  routeName: keyof MainTabParamList;
  isFocused: boolean;
  onPress: () => void;
  label: string;
}

const TabItem: React.FC<TabItemProps> = ({ routeName, isFocused, onPress, label }) => {
  const pressAnim = useRef(new Animated.Value(1)).current;
  const focusAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(focusAnim, {
      toValue: isFocused ? 1 : 0,
      tension: 160,
      friction: 12,
      useNativeDriver: true,
    }).start();
  }, [isFocused, focusAnim]);

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.88,
      tension: 300,
      friction: 18,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      tension: 260,
      friction: 14,
      useNativeDriver: true,
    }).start();
  };

  const renderIcon = () => {
    const color = isFocused ? '#0C0A09' : '#8C8479';
    switch (routeName) {
      case 'FeedTab':
        return <HomeIcon size={21} color={color} />;
      case 'MealPlannerTab':
        return <CalendarIcon size={21} color={color} />;
      case 'ShoppingListTab':
        return <ShoppingCartIcon size={21} color={color} />;
      case 'ProfileTab':
        return <UserIcon size={21} color={color} />;
      default:
        return null;
    }
  };

  const pillScale = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 1],
  });

  const iconScale = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.06],
  });

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={1}
      style={styles.tabItem}
      accessibilityRole="button"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
    >
      <Animated.View style={[styles.tabContentWrapper, { transform: [{ scale: pressAnim }] }]}>
        <View style={styles.pillContainer}>
          {/* Pílula Líquida Ativa Animada */}
          <Animated.View
            style={[
              styles.liquidGlassPillActive,
              {
                opacity: focusAnim,
                transform: [{ scale: pillScale }],
              },
            ]}
          />
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>
            {renderIcon()}
          </Animated.View>
          {/* Indicador de Ponto Ativo Animado */}
          <Animated.View
            style={[
              styles.activeDot,
              {
                opacity: focusAnim,
                transform: [{ scale: focusAnim }],
              },
            ]}
          />
        </View>
        <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

interface CenterTabItemProps {
  isFocused: boolean;
  onPress: () => void;
  label: string;
}

const CenterTabItem: React.FC<CenterTabItemProps> = ({ isFocused, onPress, label }) => {
  const pressAnim = useRef(new Animated.Value(1)).current;
  const focusAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const wiggleAnim = useRef(new Animated.Value(0)).current;

  // Animação contínua sutil de respiração / flutuação viva (thread nativa)
  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatAnim]);

  // Micro-interações ao selecionar a aba central
  useEffect(() => {
    Animated.spring(focusAnim, {
      toValue: isFocused ? 1 : 0,
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();

    if (isFocused) {
      Animated.sequence([
        Animated.timing(wiggleAnim, {
          toValue: 1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(wiggleAnim, {
          toValue: -1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(wiggleAnim, {
          toValue: 0,
          duration: 110,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isFocused, focusAnim, wiggleAnim]);

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.88,
      tension: 300,
      friction: 18,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      tension: 260,
      friction: 14,
      useNativeDriver: true,
    }).start();
  };

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  const orbScale = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  const wiggleRotate = wiggleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={1}
      style={styles.centerTabBtn}
      hitSlop={{ top: 22, bottom: 8, left: 12, right: 12 }}
      accessibilityRole="button"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel="Acessar Geladeira Inteligente com IA"
    >
      <Animated.View
        style={[
          styles.centerOrbWrapper,
          {
            transform: [{ translateY }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.centerGlassOrb,
            isFocused && styles.centerGlassOrbActive,
            {
              transform: [{ scale: pressAnim }, { scale: orbScale }],
            },
          ]}
        >
          {/* Reflexo Especular Superior do Orbe de Vidro Líquido */}
          <View style={styles.orbShine} />

          {/* Ícone Sparkles com micro-animação mágica */}
          <Animated.View style={{ transform: [{ rotate: wiggleRotate }] }}>
            <SparklesIcon size={24} color={isFocused ? '#FFFFFF' : '#0C0A09'} />
          </Animated.View>
        </Animated.View>

        <Text style={[styles.centerTabLabel, isFocused && styles.centerTabLabelActive]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  return (
    <View style={styles.floatingWrapper} pointerEvents="box-none">
      <View style={styles.dockShadowContainer} pointerEvents="box-none">
        {/* Camada Nativa de Desfoque Vidro Líquido (clipping isolado apenas ao fundo) */}
        <View style={styles.dockGlassBackground} pointerEvents="none">
          <BlurView
            intensity={Platform.OS === 'ios' ? 85 : 95}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
          {/* Brilho Especular Superior do Vidro */}
          <View style={styles.specularTopLine} />
        </View>

        {/* Itens Interativos da Barra (sem overflow hidden, sem cortes no botão elevado) */}
        <View style={styles.tabBarContainer} pointerEvents="box-none">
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
                <CenterTabItem
                  key={route.key}
                  isFocused={isFocused}
                  onPress={onPress}
                  label={getLabel()}
                />
              );
            }

            return (
              <TabItem
                key={route.key}
                routeName={route.name as keyof MainTabParamList}
                isFocused={isFocused}
                onPress={onPress}
                label={getLabel()}
              />
            );
          })}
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
    height: 66,
    borderRadius: 36,
    shadowColor: '#1F1404',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 16,
    backgroundColor: 'transparent',
  },
  dockGlassBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
    height: 66,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  pillContainer: {
    width: 48,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  liquidGlassPillActive: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 17,
    backgroundColor: 'rgba(254, 215, 76, 0.32)',
    borderWidth: 1,
    borderColor: 'rgba(254, 215, 76, 0.65)',
    shadowColor: '#FED74C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  activeDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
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
    zIndex: 20,
  },
  centerOrbWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    gap: 2,
  },
  centerGlassOrb: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F57820',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 10,
    elevation: 14,
    overflow: 'hidden',
  },
  centerGlassOrbActive: {
    backgroundColor: '#F57820',
    borderColor: '#FFFFFF',
    shadowColor: '#F57820',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 14,
    elevation: 18,
  },
  orbShine: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 14,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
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
