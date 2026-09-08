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
  FridgeIcon,
  ShoppingCartIcon,
  UserIcon,
} from '../components/common/VectorIcons';

const Tab = createBottomTabNavigator<MainTabParamList>();

export type TabBarMode = 'native' | 'styled';

// Gerenciamento de estado global reativo para alternar entre os modos de navbar
let currentTabBarMode: TabBarMode = 'styled';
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
// Perfeito alinhamento com medição real de cada aba e Safe Area integrada.
// ============================================================================
const IosNativeLiquidGlassTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(360);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tabsLayout, setTabsLayout] = useState<{ [key: number]: { x: number; width: number } }>({});

  const pillWidth = 60;
  const pillHeight = 44;

  const getTabLeft = useCallback(
    (index: number) => {
      const layout = tabsLayout[index];
      if (layout && layout.width > 0) {
        return layout.x + (layout.width - pillWidth) / 2;
      }
      const fallbackTabWidth = (barWidth - 24) / 5;
      return 12 + fallbackTabWidth * index + (fallbackTabWidth - pillWidth) / 2;
    },
    [tabsLayout, pillWidth, barWidth]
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

  const isFirstMount = useRef(true);

  // Atualiza posição da bolha assim que as abas forem medidas
  useEffect(() => {
    if (!isDragging.current && tabsLayout[state.index]) {
      const targetX = getTabLeft(state.index);
      slideAnim.setValue(targetX);
    }
  }, [tabsLayout, state.index, getTabLeft, slideAnim]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (!isDragging.current) {
      const targetX = getTabLeft(state.index);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: targetX,
          tension: 100,
          friction: 12.5,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(stretchAnim, {
            toValue: 1.22,
            duration: 130,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(stretchAnim, {
            toValue: 1.0,
            tension: 130,
            friction: 11,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pressAnim, {
            toValue: 0.93,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(pressAnim, {
            toValue: 1.0,
            tension: 150,
            friction: 12,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [state.index, getTabLeft, slideAnim, stretchAnim, pressAnim]);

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
        const nextX = Math.max(minX - 6, Math.min(maxX + 6, startX.current + gestureState.dx));
        slideAnim.setValue(nextX);

        const pillCenter = nextX + pillWidth / 2;
        let closestIndex = 0;
        let minDistance = Infinity;
        for (let i = 0; i < 5; i++) {
          const layout = tabsLayout[i];
          const center = layout ? layout.x + layout.width / 2 : 8 + (barWidth - 16) / 5 * (i + 0.5);
          const dist = Math.abs(pillCenter - center);
          if (dist < minDistance) {
            minDistance = dist;
            closestIndex = i;
          }
        }
        setHoveredIndex(closestIndex);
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
        let targetIndex = 0;

        if (isTap) {
          const touchX = evt.nativeEvent.locationX;
          let minDistance = Infinity;
          for (let i = 0; i < 5; i++) {
            const layout = tabsLayout[i];
            const center = layout ? layout.x + layout.width / 2 : 8 + (barWidth - 16) / 5 * (i + 0.5);
            const dist = Math.abs(touchX - center);
            if (dist < minDistance) {
              minDistance = dist;
              targetIndex = i;
            }
          }
        } else {
          const projectedCenter = currentX.current + pillWidth / 2 + gestureState.vx * 35;
          let minDistance = Infinity;
          for (let i = 0; i < 5; i++) {
            const layout = tabsLayout[i];
            const center = layout ? layout.x + layout.width / 2 : 8 + (barWidth - 16) / 5 * (i + 0.5);
            const dist = Math.abs(projectedCenter - center);
            if (dist < minDistance) {
              minDistance = dist;
              targetIndex = i;
            }
          }
        }

        const targetX = getTabLeft(targetIndex);
        Animated.spring(slideAnim, {
          toValue: targetX,
          velocity: isTap ? 0 : gestureState.vx,
          tension: 110,
          friction: 12.5,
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
  }, [getTabLeft, pillWidth, barWidth, tabsLayout, slideAnim, pressAnim, stretchAnim, state.routes, state.index, navigation]);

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

  const stretchY = stretchAnim.interpolate({
    inputRange: [1, 1.25],
    outputRange: [1, 0.88],
  });

  const bottomOffset = Platform.OS === 'ios'
    ? Math.max(20, insets.bottom + 4)
    : Math.max(16, insets.bottom + 6);

  return (
    <View
      style={[
        styles.nativeFloatingWrapper,
        { bottom: bottomOffset },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.nativeShadowContainer} pointerEvents="box-none">
        <View style={styles.nativeGlassBackground} pointerEvents="none">
          <BlurView
            intensity={Platform.OS === 'ios' ? 85 : 95}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.nativeHairlineTop} />
        </View>

        <View
          style={styles.nativeInteractiveArea}
          onLayout={handleLayout}
          {...panResponder.panHandlers}
        >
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
            <View style={styles.nativePillShine} />
          </Animated.View>
        </Animated.View>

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
                return <FridgeIcon size={23} color={isTabActive ? '#D97706' : color} />;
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
              onLayout={(e) => handleTabLayout(index, e)}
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
  </View>
);
};

// ============================================================================
// 2. COMPONENTE ESTILIZADO TEMPERA (Floating Dock com Alinhamento Harmonioso)
// Perfeito alinhamento das abas laterais e da aba da Geladeira, com medições reais.
// ============================================================================
const StyledLiquidGlassTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(360);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tabsLayout, setTabsLayout] = useState<{ [key: number]: { x: number; width: number } }>({});

  const pillWidth = 60;
  const pillHeight = 44;

  const getTabLeft = useCallback(
    (index: number) => {
      const layout = tabsLayout[index];
      if (layout && layout.width > 0) {
        return layout.x + (layout.width - pillWidth) / 2;
      }
      const fallbackTabWidth = (barWidth - 24) / 5;
      return 12 + fallbackTabWidth * index + (fallbackTabWidth - pillWidth) / 2;
    },
    [tabsLayout, pillWidth, barWidth]
  );

  const slideAnim = useRef(new Animated.Value(getTabLeft(state.index))).current;
  const stretchAnim = useRef(new Animated.Value(1)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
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

  const isFirstMount = useRef(true);

  // Atualiza posição da bolha imediatamente quando as abas forem medidas
  useEffect(() => {
    if (!isDragging.current && tabsLayout[state.index]) {
      const targetX = getTabLeft(state.index);
      slideAnim.setValue(targetX);
    }
  }, [tabsLayout, state.index, getTabLeft, slideAnim]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (!isDragging.current) {
      const targetX = getTabLeft(state.index);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: targetX,
          tension: 100,
          friction: 12.5,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(stretchAnim, {
            toValue: 1.24,
            duration: 130,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(stretchAnim, {
            toValue: 1.0,
            tension: 130,
            friction: 11,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pressAnim, {
            toValue: 0.93,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(pressAnim, {
            toValue: 1.0,
            tension: 150,
            friction: 12,
            useNativeDriver: true,
          }),
        ]),
      ]).start();

      if (state.index === 2) {
        Animated.sequence([
          Animated.timing(wiggleAnim, {
            toValue: 1,
            duration: 130,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(wiggleAnim, {
            toValue: -1,
            duration: 150,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(wiggleAnim, {
            toValue: 0,
            tension: 140,
            friction: 8,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
  }, [state.index, getTabLeft, slideAnim, stretchAnim, pressAnim, wiggleAnim]);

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
        const nextX = Math.max(minX - 6, Math.min(maxX + 6, startX.current + gestureState.dx));
        slideAnim.setValue(nextX);

        const pillCenter = nextX + pillWidth / 2;
        let closestIndex = 0;
        let minDistance = Infinity;
        for (let i = 0; i < 5; i++) {
          const layout = tabsLayout[i];
          const center = layout ? layout.x + layout.width / 2 : 12 + (barWidth - 24) / 5 * (i + 0.5);
          const dist = Math.abs(pillCenter - center);
          if (dist < minDistance) {
            minDistance = dist;
            closestIndex = i;
          }
        }
        setHoveredIndex(closestIndex);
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
        let targetIndex = 0;

        if (isTap) {
          const touchX = evt.nativeEvent.locationX;
          let minDistance = Infinity;
          for (let i = 0; i < 5; i++) {
            const layout = tabsLayout[i];
            const center = layout ? layout.x + layout.width / 2 : 12 + (barWidth - 24) / 5 * (i + 0.5);
            const dist = Math.abs(touchX - center);
            if (dist < minDistance) {
              minDistance = dist;
              targetIndex = i;
            }
          }
        } else {
          const projectedCenter = currentX.current + pillWidth / 2 + gestureState.vx * 35;
          let minDistance = Infinity;
          for (let i = 0; i < 5; i++) {
            const layout = tabsLayout[i];
            const center = layout ? layout.x + layout.width / 2 : 12 + (barWidth - 24) / 5 * (i + 0.5);
            const dist = Math.abs(projectedCenter - center);
            if (dist < minDistance) {
              minDistance = dist;
              targetIndex = i;
            }
          }
        }

        const targetX = getTabLeft(targetIndex);
        Animated.spring(slideAnim, {
          toValue: targetX,
          velocity: isTap ? 0 : gestureState.vx,
          tension: 110,
          friction: 12.5,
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
  }, [getTabLeft, pillWidth, barWidth, tabsLayout, slideAnim, pressAnim, stretchAnim, state.routes, state.index, navigation]);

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

  const wiggleRotate = wiggleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const stretchY = stretchAnim.interpolate({
    inputRange: [1, 1.25],
    outputRange: [1, 0.86],
  });

  const bottomOffset = Platform.OS === 'ios'
    ? Math.max(20, insets.bottom + 4)
    : Math.max(16, insets.bottom + 6);

  return (
    <View style={[styles.floatingWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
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
          hitSlop={{ top: 12, bottom: 8, left: 0, right: 0 }}
          {...panResponder.panHandlers}
        >
          {/* Pílula Deslizante Líquida Única (Liquid Glass Sliding Capsule) */}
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
            </Animated.View>
          </Animated.View>

          {/* Renderização das 5 Abas Perfeitamente Alinhadas */}
          {TAB_NAMES.map((routeName, index) => {
            const isCenter = routeName === 'AiFridgeTab';
            const isTabActive = activeIndex === index;
            const label = TAB_LABELS[routeName];

            const renderIcon = () => {
              if (isCenter) {
                return (
                  <Animated.View
                    style={{
                      transform: [{ rotate: isTabActive ? wiggleRotate : '0deg' }],
                    }}
                  >
                    <FridgeIcon size={24} color={isTabActive ? '#D97706' : '#8C8479'} />
                  </Animated.View>
                );
              }

              const color = isTabActive ? '#0C0A09' : '#8C8479';
              switch (routeName) {
                case 'FeedTab':
                  return <HomeIcon size={22} color={color} />;
                case 'MealPlannerTab':
                  return <CalendarIcon size={22} color={color} />;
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
                style={styles.tabItem}
                onLayout={(e) => handleTabLayout(index, e)}
                pointerEvents="none"
                accessibilityRole="button"
                accessibilityState={{ selected: isTabActive }}
                accessibilityLabel={label}
              >
                <View style={[styles.tabContentWrapper, isTabActive && styles.tabContentWrapperActive]}>
                  <View style={styles.iconContainer}>
                    {renderIcon()}
                  </View>
                  <Text
                    style={[
                      styles.tabLabel,
                      isTabActive && styles.tabLabelActive,
                      isCenter && isTabActive && styles.fridgeLabelActive,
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
  nativeFloatingWrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 99,
  },
  nativeShadowContainer: {
    width: '100%',
    maxWidth: 480,
    height: 64,
    borderRadius: 34,
    shadowColor: '#1F1404',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 16,
    backgroundColor: 'transparent',
  },
  nativeGlassBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.75)',
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomColor: 'rgba(255, 255, 255, 0.45)',
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255, 253, 248, 0.72)' : 'rgba(255, 250, 243, 0.92)',
  },
  nativeHairlineTop: {
    position: 'absolute',
    top: 1,
    left: 32,
    right: 32,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    zIndex: 1,
  },
  nativeInteractiveArea: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    position: 'relative',
  },
  nativeSlidingPillOuter: {
    position: 'absolute',
    top: 10,
    left: 0,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeSlidingPillInner: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    backgroundColor: 'rgba(254, 215, 76, 0.28)',
    borderWidth: 1.2,
    borderColor: 'rgba(254, 215, 76, 0.65)',
    borderTopColor: 'rgba(255, 255, 255, 0.90)',
    borderBottomColor: 'rgba(254, 215, 76, 0.40)',
    shadowColor: '#FED74C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.38,
    shadowRadius: 7,
    elevation: 4,
    position: 'relative',
  },
  nativePillShine: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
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
    height: 64,
    borderRadius: 34,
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
    borderRadius: 34,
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
    paddingHorizontal: 12,
    height: 64,
    position: 'relative',
  },
  slidingPillOuter: {
    position: 'absolute',
    top: 10,
    left: 0,
    zIndex: 2,
    elevation: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slidingPillInner: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    backgroundColor: 'rgba(254, 215, 76, 0.36)',
    borderWidth: 1.5,
    borderColor: 'rgba(254, 215, 76, 0.75)',
    borderTopColor: 'rgba(255, 255, 255, 0.92)',
    borderBottomColor: 'rgba(254, 215, 76, 0.45)',
    shadowColor: '#FED74C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
  },
  pillSpecularShine: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 4,
    height: '100%',
  },
  tabContentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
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
  fridgeLabelActive: {
    color: '#D97706',
    fontWeight: '900',
  },
});
