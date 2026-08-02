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
  tag,
}) => {
  const switchAnim = useRef(new Animated.Value(enabled ? 1 : 0)).current;
  const cardScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(switchAnim, {
      toValue: enabled ? 1 : 0,
      friction: 5,
      tension: 100,
      useNativeDriver: false,
    }).start();
  }, [enabled]);

  const handlePressIn = () => {
    Animated.timing(cardScale, { toValue: 0.96, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(cardScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  };

  const switchTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 24],
  });

  const switchBgColor = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#E2E8F0', '#22C55E'],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onToggle}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.touchWrapper}
    >
      <Animated.View
        style={[
          styles.cardContainer,
          enabled ? styles.cardEnabled : styles.cardDisabled,
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <View style={styles.leftIconContainer}>
          <View style={styles.iconCircle}>{icon}</View>
        </View>

        <View style={styles.middleContent}>
          <View style={styles.headerRow}>
            <Text style={styles.titleText}>{title}</Text>
            <View style={[styles.statusTag, enabled ? styles.statusTagActive : styles.statusTagInactive]}>
              <Text style={[styles.statusTagText, enabled ? styles.statusTagTextActive : styles.statusTagTextInactive]}>
                {enabled ? 'ATIVADO ✓' : 'DESATIVADO'}
              </Text>
            </View>
          </View>
          <Text style={styles.subtitleText}>{subtitle}</Text>
        </View>

        {/* TOGGLE SWITCH NEO-BRUTALISM */}
        <Animated.View style={[styles.switchTrack, { backgroundColor: switchBgColor }]}>
          <Animated.View
            style={[
              styles.switchKnob,
              { transform: [{ translateX: switchTranslateX }] },
            ]}
          >
            <View style={styles.switchKnobInner} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchWrapper: {
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  cardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    minHeight: 88,
  },
  cardDisabled: {
    backgroundColor: theme.colors.whiteChef,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  cardEnabled: {
    backgroundColor: '#F0FDF4', // Verde pastel suave com borda marcante
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },

  leftIconContainer: {
    marginRight: theme.spacing.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },

  middleContent: {
    flex: 1,
    marginRight: theme.spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  titleText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    flexShrink: 1,
    marginRight: 4,
  },
  subtitleText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
    lineHeight: 15,
  },

  statusTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
  },
  statusTagActive: {
    backgroundColor: '#22C55E',
  },
  statusTagInactive: {
    backgroundColor: '#E2E8F0',
  },
  statusTagText: {
    fontSize: 9,
    fontWeight: theme.typography.weights.black,
  },
  statusTagTextActive: {
    color: theme.colors.whiteChef,
  },
  statusTagTextInactive: {
    color: theme.colors.blackContour,
  },

  /* TOGGLE SWITCH TRILHO E KNOB */
  switchTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    justifyContent: 'center',
  },
  switchKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 0,
  },
  switchKnobInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.blackContour,
  },
});

export default PermissionToggleCard;
