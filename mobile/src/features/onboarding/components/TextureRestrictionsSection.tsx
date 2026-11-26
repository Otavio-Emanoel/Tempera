import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';
import {
  BanIcon,
  CrunchIcon,
  BowlIcon,
  DropIcon,
  WaveIcon,
  CheckIcon,
} from '../../../components/common/VectorIcons';

export interface TextureOption {
  id: string;
  label: string;
  sublabel: string;
  renderIcon: (color: string) => React.ReactNode;
}

const TEXTURE_AVOID_OPTIONS: TextureOption[] = [
  {
    id: 'avoid_crunchy',
    label: 'Crocantes ou Duros',
    sublabel: 'Evita torradas, castanhas rígidas e preparos muito crocantes.',
    renderIcon: (color) => <CrunchIcon size={18} color={color} />,
  },
  {
    id: 'avoid_puree',
    label: 'Pastosos ou Purês',
    sublabel: 'Evita consistências muito cremosas, papas ou purês.',
    renderIcon: (color) => <BowlIcon size={18} color={color} />,
  },
  {
    id: 'avoid_fibrous',
    label: 'Fibrosos ou Pedaços Grandes',
    sublabel: 'Evita carnes de fibra longa, talos duros e cascas grossas.',
    renderIcon: (color) => <BanIcon size={18} color={color} />,
  },
  {
    id: 'avoid_sticky',
    label: 'Viscosos ou Pegajosos',
    sublabel: 'Evita texturas grudentas ou excesso de queijos derretidos.',
    renderIcon: (color) => <DropIcon size={18} color={color} />,
  },
  {
    id: 'avoid_liquid',
    label: 'Líquidos ou Caldos Finos',
    sublabel: 'Evita sopas muito ralas e caldos sem encorpamento.',
    renderIcon: (color) => <WaveIcon size={18} color={color} />,
  },
];

interface TextureRestrictionsSectionProps {
  selectedIds: string[];
  onToggleOption: (id: string) => void;
}

export const TextureRestrictionsSection: React.FC<TextureRestrictionsSectionProps> = ({
  selectedIds,
  onToggleOption,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.functionBanner}>
        <Text style={styles.functionText}>
          Função: evitamos sugerir pratos com essas consistências e priorizamos preparos mais confortáveis para você.
        </Text>
      </View>

      <View style={styles.listContainer}>
        {TEXTURE_AVOID_OPTIONS.map((opt) => {
          const isSelected = selectedIds.includes(opt.id);
          return (
            <TextureFullWidthBar
              key={opt.id}
              item={opt}
              selected={isSelected}
              onPress={() => onToggleOption(opt.id)}
            />
          );
        })}
      </View>
    </View>
  );
};

const TextureFullWidthBar: React.FC<{
  item: TextureOption;
  selected: boolean;
  onPress: () => void;
}> = ({ item, selected, onPress }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, { toValue: 0.98, duration: 80, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  };

  const iconColor = selected ? theme.colors.secondary : '#57534E';

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.barTouchWrapper}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${item.label} - ${item.sublabel}`}
    >
      <Animated.View
        style={[
          styles.barContainer,
          selected ? styles.barSelected : styles.barUnselected,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
          {item.renderIcon(iconColor)}
        </View>

        <View style={styles.textCol}>
          <Text style={[styles.barLabel, selected && styles.barLabelSelected]}>
            {item.label}
          </Text>
          <Text style={styles.barSublabel}>{item.sublabel}</Text>
        </View>

        <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
          {selected && <CheckIcon size={11} color="#FFFFFF" />}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  functionBanner: {
    backgroundColor: '#F8F7F5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    marginBottom: 12,
  },
  functionText: {
    fontSize: 12.5,
    color: '#57534E',
    lineHeight: 18,
  },
  listContainer: {
    width: '100%',
    gap: 10,
  },
  barTouchWrapper: {
    width: '100%',
  },
  barContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 12,
  },
  barUnselected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7E5E4',
  },
  barSelected: {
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
  barLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1917',
    marginBottom: 2,
  },
  barLabelSelected: {
    color: theme.colors.secondary,
  },
  barSublabel: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    lineHeight: 17,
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

export default TextureRestrictionsSection;
