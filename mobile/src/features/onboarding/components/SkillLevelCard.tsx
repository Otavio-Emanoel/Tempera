import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { SkillLevel } from './SkillNanoHeader';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface SkillLevelCardProps {
  levelIndex: SkillLevel;
  title: string;
  subtitle: string;
  tag: string;
  selected: boolean;
  onSelect: () => void;
}

export const SkillLevelCard: React.FC<SkillLevelCardProps> = ({
  title,
  subtitle,
  tag,
  selected,
  onSelect,
}) => {
  const cardScale = useRef(new Animated.Value(1)).current;
  const cardTranslateY = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.timing(cardScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.timing(cardTranslateY, { toValue: 3, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(cardScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.spring(cardTranslateY, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onSelect}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title} - ${subtitle}`}
    >
      <Animated.View
        style={[
          styles.card,
          selected ? styles.cardSelected : styles.cardUnselected,
          {
            transform: [
              { scale: cardScale },
              { translateY: cardTranslateY },
            ],
          },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.tagBadge}>
            <Text style={styles.tagText}>{tag}</Text>
          </View>

          {/* CHECKMARK BADGE FIXO */}
          <View style={[styles.checkBadgeContainer, { opacity: selected ? 1 : 0 }]}>
            <View style={styles.checkBadge}>
              <CheckIcon size={12} color={theme.colors.blackContour} />
            </View>
          </View>
        </View>

        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    marginBottom: theme.spacing.sm,
  },
  cardUnselected: {
    backgroundColor: theme.colors.whiteChef,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  cardSelected: {
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4.5, height: 4.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },

  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  tagBadge: {
    backgroundColor: theme.colors.whiteChef,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  tagText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },

  checkBadgeContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.8,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },
});

export default SkillLevelCard;
