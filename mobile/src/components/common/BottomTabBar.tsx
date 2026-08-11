import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { theme } from '../../constants/theme';

export type TabType = 'home' | 'aiFridge' | 'handsFree' | 'profile';

interface BottomTabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabChange }) => {
  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: 'home', label: 'Início', icon: '🏠' },
    { id: 'aiFridge', label: 'Geladeira IA', icon: '⚡' },
    { id: 'handsFree', label: 'Hands-Free', icon: '🖐️' },
    { id: 'profile', label: 'Perfil', icon: '👤' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.tabBarCard}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.7}
              onPress={() => onTabChange(tab.id)}
              style={[
                styles.tabItem,
                isActive && styles.tabItemActive,
              ]}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                {tab.icon}
              </Text>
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
  tabIcon: {
    fontSize: 18,
    marginBottom: 2,
  },
  tabIconActive: {
    transform: [{ scale: 1.15 }],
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
