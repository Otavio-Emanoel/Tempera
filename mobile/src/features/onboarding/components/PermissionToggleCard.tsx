import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';

interface PermissionToggleCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  enabled: boolean;
  onToggle: () => void;
  tag: string;
}

export const PermissionToggleCard: React.FC<PermissionToggleCardProps> = ({
  title,
  subtitle,
  icon,
  enabled,
  onToggle,
}) => {
  const switchAnim = useRef(new Animated.Value(enabled ? 1 : 0)).current;
  const cardScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(switchAnim, {
      toValue: enabled ? 1 : 0,
      friction: 6,
      tension: 110,
      useNativeDriver: false,
    }).start();
  }, [enabled]);

  const handlePressIn = () => {
    Animated.timing(cardScale, { toValue: 0.98, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(cardScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  };

  const switchTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 21],
  });

  const switchBgColor = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#E7E5E4', theme.colors.secondary],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onToggle}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.touchWrapper}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled }}
      accessibilityLabel={title}
    >
      <Animated.View
        style={[
          styles.cardContainer,
          enabled ? styles.cardEnabled : styles.cardDisabled,
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <View style={[styles.iconCircle, enabled && styles.iconCircleEnabled]}>
          {icon}
        </View>

        <View style={styles.middleContent}>
          <Text style={[styles.titleText, enabled && styles.titleTextEnabled]}>
            {title}
          </Text>
          <Text style={styles.subtitleText}>{subtitle}</Text>
        </View>

        <Animated.View style={[styles.switchTrack, { backgroundColor: switchBgColor }]}>
          <Animated.View
            style={[
              styles.switchKnob,
              { transform: [{ translateX: switchTranslateX }] },
            ]}
          />
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchWrapper: {
    width: '100%',
    marginBottom: 10,
  },
  cardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 12,
  },
  cardDisabled: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7E5E4',
  },
  cardEnabled: {
    backgroundColor: '#FFF4EB',
    borderColor: theme.colors.secondary,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleEnabled: {
    backgroundColor: '#FFE8D6',
  },
  middleContent: {
    flex: 1,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1917',
    marginBottom: 2,
  },
  titleTextEnabled: {
    color: theme.colors.secondary,
  },
  subtitleText: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 17,
  },
  switchTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
  },
  switchKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
});

export default PermissionToggleCard;
