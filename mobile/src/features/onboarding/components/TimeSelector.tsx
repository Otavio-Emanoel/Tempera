import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CookingTimeOption } from './TimeNanoHeader';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface TimeSelectorProps {
  selectedTime: CookingTimeOption;
  onSelectTime: (time: CookingTimeOption) => void;
}

interface TimeOptionItem {
  id: CookingTimeOption;
  label: string;
  sublabel: string;
  tag: string;
}

const TIME_OPTIONS: TimeOptionItem[] = [
  { id: '15min', label: 'Vapt-Vupt', sublabel: 'Até 15 minutos', tag: 'Super Rápido ⚡' },
  { id: '30min', label: 'Dia a Dia', sublabel: '15 a 30 minutos', tag: 'Equilibrado 🥗' },
  { id: '60min', label: 'Sem Pressa', sublabel: '30 a 60 minutos', tag: 'Elaborado 🥘' },
  { id: 'weekend', label: 'Fim de Semana', sublabel: 'Mais de 1 hora', tag: 'Gourmet 👨‍🍳' },
];

export const TimeSelector: React.FC<TimeSelectorProps> = ({
  selectedTime,
  onSelectTime,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Tempo Disponível para Cozinhar</Text>

      <View style={styles.gridContainer}>
        {TIME_OPTIONS.map((item) => {
          const isSelected = selectedTime === item.id;
          return (
            <TimeCard
              key={item.id}
              item={item}
              selected={isSelected}
              onSelect={() => onSelectTime(item.id)}
            />
          );
        })}
      </View>
    </View>
  );
};

const TimeCard: React.FC<{
  item: TimeOptionItem;
  selected: boolean;
  onSelect: () => void;
}> = ({ item, selected, onSelect }) => {
  const cardScale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(cardScale, { toValue: 0.94, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(cardScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onSelect}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.cardWrapper}
    >
      <Animated.View
        style={[
          styles.timeCard,
          selected ? styles.timeCardSelected : styles.timeCardUnselected,
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.tagBadge}>
            <Text style={styles.tagText}>{item.tag}</Text>
          </View>
          <View style={[styles.checkBadgeContainer, { opacity: selected ? 1 : 0 }]}>
            <View style={styles.checkBadge}>
              <CheckIcon size={12} color={theme.colors.blackContour} />
            </View>
          </View>
        </View>

        <Text style={styles.timeLabel}>{item.label}</Text>
        <Text style={styles.timeSublabel}>{item.sublabel}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  sectionLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: -4,
  },
  cardWrapper: {
    width: '50%',
    padding: 4,
  },

  timeCard: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    minHeight: 90,
    justifyContent: 'space-between',
  },
  timeCardUnselected: {
    backgroundColor: theme.colors.whiteChef,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  timeCardSelected: {
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },

  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  tagBadge: {
    backgroundColor: theme.colors.whiteChef,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.2,
    borderColor: theme.colors.blackContour,
  },
  tagText: {
    fontSize: 10,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },

  checkBadgeContainer: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },

  timeLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  timeSublabel: {
    fontSize: 11,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },
});

export default TimeSelector;
