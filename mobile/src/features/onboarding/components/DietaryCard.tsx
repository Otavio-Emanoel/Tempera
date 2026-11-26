import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CheckIcon, InfoCircleIcon } from '../../../components/common/VectorIcons';

interface DietaryCardProps {
  id: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
  onLongPressDetail: () => void;
}

export const DietaryCard: React.FC<DietaryCardProps> = ({
  title,
  subtitle,
  icon,
  selected,
  onSelect,
  onLongPressDetail,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, { toValue: 0.98, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onSelect}
      onLongPress={onLongPressDetail}
      delayLongPress={350}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.cardWrapper}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}${subtitle ? `, ${subtitle}` : ''}`}
    >
      <Animated.View
        style={[
          styles.cardBody,
          selected ? styles.cardSelected : styles.cardUnselected,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
          {icon}
        </View>

        <View style={styles.textCol}>
          <Text style={[styles.cardTitle, selected && styles.cardTitleSelected]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.cardSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.actionsCol}>
          <TouchableOpacity
            onPress={onLongPressDetail}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            style={styles.infoButton}
            accessibilityRole="button"
            accessibilityLabel={`Ver detalhes sobre ${title}`}
          >
            <InfoCircleIcon size={18} color="#78716C" />
          </TouchableOpacity>

          <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
            {selected && <CheckIcon size={11} color="#FFFFFF" />}
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardWrapper: {
    width: '100%',
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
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

  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleSelected: {
    backgroundColor: '#FFE8D6',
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
    lineHeight: 17,
  },

  actionsCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoButton: {
    padding: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    borderColor: theme.colors.secondary,
    backgroundColor: theme.colors.secondary,
  },
});

export default DietaryCard;
