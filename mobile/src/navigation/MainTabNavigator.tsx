import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Animated,
  Easing,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

export type TabBarMode = 'native' | 'styled';

// Gerenciamento de estado global reativo para alternar entre os modos de navbar
let currentTabBarMode: TabBarMode = Platform.OS === 'ios' ? 'native' : 'styled';
const modeListeners = new Set<(mode: TabBarMode) => void>();

export const getTabBarMode = (): TabBarMode => currentTabBarMode;

export const setTabBarMode = (mode: TabBarMode) => {
  currentTabBarMode = mode;
  modeListeners.forEach((listener) => listener(mode));
};

export const toggleTabBarMode = () => {
  setTabBarMode(currentTabBarMode === 'native' ? 'styled' : 'native');
};

export const useTabBarMode = () => {
  const [mode, setMode] = useState<TabBarMode>(currentTabBarMode);

  useEffect(() => {
    modeListeners.add(setMode);
    return () => {
      modeListeners.delete(setMode);
    };
  }, []);

  return {
    mode,
    toggleMode: toggleTabBarMode,
    setMode: setTabBarMode,
  };
};

const TAB_NAMES: (keyof MainTabParamList)[] = [
  'FeedTab',
  'MealPlannerTab',
  'AiFridgeTab',
  'ShoppingListTab',
  'ProfileTab',
];

const TAB_LABELS: Record<keyof MainTabParamList, string> = {
  FeedTab: 'Início',
  MealPlannerTab: 'Cardápio',
  AiFridgeTab: 'Geladeira',
  ShoppingListTab: 'Compras',
  ProfileTab: 'Perfil',
};

// ============================================================================
// 1. COMPONENTE NATIVO DO IOS COM LIQUID GLASS (Apple HIG Standard)
// Sem cortes, sem orbe gigante artificial, integrado à Safe Area do iPhone
// com a bolha translúcida de vidro líquido deslizante e arrastável.
// ============================================================================
const IosNativeLiquidGlassTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(360);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const tabWidth = barWidth / 5;
  const pillWidth = Math.min(tabWidth - 6, 56);
  const pillHeight = 38;

  const getTabLeft = useCallback(
    (index: number) => tabWidth * index + (tabWidth - pillWidth) / 2,
    [tabWidth, pillWidth]
  );

  const slideAnim = useRef(new Animated.Value(getTabLeft(state.index))).current;
  const stretchAnim = useRef(new Animated.Value(1)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  const isDragging = useRef(false);
  const currentX = useRef(getTabLeft(state.index));
  const startX = useRef(getTabLeft(state.index));
  const longPressTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const listenerId = slideAnim.addListener(({ value }) => {
      currentX.current = value;
    });
    return () => {
      slideAnim.removeListener(listenerId);
    };
  }, [slideAnim]);

  useEffect(() => {
    if (!isDragging.current && barWidth > 0) {
      const targetX = getTabLeft(state.index);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: targetX,
          tension: 190,
          friction: 14,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(stretchAnim, {
            toValue: 1.18,
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.spring(stretchAnim, {
            toValue: 1.0,
            tension: 220,
            friction: 11,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [state.index, barWidth, getTabLeft, slideAnim, stretchAnim]);

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dx) > 3,
      onMoveShouldSetPanResponderCapture: (_, gestureState) => Math.abs(gestureState.dx) > 3,
      onPanResponderGrant: () => {
        isDragging.current = true;
        startX.current = currentX.current;

        // Suporte para alternar modos ao segurar por 1.2s
        longPressTimeout.current = setTimeout(() => {
          toggleTabBarMode();
        }, 1200);

        Animated.spring(pressAnim, {
          toValue: 0.94,
          tension: 300,
          friction: 18,
          useNativeDriver: true,
        }).start();

        Animated.spring(stretchAnim, {
          toValue: 1.14,
          tension: 240,
          friction: 12,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > 6 && longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }

        const minX = getTabLeft(0);
        const maxX = getTabLeft(4);
        const nextX = Math.max(minX - 8, Math.min(maxX + 8, startX.current + gestureState.dx));
        slideAnim.setValue(nextX);

        const currentCenter = nextX + pillWidth / 2;
        const currentIdx = Math.max(0, Math.min(4, Math.floor(currentCenter / tabWidth)));
        setHoveredIndex(currentIdx);
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }

        isDragging.current = false;
        setHoveredIndex(null);

        Animated.spring(pressAnim, {
          toValue: 1,
          tension: 260,
          friction: 14,
          useNativeDriver: true,
        }).start();

        Animated.spring(stretchAnim, {
          toValue: 1,
          tension: 200,
          friction: 11,
          useNativeDriver: true,
        }).start();

        const isTap = Math.abs(gestureState.dx) < 6;
        let targetIndex: number;

        if (isTap) {
          const touchX = evt.nativeEvent.locationX;
          targetIndex = Math.max(0, Math.min(4, Math.floor(touchX / tabWidth)));
        } else {
          const currentPillCenter = currentX.current + pillWidth / 2;
          const momentumCenter = currentPillCenter + gestureState.vx * 35;
          targetIndex = Math.max(0, Math.min(4, Math.floor(momentumCenter / tabWidth)));
        }

        const targetX = getTabLeft(targetIndex);
        Animated.spring(slideAnim, {
          toValue: targetX,
          velocity: isTap ? 0 : gestureState.vx,
          tension: 190,
          friction: 14,
          useNativeDriver: true,
        }).start();

        const targetRoute = state.routes[targetIndex];
        if (targetRoute && state.index !== targetIndex) {
          const event = navigation.emit({
            type: 'tabPress',
            target: targetRoute.key,
            canPreventDefault: true,
          });

          if (!event.defaultPrevented) {
            navigation.navigate(targetRoute.name);
          }
        }
      },
      onPanResponderTerminate: () => {
        if (longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }
        isDragging.current = false;
        setHoveredIndex(null);
        Animated.spring(pressAnim, { toValue: 1, tension: 260, friction: 14, useNativeDriver: true }).start();
        Animated.spring(stretchAnim, { toValue: 1, tension: 200, friction: 11, useNativeDriver: true }).start();
        const targetX = getTabLeft(state.index);
        Animated.spring(slideAnim, { toValue: targetX, tension: 180, friction: 14, useNativeDriver: true }).start();
      },
    });
  }, [getTabLeft, pillWidth, tabWidth, slideAnim, pressAnim, stretchAnim, state.routes, state.index, navigation]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0 && width !== barWidth) {
      setBarWidth(width);
    }
  };

  const activeIndex = hoveredIndex !== null ? hoveredIndex : state.index;

  const stretchY = stretchAnim.interpolate({
    inputRange: [1, 1.25],
    outputRange: [1, 0.88],
  });

  return (
    <View
      style={[
        styles.nativeBarContainer,
        {
          paddingBottom: insets.bottom,
          height: 52 + insets.bottom,
        },
      ]}
      pointerEvents="box-none"
    >
      {/* Fundo Nativo iOS com Desfoque Ultra Fino (UIBlurEffect) */}
      <BlurView
        intensity={Platform.OS === 'ios' ? 95 : 100}
        tint="light"
        style={StyleSheet.absoluteFill}
      />
      {/* Separador Superior Hairline Nativo do iOS */}
      <View style={styles.nativeHairlineTop} />

      {/* Camada Interativa com Suporte a Drag e Toque */}
      <View
        style={styles.nativeInteractiveArea}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        {/* Bolha de Vidro Líquido Deslizante e Arrastável */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.nativeSlidingPillOuter,
            {
              width: pillWidth,
              height: pillHeight,
              transform: [{ translateX: slideAnim }, { scale: pressAnim }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.nativeSlidingPillInner,
              {
                transform: [{ scaleX: stretchAnim }, { scaleY: stretchY }],
              },
            ]}
          >
            {/* Brilho Especular Superior do Vidro Líquido */}
            <View style={styles.nativePillShine} />
            {/* Ponto de Foco Inferior */}
            <View style={styles.nativeActiveDot} />
          </Animated.View>
        </Animated.View>

        {/* 5 Abas Nativas Perfeitamente Alinhadas */}
        {TAB_NAMES.map((routeName, index) => {
          const isTabActive = activeIndex === index;
          const label = TAB_LABELS[routeName];

          const renderIcon = () => {
            const color = isTabActive ? '#0C0A09' : '#8E8E93';
            switch (routeName) {
              case 'FeedTab':
                return <HomeIcon size={22} color={color} />;
              case 'MealPlannerTab':
                return <CalendarIcon size={22} color={color} />;
              case 'AiFridgeTab':
                return <SparklesIcon size={23} color={isTabActive ? '#D97706' : color} />;
              case 'ShoppingListTab':
                return <ShoppingCartIcon size={22} color={color} />;
              case 'ProfileTab':
                return <UserIcon size={22} color={color} />;
              default:
                return null;
            }
          };

          return (
            <View
              key={routeName}
              style={styles.nativeTabItem}
              pointerEvents="none"
              accessibilityRole="button"
              accessibilityState={{ selected: isTabActive }}
              accessibilityLabel={label}
            >
              <View style={[styles.nativeTabContent, isTabActive && styles.nativeTabContentActive]}>
                <View style={styles.nativeIconContainer}>
                  {renderIcon()}
                </View>
                <Text
                  style={[
                    styles.nativeTabLabel,
                    isTabActive && styles.nativeTabLabelActive,
                    routeName === 'AiFridgeTab' && isTabActive && styles.nativeFridgeLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

// ============================================================================
// 2. COMPONENTE ESTILIZADO TEMPERA (Floating Dock com Orbe 3D Central)
// Versão estilizada para Android ou para quem prefere a ilha flutuante com orbe.
// ============================================================================
const StyledLiquidGlassTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const [barWidth, setBarWidth] = useState(360);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const tabWidth = barWidth / 5;
  const pillWidth = Math.min(tabWidth - 8, 54);
  const pillHeight = 36;

  const getTabLeft = useCallback(
    (index: number) => tabWidth * index + (tabWidth - pillWidth) / 2,
    [tabWidth, pillWidth]
  );

  const slideAnim = useRef(new Animated.Value(getTabLeft(state.index))).current;
  const stretchAnim = useRef(new Animated.Value(1)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const wiggleAnim = useRef(new Animated.Value(0)).current;

  const isDragging = useRef(false);
  const currentX = useRef(getTabLeft(state.index));
  const startX = useRef(getTabLeft(state.index));
  const longPressTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const listenerId = slideAnim.addListener(({ value }) => {
      currentX.current = value;
    });
    return () => {
      slideAnim.removeListener(listenerId);
    };
  }, [slideAnim]);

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

  useEffect(() => {
    if (!isDragging.current && barWidth > 0) {
      const targetX = getTabLeft(state.index);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: targetX,
          tension: 180,
          friction: 14,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(stretchAnim, {
            toValue: 1.2,
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.spring(stretchAnim, {
            toValue: 1.0,
            tension: 220,
            friction: 11,
            useNativeDriver: true,
          }),
        ]),
      ]).start();

      if (state.index === 2) {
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
    }
  }, [state.index, barWidth, getTabLeft, slideAnim, stretchAnim, wiggleAnim]);

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dx) > 3,
      onMoveShouldSetPanResponderCapture: (_, gestureState) => Math.abs(gestureState.dx) > 3,
      onPanResponderGrant: () => {
        isDragging.current = true;
        startX.current = currentX.current;

        longPressTimeout.current = setTimeout(() => {
          toggleTabBarMode();
        }, 1200);

        Animated.spring(pressAnim, {
          toValue: 0.92,
          tension: 300,
          friction: 18,
          useNativeDriver: true,
        }).start();

        Animated.spring(stretchAnim, {
          toValue: 1.15,
          tension: 240,
          friction: 12,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderMove: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > 6 && longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }

        const minX = getTabLeft(0);
        const maxX = getTabLeft(4);
        const nextX = Math.max(minX - 12, Math.min(maxX + 12, startX.current + gestureState.dx));
        slideAnim.setValue(nextX);

        const currentCenter = nextX + pillWidth / 2;
        const currentIdx = Math.max(0, Math.min(4, Math.floor(currentCenter / tabWidth)));
        setHoveredIndex(currentIdx);
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }

        isDragging.current = false;
        setHoveredIndex(null);

        Animated.spring(pressAnim, {
          toValue: 1,
          tension: 260,
          friction: 14,
          useNativeDriver: true,
        }).start();

        Animated.spring(stretchAnim, {
          toValue: 1,
          tension: 200,
          friction: 11,
          useNativeDriver: true,
        }).start();

        const isTap = Math.abs(gestureState.dx) < 6;
        let targetIndex: number;

        if (isTap) {
          const touchX = evt.nativeEvent.locationX;
          targetIndex = Math.max(0, Math.min(4, Math.floor(touchX / tabWidth)));
        } else {
          const currentPillCenter = currentX.current + pillWidth / 2;
          const momentumCenter = currentPillCenter + gestureState.vx * 35;
          targetIndex = Math.max(0, Math.min(4, Math.floor(momentumCenter / tabWidth)));
        }

        const targetX = getTabLeft(targetIndex);
        Animated.spring(slideAnim, {
          toValue: targetX,
          velocity: isTap ? 0 : gestureState.vx,
          tension: 180,
          friction: 14,
          useNativeDriver: true,
        }).start();

        const targetRoute = state.routes[targetIndex];
        if (targetRoute && state.index !== targetIndex) {
          const event = navigation.emit({
            type: 'tabPress',
            target: targetRoute.key,
            canPreventDefault: true,
          });

          if (!event.defaultPrevented) {
            navigation.navigate(targetRoute.name);
          }
        }
      },
      onPanResponderTerminate: () => {
        if (longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }
        isDragging.current = false;
        setHoveredIndex(null);
        Animated.spring(pressAnim, { toValue: 1, tension: 260, friction: 14, useNativeDriver: true }).start();
        Animated.spring(stretchAnim, { toValue: 1, tension: 200, friction: 11, useNativeDriver: true }).start();
        const targetX = getTabLeft(state.index);
        Animated.spring(slideAnim, { toValue: targetX, tension: 180, friction: 14, useNativeDriver: true }).start();
      },
    });
  }, [getTabLeft, pillWidth, tabWidth, slideAnim, pressAnim, stretchAnim, state.routes, state.index, navigation]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0 && width !== barWidth) {
      setBarWidth(width);
    }
  };

  const activeIndex = hoveredIndex !== null ? hoveredIndex : state.index;

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  const wiggleRotate = wiggleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const stretchY = stretchAnim.interpolate({
    inputRange: [1, 1.25],
    outputRange: [1, 0.86],
  });

  return (
    <View style={styles.floatingWrapper} pointerEvents="box-none">
      <View style={styles.dockShadowContainer} pointerEvents="box-none">
        <View style={styles.dockGlassBackground} pointerEvents="none">
          <BlurView
            intensity={Platform.OS === 'ios' ? 85 : 95}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.specularTopLine} />
        </View>

        <View
          style={styles.tabBarContainer}
          onLayout={handleLayout}
          hitSlop={{ top: 22, bottom: 8, left: 0, right: 0 }}
          {...panResponder.panHandlers}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingPillOuter,
              {
                width: pillWidth,
                height: pillHeight,
                transform: [{ translateX: slideAnim }, { scale: pressAnim }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.slidingPillInner,
                {
                  transform: [{ scaleX: stretchAnim }, { scaleY: stretchY }],
                },
              ]}
            >
              <View style={styles.pillSpecularShine} />
              <View style={styles.pillActiveDot} />
            </Animated.View>
          </Animated.View>

          {TAB_NAMES.map((routeName, index) => {
            const isCenter = routeName === 'AiFridgeTab';
            const isTabActive = activeIndex === index;
            const label = TAB_LABELS[routeName];

            if (isCenter) {
              return (
                <View key={routeName} style={styles.centerTabBtn} pointerEvents="none">
                  <Animated.View
                    style={[
                      styles.centerOrbWrapper,
                      {
                        transform: [{ translateY }],
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.centerGlassOrb,
                        isTabActive && styles.centerGlassOrbActive,
                      ]}
                    >
                      <View style={styles.orbShine} />
                      <Animated.View
                        style={{
                          transform: [{ rotate: isTabActive ? wiggleRotate : '0deg' }],
                        }}
                      >
                        <SparklesIcon size={24} color={isTabActive ? '#FFFFFF' : '#0C0A09'} />
                      </Animated.View>
                    </View>

                    <Text
                      style={[
                        styles.centerTabLabel,
                        isTabActive && styles.centerTabLabelActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </Animated.View>
                </View>
              );
            }

            const renderIcon = () => {
              const color = isTabActive ? '#0C0A09' : '#8C8479';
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

            return (
              <View
                key={routeName}
                style={styles.tabItem}
                pointerEvents="none"
                accessibilityRole="button"
                accessibilityState={{ selected: isTabActive }}
                accessibilityLabel={label}
              >
                <View style={[styles.tabContentWrapper, isTabActive && styles.tabContentWrapperActive]}>
                  <View style={styles.iconContainer}>
                    {renderIcon()}
                  </View>
                  <Text style={[styles.tabLabel, isTabActive && styles.tabLabelActive]}>
                    {label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

// ============================================================================
// COMPONENTE SELETOR / ROUTER DA NAVBAR
// Escolhe automaticamente o componente nativo no iOS e permite alternar
// ============================================================================
const CustomTabBar: React.FC<BottomTabBarProps> = (props) => {
  const { mode } = useTabBarMode();

  if (mode === 'native') {
    return <IosNativeLiquidGlassTabBar {...props} />;
  }

  return <StyledLiquidGlassTabBar {...props} />;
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
  // ==========================================
  // ESTILOS NATIVOS DO IOS (HIG & Safe Area)
  // ==========================================
  nativeBarContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 99,
  },
  nativeHairlineTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(60, 60, 67, 0.25)',
    zIndex: 1,
  },
  nativeInteractiveArea: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    position: 'relative',
  },
  nativeSlidingPillOuter: {
    position: 'absolute',
    top: 6,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeSlidingPillInner: {
    width: '100%',
    height: '100%',
    borderRadius: 19,
    backgroundColor: 'rgba(254, 215, 76, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(254, 215, 76, 0.65)',
    borderTopColor: 'rgba(255, 255, 255, 0.90)',
    borderBottomColor: 'rgba(254, 215, 76, 0.40)',
    shadowColor: '#FED74C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
    position: 'relative',
  },
  nativePillShine: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  nativeActiveDot: {
    position: 'absolute',
    bottom: 2,
    alignSelf: 'center',
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#0C0A09',
  },
  nativeTabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  nativeTabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    transform: [{ scale: 0.96 }],
  },
  nativeTabContentActive: {
    transform: [{ scale: 1.04 }],
  },
  nativeIconContainer: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeTabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#8E8E93',
    letterSpacing: -0.2,
  },
  nativeTabLabelActive: {
    color: '#0C0A09',
    fontWeight: '700',
  },
  nativeFridgeLabelActive: {
    color: '#D97706',
    fontWeight: '800',
  },

  // ==========================================
  // ESTILOS ESTILIZADOS TEMPERA (Flutuante)
  // ==========================================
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
    paddingHorizontal: 4,
    height: 66,
    position: 'relative',
  },
  slidingPillOuter: {
    position: 'absolute',
    top: 15,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slidingPillInner: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    backgroundColor: 'rgba(254, 215, 76, 0.36)',
    borderWidth: 1.5,
    borderColor: 'rgba(254, 215, 76, 0.75)',
    borderTopColor: 'rgba(255, 255, 255, 0.92)',
    borderBottomColor: 'rgba(254, 215, 76, 0.45)',
    shadowColor: '#FED74C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 6,
    position: 'relative',
  },
  pillSpecularShine: {
    position: 'absolute',
    top: 2,
    left: 6,
    right: 6,
    height: 9,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
  },
  pillActiveDot: {
    position: 'absolute',
    bottom: 2.5,
    alignSelf: 'center',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#0C0A09',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    height: '100%',
  },
  tabContentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    transform: [{ scale: 0.96 }],
  },
  tabContentWrapperActive: {
    transform: [{ scale: 1.05 }],
  },
  iconContainer: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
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
    height: '100%',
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
    transform: [{ scale: 1.08 }],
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
