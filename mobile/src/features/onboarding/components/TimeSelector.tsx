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
import { CheckIcon, ClockIcon } from '../../../components/common/VectorIcons';

interface TimeSelectorProps {
  selectedTime: CookingTimeOption;
  onSelectTime: (time: CookingTimeOption) => void;
  hideHeader?: boolean;
}

interface TimeOptionItem {
  id: CookingTimeOption;
  label: string;
  description: string;
}

const TIME_OPTIONS: TimeOptionItem[] = [
  { id: '15min', label: 'Até 15 min', description: 'Receitas práticas para dias corridos' },
  { id: '30min', label: '15 a 30 min', description: 'Equilíbrio ideal para o dia a dia' },
  { id: '60min', label: '30 a 60 min', description: 'Preparos mais completos' },
  { id: 'weekend', label: 'Mais de 1h', description: 'Pratos especiais sem pressa' },
];

export const TimeSelector: React.FC<TimeSelectorProps> = ({
  selectedTime,
  onSelectTime,
  hideHeader = false,
}) => {
  return (
    <View style={[styles.container, hideHeader && styles.containerCompact]}>
      {!hideHeader && (
        <>
          <Text style={styles.sectionLabel}>Tempo Disponível para Cozinhar</Text>
          <Text style={styles.sectionDescription}>
            Função: filtra e prioriza no feed e no cardápio semanal receitas que cabem no tempo que você tem.
          </Text>
        </>
      )}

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
    Animated.timing(cardScale, { toValue: 0.97, duration: 80, useNativeDriver: true }).start();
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
      style={styles.cardWrapper}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${item.label} - ${item.description}`}
    >
      <Animated.View
        style={[
          styles.timeCard,
          selected ? styles.timeCardSelected : styles.timeCardUnselected,
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
            <ClockIcon size={16} color={selected ? theme.colors.secondary : '#57534E'} />
          </View>
          <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
            {selected && <CheckIcon size={10} color="#FFFFFF" />}
          </View>
        </View>

        <Text style={[styles.timeLabel, selected && styles.timeLabelSelected]}>
          {item.label}
        </Text>
        <Text style={styles.timeDescription}>{item.description}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 20,
  },
  containerCompact: {
    marginBottom: 0,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1C1917',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sectionDescription: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 17,
    marginBottom: 12,
  },

  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  cardWrapper: {
    width: '50%',
    padding: 5,
  },

  timeCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    minHeight: 100,
    justifyContent: 'space-between',
  },
  timeCardUnselected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7E5E4',
  },
  timeCardSelected: {
    backgroundColor: '#FFF4EB',
    borderColor: theme.colors.secondary,
  },

  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleSelected: {
    backgroundColor: '#FFE8D6',
  },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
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

  timeLabel: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1C1917',
    marginBottom: 2,
  },
  timeLabelSelected: {
    color: theme.colors.secondary,
  },
  timeDescription: {
    fontSize: 11.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 15,
  },
});

export default TimeSelector;
