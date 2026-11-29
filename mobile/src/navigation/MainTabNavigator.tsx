import React, {
  ComponentRef,
  useRef,
  useEffect,
  useState,
  useMemo,
  useCallback,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Animated,
  Easing,
  PanResponder,
  LayoutChangeEvent,
  Pressable,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurTargetView, BlurView } from 'expo-blur';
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
  FridgeIcon,
  ShoppingCartIcon,
  UserIcon,
} from '../components/common/VectorIcons';
import {
  type TabBarMode,
  getTabBarMode,
  setTabBarMode,
  toggleTabBarMode,
  useTabBarMode,
} from './tabBarMode';
import { useAccessibility } from '../contexts/AccessibilityContext';

export type { TabBarMode };
export { getTabBarMode, setTabBarMode, toggleTabBarMode, useTabBarMode };

const Tab = createBottomTabNavigator<MainTabParamList>();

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

type BlurTargetNode = ComponentRef<typeof View> | null;
type BlurTargetNodesMap = Partial<Record<keyof MainTabParamList, BlurTargetNode>>;

interface LiquidGlassTabBarProps extends BottomTabBarProps {
  variant: TabBarMode;
  blurTargetNodes: BlurTargetNodesMap;
}

const LiquidGlassTabBar: React.FC<LiquidGlassTabBarProps> = ({
  state,
  navigation,
  variant,
  blurTargetNodes,
}) => {
  const insets = useSafeAreaInsets();
  const { highContrastMode, scaleFont } = useAccessibility();
  const [barWidth, setBarWidth] = useState(360);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tabsLayout, setTabsLayout] = useState<
    Record<number, { x: number; width: number }>
  >({});

  const pillHeight = 52;
  const horizontalInset = 8;

  const getTabMetrics = useCallback(
    (index: number) => {
      const layout = tabsLayout[index];
      const innerWidth = Math.max(0, barWidth - horizontalInset * 2);
      const fallbackTabWidth =
        innerWidth > 0 ? innerWidth / TAB_NAMES.length : 64;
      const tabX =
        layout && layout.width > 0
          ? layout.x
          : horizontalInset + fallbackTabWidth * index;
      const tabWidth =
        layout && layout.width > 0 ? layout.width : fallbackTabWidth;
      const width = Math.max(58, Math.round(tabWidth - 6));
      const left = tabX + (tabWidth - width) / 2;
      return { left, width };
    },
    [tabsLayout, barWidth]
  );

  const activeTabMetrics = getTabMetrics(state.index);
  const pillWidth = activeTabMetrics.width;

  const slideAnim = useRef(new Animated.Value(activeTabMetrics.left)).current;
  const stretchAnim = useRef(new Animated.Value(1)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  const wiggleAnim = useRef(new Animated.Value(0)).current;

  const isDragging = useRef(false);
  const currentX = useRef(activeTabMetrics.left);
  const startX = useRef(activeTabMetrics.left);
  const grantTouchX = useRef(0);
  const longPressTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateIndexRef = useRef(state.index);
  stateIndexRef.current = state.index;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    const listenerId = slideAnim.addListener(({ value }) => {
      currentX.current = value;
    });
    return () => {
      slideAnim.removeListener(listenerId);
      if (longPressTimeout.current) {
        clearTimeout(longPressTimeout.current);
        longPressTimeout.current = null;
      }
    };
  }, [slideAnim]);

  const isFirstMount = useRef(true);

  useEffect(() => {
    const idx = stateIndexRef.current;
    if (!isDragging.current && tabsLayout[idx]) {
      const targetLeft = getTabMetrics(idx).left;
      slideAnim.setValue(targetLeft);
    }
  }, [tabsLayout, getTabMetrics, slideAnim]);

  const selectTab = useCallback(
    (targetIndex: number) => {
      const targetRoute = state.routes[targetIndex];
      if (!targetRoute || state.index === targetIndex) return;
      const event = navigation.emit({
        type: 'tabPress',
        target: targetRoute.key,
        canPreventDefault: true,
      });
      if (!event.defaultPrevented) {
        navigation.navigate(targetRoute.name);
      }
    },
    [state.routes, state.index, navigation]
  );

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    if (!isDragging.current) {
      const targetLeft = getTabMetrics(state.index).left;
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: targetLeft,
          tension: 115,
          friction: 13,
          useNativeDriver,
        }),
        Animated.sequence([
          Animated.timing(stretchAnim, {
            toValue: 1.16,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver,
          }),
          Animated.spring(stretchAnim, {
            toValue: 1,
            tension: 150,
            friction: 12,
            useNativeDriver,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pressAnim, {
            toValue: 0.95,
            duration: 85,
            easing: Easing.out(Easing.quad),
            useNativeDriver,
          }),
          Animated.spring(pressAnim, {
            toValue: 1,
            tension: 160,
            friction: 12,
            useNativeDriver,
          }),
        ]),
      ]).start();
    }

    if (variant === 'styled' && TAB_NAMES[state.index] === 'AiFridgeTab') {
      Animated.sequence([
        Animated.timing(wiggleAnim, {
          toValue: -1,
          duration: 60,
          useNativeDriver,
        }),
        Animated.timing(wiggleAnim, {
          toValue: 1,
          duration: 90,
          useNativeDriver,
        }),
        Animated.timing(wiggleAnim, {
          toValue: -0.5,
          duration: 80,
          useNativeDriver,
        }),
        Animated.spring(wiggleAnim, {
          toValue: 0,
          friction: 5,
          tension: 130,
          useNativeDriver,
        }),
      ]).start();
    }
  }, [state.index, variant, getTabMetrics, slideAnim, stretchAnim, pressAnim, wiggleAnim, useNativeDriver]);

  const findClosestTabIndex = useCallback(
    (xPos: number) => {
      let closestIndex = 0;
      let minDistance = Infinity;
      const innerWidth = Math.max(0, barWidth - horizontalInset * 2);
      const fallbackTabWidth =
        innerWidth > 0 ? innerWidth / TAB_NAMES.length : 64;

      for (let i = 0; i < TAB_NAMES.length; i++) {
        const layout = tabsLayout[i];
        const center =
          layout && layout.width > 0
            ? layout.x + layout.width / 2
            : horizontalInset + fallbackTabWidth * (i + 0.5);
        const dist = Math.abs(xPos - center);
        if (dist < minDistance) {
          minDistance = dist;
          closestIndex = i;
        }
      }
      return closestIndex;
    },
    [tabsLayout, barWidth]
  );

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Platform.OS !== 'web' && Math.abs(gestureState.dx) > 8,
      onMoveShouldSetPanResponderCapture: (_, gestureState) =>
        Platform.OS !== 'web' && Math.abs(gestureState.dx) > 8,
      onPanResponderGrant: (evt) => {
        isDragging.current = true;
        startX.current = currentX.current;
        grantTouchX.current = evt.nativeEvent.locationX;

        longPressTimeout.current = setTimeout(() => {
          toggleTabBarMode();
        }, 1200);

        Animated.spring(pressAnim, {
          toValue: 0.96,
          tension: 280,
          friction: 16,
          useNativeDriver,
        }).start();

        Animated.spring(stretchAnim, {
          toValue: 1.1,
          tension: 220,
          friction: 13,
          useNativeDriver,
        }).start();
      },
      onPanResponderMove: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > 6 && longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }

        const minX = getTabMetrics(0).left;
        const maxX = getTabMetrics(TAB_NAMES.length - 1).left;
        const nextX = Math.max(
          minX - 6,
          Math.min(maxX + 6, startX.current + gestureState.dx)
        );
        slideAnim.setValue(nextX);

        const pillCenter = nextX + pillWidth / 2;
        setHoveredIndex(findClosestTabIndex(pillCenter));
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
          tension: 240,
          friction: 14,
          useNativeDriver,
        }).start();

        Animated.spring(stretchAnim, {
          toValue: 1,
          tension: 200,
          friction: 12,
          useNativeDriver,
        }).start();

        const isTap = Math.abs(gestureState.dx) < 6;
        const targetIndex = isTap
          ? findClosestTabIndex(
              typeof evt.nativeEvent.locationX === 'number'
                ? evt.nativeEvent.locationX
                : grantTouchX.current
            )
          : findClosestTabIndex(
              currentX.current + pillWidth / 2 + gestureState.vx * 35
            );

        const targetLeft = getTabMetrics(targetIndex).left;
        Animated.spring(slideAnim, {
          toValue: targetLeft,
          velocity: isTap ? 0 : gestureState.vx,
          tension: 115,
          friction: 13,
          useNativeDriver,
        }).start();

        selectTab(targetIndex);
      },
      onPanResponderTerminate: () => {
        if (longPressTimeout.current) {
          clearTimeout(longPressTimeout.current);
          longPressTimeout.current = null;
        }
        isDragging.current = false;
        setHoveredIndex(null);
        Animated.spring(pressAnim, {
          toValue: 1,
          tension: 240,
          friction: 14,
          useNativeDriver,
        }).start();
        Animated.spring(stretchAnim, {
          toValue: 1,
          tension: 200,
          friction: 12,
          useNativeDriver,
        }).start();
        const targetLeft = getTabMetrics(state.index).left;
        Animated.spring(slideAnim, {
          toValue: targetLeft,
          tension: 180,
          friction: 14,
          useNativeDriver,
        }).start();
      },
    });
  }, [
    getTabMetrics,
    findClosestTabIndex,
    pillWidth,
    slideAnim,
    pressAnim,
    stretchAnim,
    state.index,
    selectTab,
    useNativeDriver,
  ]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0 && width !== barWidth) {
      setBarWidth(width);
    }
  };

  const handleTabLayout = (index: number, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    setTabsLayout((prev) => {
      if (prev[index]?.x === x && prev[index]?.width === width) return prev;
      return { ...prev, [index]: { x, width } };
    });
  };

  const activeIndex = hoveredIndex !== null ? hoveredIndex : state.index;
  const activeRouteName = state.routes[state.index]?.name as
    | keyof MainTabParamList
    | undefined;
  const activeBlurNode = activeRouteName
    ? blurTargetNodes[activeRouteName] ?? null
    : null;
  const activeBlurTarget = useMemo(
    () => ({ current: activeBlurNode }),
    [activeBlurNode]
  );

  const wiggleRotate = wiggleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const stretchY = stretchAnim.interpolate({
    inputRange: [1, 1.2],
    outputRange: [1, 0.9],
  });

  const bottomOffset =
    Platform.OS === 'ios'
      ? Math.max(18, insets.bottom + 4)
      : Math.max(14, insets.bottom + 6);

  const isStyled = variant === 'styled';
  const glassTintColor =
    Platform.OS === 'ios'
      ? isStyled
        ? 'rgba(255, 252, 247, 0.30)'
        : 'rgba(255, 255, 255, 0.24)'
      : Platform.OS === 'android'
      ? activeBlurNode
        ? 'rgba(255, 255, 255, 0.36)'
        : 'rgba(255, 255, 255, 0.78)'
      : 'rgba(255, 255, 255, 0.42)';

  const blurIntensity =
    Platform.OS === 'ios' ? 55 : Platform.OS === 'android' ? 50 : 45;
  const blurTint =
    Platform.OS === 'ios' ? 'systemUltraThinMaterialLight' : 'light';

  return (
    <View
      style={[styles.floatingWrapper, { bottom: bottomOffset }]}
      pointerEvents="box-none"
    >
      <View style={styles.dockOuterContainer} pointerEvents="box-none">
        {/* Camada de vidro líquido (blur real + refração de borda + reflexo especular) */}
        <View
          style={[
            styles.glassShell,
            highContrastMode && { borderColor: '#E4E4E7', borderWidth: 1.5 },
          ]}
          pointerEvents="none"
        >
          <BlurView
            intensity={blurIntensity}
            tint={highContrastMode ? 'dark' : blurTint}
            {...(Platform.OS === 'android'
              ? {
                  blurMethod: activeBlurNode
                    ? ('dimezisBlurView' as const)
                    : ('none' as const),
                  blurTarget: activeBlurTarget,
                  blurReductionFactor: 3,
                }
              : {})}
            style={[StyleSheet.absoluteFill, styles.glassBlurRadius]}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.glassTintLayer,
              {
                backgroundColor: highContrastMode ? 'rgba(15, 15, 19, 0.96)' : glassTintColor,
                borderColor: highContrastMode ? '#E4E4E7' : 'rgba(255, 255, 255, 0.55)',
              },
            ]}
          />
          {!highContrastMode && <View style={styles.glassSpecularRim} />}
          {!highContrastMode && <View style={styles.glassTopHighlight} />}
        </View>

        <View
          style={styles.interactiveArea}
          onLayout={handleLayout}
          hitSlop={{ top: 10, bottom: 8, left: 0, right: 0 }}
          {...panResponder.panHandlers}
        >
          {/* Cápsula deslizante refrativa (Liquid Glass Lens) */}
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
                isStyled ? styles.slidingPillStyled : styles.slidingPillNative,
                highContrastMode && {
                  backgroundColor: 'rgba(254, 215, 76, 0.16)',
                  borderColor: '#FED74C',
                  borderTopColor: '#FED74C',
                  borderBottomColor: '#FED74C',
                  shadowOpacity: 0,
                },
                {
                  transform: [{ scaleX: stretchAnim }, { scaleY: stretchY }],
                },
              ]}
            >
              {!highContrastMode && <View style={styles.pillTopSheen} />}
            </Animated.View>
          </Animated.View>

          {TAB_NAMES.map((routeName, index) => {
            const isCenter = routeName === 'AiFridgeTab';
            const isTabActive = activeIndex === index;
            const label = TAB_LABELS[routeName];
            const activeColor = highContrastMode
              ? '#FED74C'
              : isStyled
              ? '#F57820'
              : '#1C1917';
            const inactiveColor = highContrastMode ? '#D4D4D8' : '#6B7280';
            const iconColor = isTabActive ? activeColor : inactiveColor;

            const renderIcon = () => {
              if (isCenter) {
                return (
                  <Animated.View
                    style={
                      isStyled
                        ? {
                            transform: [
                              { rotate: isTabActive ? wiggleRotate : '0deg' },
                            ],
                          }
                        : undefined
                    }
                  >
                    <FridgeIcon size={22} color={iconColor} />
                  </Animated.View>
                );
              }

              switch (routeName) {
                case 'FeedTab':
                  return <HomeIcon size={21} color={iconColor} />;
                case 'MealPlannerTab':
                  return <CalendarIcon size={21} color={iconColor} />;
                case 'ShoppingListTab':
                  return <ShoppingCartIcon size={21} color={iconColor} />;
                case 'ProfileTab':
                  return <UserIcon size={21} color={iconColor} />;
                default:
                  return null;
              }
            };

            return (
              <Pressable
                key={routeName}
                testID={`tab-${routeName}`}
                style={styles.tabItem}
                onLayout={(e) => handleTabLayout(index, e)}
                onPress={() => selectTab(index)}
                onLongPress={() => toggleTabBarMode()}
                delayLongPress={900}
                accessibilityRole="tab"
                accessibilityState={{ selected: isTabActive }}
                accessibilityLabel={label}
              >
                <View
                  style={[
                    styles.tabContentWrapper,
                    isTabActive && styles.tabContentWrapperActive,
                  ]}
                >
                  <View style={styles.iconContainer}>{renderIcon()}</View>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={[
                      styles.tabLabel,
                      { color: iconColor, fontSize: scaleFont(10.5) },
                      isTabActive && styles.tabLabelActive,
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

interface CustomTabBarProps extends BottomTabBarProps {
  blurTargetNodes: BlurTargetNodesMap;
}

const CustomTabBar: React.FC<CustomTabBarProps> = ({
  blurTargetNodes,
  ...props
}) => {
  const { mode } = useTabBarMode();
  return (
    <LiquidGlassTabBar
      {...props}
      variant={mode}
      blurTargetNodes={blurTargetNodes}
    />
  );
};

export const MainTabNavigator: React.FC = () => {
  const [blurTargetNodes, setBlurTargetNodes] = useState<BlurTargetNodesMap>({});

  const refHandlers = useMemo(() => {
    const createHandler =
      (tabName: keyof MainTabParamList) => (node: BlurTargetNode) => {
        if (Platform.OS !== 'android') return;
        setBlurTargetNodes((prev) => {
          if (prev[tabName] === node) return prev;
          return { ...prev, [tabName]: node };
        });
      };

    return {
      FeedTab: createHandler('FeedTab'),
      MealPlannerTab: createHandler('MealPlannerTab'),
      AiFridgeTab: createHandler('AiFridgeTab'),
      ShoppingListTab: createHandler('ShoppingListTab'),
      ProfileTab: createHandler('ProfileTab'),
    };
  }, []);

  return (
    <Tab.Navigator
      tabBar={(props) => (
        <CustomTabBar {...props} blurTargetNodes={blurTargetNodes} />
      )}
      screenLayout={({ route, children }) => (
        <BlurTargetView
          ref={refHandlers[route.name as keyof MainTabParamList]}
          style={styles.blurTargetScreen}
        >
          {children}
        </BlurTargetView>
      )}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        transitionSpec: {
          animation: 'timing',
          config: {
            duration: 280,
            easing: Easing.out(Easing.cubic),
          },
        },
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
            onNavigateToRecipe={(recipeId) =>
              props.navigation.navigate('RecipeDetail', { recipeId })
            }
            onNavigateToCreateRecipe={() =>
              props.navigation.navigate('CreateRecipe')
            }
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="MealPlannerTab">
        {(props) => (
          <MealPlannerScreen
            onNavigateToRecipe={(recipeId) =>
              props.navigation.navigate('RecipeDetail', { recipeId })
            }
            onNavigateToShoppingList={() =>
              props.navigation.navigate('ShoppingListTab')
            }
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="AiFridgeTab">
        {(props) => (
          <AiFridgeScreen
            onNavigateToRecipe={(recipeId) =>
              props.navigation.navigate('RecipeDetail', { recipeId })
            }
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="ShoppingListTab" component={ShoppingListScreen} />

      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  blurTargetScreen: {
    flex: 1,
  },
  floatingWrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 99,
  },
  dockOuterContainer: {
    width: '100%',
    maxWidth: 480,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'transparent',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.14,
        shadowRadius: 20,
      },
      web: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.12,
        shadowRadius: 20,
      },
      default: {},
    }),
  },
  glassShell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
  },
  glassBlurRadius: {
    borderRadius: 32,
  },
  glassTintLayer: {
    borderRadius: 32,
  },
  glassSpecularRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.85)',
    borderLeftColor: 'rgba(255, 255, 255, 0.55)',
    borderRightColor: 'rgba(255, 255, 255, 0.45)',
    borderBottomColor: 'rgba(255, 255, 255, 0.25)',
  },
  glassTopHighlight: {
    position: 'absolute',
    top: 1,
    left: 28,
    right: 28,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  interactiveArea: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    position: 'relative',
  },
  slidingPillOuter: {
    position: 'absolute',
    top: 6,
    left: 0,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slidingPillInner: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  slidingPillNative: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderTopColor: 'rgba(255, 255, 255, 0.98)',
    borderBottomColor: 'rgba(15, 23, 42, 0.07)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  slidingPillStyled: {
    backgroundColor: 'rgba(255, 248, 240, 0.82)',
    borderColor: 'rgba(245, 120, 32, 0.24)',
    borderTopColor: 'rgba(255, 255, 255, 0.96)',
    borderBottomColor: 'rgba(245, 120, 32, 0.14)',
    shadowColor: '#F57820',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  pillTopSheen: {
    position: 'absolute',
    top: 2,
    left: 10,
    right: 10,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  tabContentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    transform: [{ scale: 0.97 }],
  },
  tabContentWrapperActive: {
    transform: [{ scale: 1.03 }],
  },
  iconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
});
