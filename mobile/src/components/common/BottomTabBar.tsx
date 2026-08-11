import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { theme } from '../../constants/theme';
import { HomeIcon, SparklesIcon, HandGestureIcon, UserIcon } from './VectorIcons';

export type TabType = 'home' | 'aiFridge' | 'handsFree' | 'profile';

interface BottomTabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabChange }) => {
  const tabs: { id: TabType; label: string; renderIcon: (active: boolean) => React.ReactNode }[] = [
    {
      id: 'home',
      label: 'Início',
      renderIcon: (active) => <HomeIcon size={20} color={active ? theme.colors.blackContour : '#787878'} />,
    },
    {
      id: 'aiFridge',
      label: 'Geladeira IA',
      renderIcon: (active) => <SparklesIcon size={20} color={active ? theme.colors.blackContour : '#787878'} />,
    },
    {
      id: 'handsFree',
      label: 'Hands-Free',
      renderIcon: (active) => <HandGestureIcon size={20} color={active ? theme.colors.blackContour : '#787878'} />,
    },
    {
      id: 'profile',
      label: 'Perfil',
      renderIcon: (active) => <UserIcon size={20} color={active ? theme.colors.blackContour : '#787878'} />,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.tabBarCard}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.8}
              onPress={() => onTabChange(tab.id)}
              style={[
                styles.tabItem,
                isActive && styles.tabItemActive,
              ]}
            >
              <View style={styles.iconContainer}>
                {tab.renderIcon(isActive)}
              </View>
              <Text style={[styles.tabLabel, isActive ? styles.tabLabelActive : styles.tabLabelInactive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    zIndex: 100,
  },
  tabBarCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.xl || 24,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    padding: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 16,
  },
  tabItemActive: {
    backgroundColor: theme.colors.primary,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
  },
  iconContainer: {
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: theme.typography.weights.black,
  },
  tabLabelActive: {
    color: theme.colors.blackContour,
  },
  tabLabelInactive: {
    color: theme.colors.textSecondary,
  },
});

export default BottomTabBar;
