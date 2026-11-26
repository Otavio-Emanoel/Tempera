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
  selected,
  onSelect,
}) => {
  const cardScale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(cardScale, { toValue: 0.98, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(cardScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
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
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <View style={styles.textCol}>
          <Text style={[styles.cardTitle, selected && styles.cardTitleSelected]}>
            {title}
          </Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>

        <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
          {selected && <CheckIcon size={12} color="#FFFFFF" />}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 10,
    gap: 12,
  },
  cardUnselected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7E5E4',
  },
  cardSelected: {
    backgroundColor: '#FFF4EB',
    borderColor: theme.colors.secondary,
  },
  textCol: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1917',
    marginBottom: 2,
  },
  cardTitleSelected: {
    color: theme.colors.secondary,
  },
  cardSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 18,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: theme.colors.secondary,
    backgroundColor: theme.colors.secondary,
  },
});

export default SkillLevelCard;
