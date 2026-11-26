import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface RestrictionChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon: React.ReactNode;
  selectedColor?: string;
}

export const RestrictionChip: React.FC<RestrictionChipProps> = ({
  label,
  selected,
  onPress,
  icon,
}) => {
  const chipScale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(chipScale, { toValue: 0.96, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(chipScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={styles.touchWrapper}
    >
      <Animated.View
        style={[
          styles.chip,
          selected ? styles.chipSelected : styles.chipUnselected,
          { transform: [{ scale: chipScale }] },
        ]}
      >
        <View style={styles.iconContainer}>{icon}</View>

        <Text
          numberOfLines={1}
          style={[
            styles.label,
            selected ? styles.labelSelected : styles.labelUnselected,
          ]}
        >
          {label}
        </Text>

        {selected && (
          <View style={styles.checkBadge}>
            <CheckIcon size={10} color="#FFFFFF" />
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchWrapper: {
    maxWidth: '100%',
    marginRight: 8,
    marginBottom: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    maxWidth: '100%',
  },
  chipUnselected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7E5E4',
  },
  chipSelected: {
    backgroundColor: '#FFF4EB',
    borderColor: theme.colors.secondary,
  },
  iconContainer: {
    marginRight: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  labelUnselected: {
    color: '#1C1917',
  },
  labelSelected: {
    color: theme.colors.secondary,
    fontWeight: '700',
  },
  checkBadge: {
    marginLeft: 7,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RestrictionChip;
